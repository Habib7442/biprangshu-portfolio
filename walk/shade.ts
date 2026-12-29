/**
 * How paper looks in the walk. three.js does the sun and its shadow; this adds the
 * stored soft shading (stored.ts), rounded edges and the tile lines to its materials.
 */
import {
  Color,
  DoubleSide,
  Matrix4,
  MeshLambertMaterial,
  ShaderChunk,
  ShadowMaterial,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { livingTiles } from "@/lib/house/drawing";
import { storedReach } from "./stored";

/** Half the width of each band of shade, in metres. */
export const bandWidths = ["1.7", "2.2", "2.0"];

export function createShading(soft: Texture, sunless: Texture, roomLight: string) {
  const uniforms = {
    /** From the world to the unturned house, where the stored shading lives. */
    toHouse: { value: new Matrix4() },
    softShade: { value: soft },
    /** How much of the walls' and of the furniture's shading shows. */
    softAmount: { value: new Vector2() },
    /** What is left of a colour in the darkest corner. Bluish, so nothing turns grey. */
    softTint: { value: new Color().setRGB(0.3, 0.33, 0.45) },
    sunRise: { value: 0.4 },
    /** The light level has no shadow map. It reads the sun's shadow from a stored picture. */
    storedSun: { value: sunless },
    storedSunAmount: { value: 0 },
    tileLines: { value: 0 },
    /** Soft bands of shade lying along the sun, as if it came in through a tall window. */
    acrossSun: { value: new Vector2(1, 0) },
    bands: { value: 0 },
    /** The same bands over the sheet of paper in shot 4. */
    paperBands: { value: 0 },
    /** Where the bands lie, in metres across the sun. */
    bandsAt: { value: new Vector3() },
    /** Text on the ground: its middle and half its size in canvas points. No shadow falls there. */
    clear: { value: new Vector4() },
    clearAmount: { value: 0 },
    /** The light indoors in shot 3 (room-light.ts). */
    room: { value: new Vector4() },
    /** Where the ground's shade starts to fade under the header, and over what distance. */
    topEdge: { value: new Vector2(1e6, 1) },
  };

  const vertexStart = /* glsl */ `
    uniform mat4 toHouse;
    varying vec3 vHouse;
    varying vec3 vHouseNormal;
    varying vec2 vGround;
  `;
  const vertexEnd = /* glsl */ `
    {
      vec4 placed = vec4(transformed, 1.0);
      vec3 facing = objectNormal;
      #ifdef USE_INSTANCING
        placed = instanceMatrix * placed;
        mat3 turn = mat3(instanceMatrix);
        facing /= max(vec3(dot(turn[0], turn[0]), dot(turn[1], turn[1]), dot(turn[2], turn[2])), 1e-8);
        facing = turn * facing;
      #endif
      vGround = (modelMatrix * placed).xz;
      vHouse = (toHouse * modelMatrix * placed).xyz;
      vHouseNormal = mat3(toHouse) * mat3(modelMatrix) * facing;
    }
  `;
  const storedStart = /* glsl */ `
    uniform vec2 acrossSun;
    uniform vec3 bandsAt;
    varying vec2 vGround;
    float band(float at, float middle, float wide) {
      return smoothstep(-0.7, 0.7, wide - abs(at - middle));
    }
    float windowShade() {
      float at = dot(vGround, acrossSun);
      return max(band(at, bandsAt.x, ${bandWidths[0]}), max(band(at, bandsAt.y, ${bandWidths[1]}), band(at, bandsAt.z, ${bandWidths[2]})));
    }
    uniform sampler2D softShade;
    uniform vec2 softAmount;
    uniform vec3 softTint;
    uniform sampler2D storedSun;
    uniform float storedSunAmount;
    varying vec3 vHouse;
    varying vec3 vHouseNormal;
    vec2 storedAt(vec2 p) { return p / ${(storedReach * 2).toFixed(1)} + 0.5; }
    float onFloor(vec2 p) {
      vec2 dark = 1.0 - texture2D(softShade, storedAt(p)).rg;
      return (1.0 - dark.r * softAmount.x) * (1.0 - dark.g * softAmount.y);
    }
  `;
  const fragmentStart = /* glsl */ `
    ${storedStart}
    ${roomLight}
    uniform float paperBands;
    uniform float sunRise;
    uniform float tileLines;
    float softShading() {
      vec3 n = normalize(vHouseNormal);
      float y = max(vHouse.y, 0.0);
      float flatPart = mix(1.0, onFloor(vHouse.xz), exp(-y * 2.6));
      // Beside a wall face: another wall close by means a corner.
      float corner = texture2D(softShade, storedAt(vHouse.xz + n.xz * 0.5)).r / 0.86;
      corner = mix(1.0, min(corner, 1.0), 0.95 * softAmount.x);
      float foot = 1.0 - 0.6 * softAmount.x * exp(-y / 0.36);
      return mix(corner * foot, flatPart, smoothstep(0.3, 0.75, n.y));
    }
  `;
  // Lambert, but softened: a floor in full sun is exactly its own colour, and a wall
  // facing the low sun is only a little brighter instead of burning out.
  const softSun = ShaderChunk.lights_lambert_pars_fragment.replace(
    "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );",
    `float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
     dotNL = sunRise * pow( dotNL / sunRise, 0.4 );
     dotNL *= 1.0 - storedSunAmount * step( 0.8, normalize( vHouseNormal ).y )
       * exp( -max( vHouse.y, 0.0 ) * 3.0 ) * texture2D( storedSun, storedAt( vHouse.xz ) ).r;`,
  );
  const tiles = /* glsl */ `
    #ifdef HOUSE_TILES
    {
      const float cell = ${livingTiles.size.toFixed(5)};
      vec2 at = (vHouse.xz - vec2(${livingTiles.x.toFixed(4)}, ${livingTiles.z.toFixed(4)})) / cell;
      vec2 off = abs(fract(at - 0.5) - 0.5) * cell;
      vec2 pixel = max(fwidth(vHouse.xz), vec2(1e-5));
      // Never thinner than a pixel; fainter instead. That keeps the lines from flickering.
      vec2 wide = max(vec2(0.022), pixel);
      vec2 line = clamp(0.5 + (wide * 0.5 - off) / pixel, 0.0, 1.0) * (0.022 / wide);
      diffuseColor.rgb = mix(diffuseColor.rgb, sqrt(diffuseColor.rgb), max(line.x, line.y) * 0.5 * tileLines);
    }
    #endif
  `;

  function lambert(
    options: ConstructorParameters<typeof MeshLambertMaterial>[0] = {},
    kind?: "tiles" | "rounded",
    /** Pictures of its own, for a building on the lane (grounded.ts). */
    own: Partial<typeof uniforms> = {},
  ) {
    // Both sides throw a shadow, or light leaks in where two walls meet.
    const material = new MeshLambertMaterial({ shadowSide: DoubleSide, dithering: true, ...options });
    if (kind === "tiles") material.defines = { HOUSE_TILES: "" };
    if (kind === "rounded") material.defines = { HOUSE_ROUNDED: "" };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, own);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${vertexStart}`)
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `#include <beginnormal_vertex>
          #ifdef HOUSE_ROUNDED
            vec3 size = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), 1e-4);
            float bend = min(0.055, 0.32 * min(size.x, min(size.y, size.z)));
            objectNormal *= size;
          #endif`,
        )
        .replace(
          "#include <begin_vertex>",
          /* glsl */ `#include <begin_vertex>
          #ifdef HOUSE_ROUNDED
            transformed += (normal - sign(position - vec3(0.0, 0.5, 0.0))) * bend / size;
          #endif`,
        )
        .replace("#include <project_vertex>", `${vertexEnd}\n#include <project_vertex>`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${fragmentStart}`)
        .replace("#include <lights_lambert_pars_fragment>", softSun)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${tiles}`)
        .replace(
          "#include <opaque_fragment>",
          // Sunlight on white walls is a little cooler, or they look beige. Shaded walls stay as they are.
          `outgoingLight += reflectedLight.directDiffuse * vec3( 0.07, 0.16, 0.27 )
            * smoothstep( 0.6, 0.68, min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) );
          // Worked out only when it shows, or the hero would pay for it too.
          if ( room.x > 0.0 ) outgoingLight = mix( outgoingLight, roomPaint( diffuseColor.rgb ) * roomLight( vHouse, normalize( vHouseNormal ), whiteness( diffuseColor.rgb ) ) + 0.6 * totalEmissiveRadiance, inRoom( vHouse ) );
          outgoingLight *= mix( softTint, vec3( 1.0 ), softShading() );
          if ( paperBands > 0.0 && vHouse.y < 0.6 ) outgoingLight *= mix( vec3( 1.0 ), vec3( 0.66, 0.74, 0.88 ), paperBands * windowShade() );
#include <opaque_fragment>`,
        );
    };
    return material;
  }

  const bandStart = /* glsl */ `
    uniform float bands;
    uniform vec2 topEdge;
    uniform vec4 clear;
    uniform float clearAmount;
    float besideText() {
      float away = length(max(abs(gl_FragCoord.xy - clear.xy) - clear.zw, 0.0));
      return 1.0 - clearAmount * (1.0 - smoothstep(0.0, topEdge.y, away));
    }
  `;

  /** The ground is the page itself. Only what darkens it is drawn. */
  function ground(color: Color, own: Partial<typeof uniforms> = {}) {
    const material = new ShadowMaterial({ color, depthWrite: false });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, own);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${vertexStart}`)
        .replace("#include <project_vertex>", `${vertexEnd}\n#include <project_vertex>`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${storedStart}\n${bandStart}`)
        .replace(
          "opacity * ( 1.0 - getShadowMask() )",
          /* glsl */ `smoothstep(0.0, 1.0, (topEdge.x - gl_FragCoord.y) / topEdge.y) * (1.0 - (1.0 - opacity * besideText() * max(1.0 - getShadowMask(), storedSunAmount * texture2D(storedSun, storedAt(vHouse.xz)).r))
            * (1.0 - 0.8 * (1.0 - onFloor(vHouse.xz)))
            * (1.0 - opacity * bands * windowShade()))`,
        );
    };
    return material;
  }

  return { uniforms, lambert, ground };
}

export type Shading = ReturnType<typeof createShading>;
