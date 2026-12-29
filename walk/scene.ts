import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RingGeometry,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { directionAngle, directions, type Direction } from "@/lib/house/direction";
import {
  compass,
  compassShapes,
  frontDoorLeaf,
  houseShapes,
  livingTiles,
  type Point,
} from "@/lib/house/drawing";
import { furniture, heights, type Rect } from "@/lib/house/plan";
import type { Level } from "./levels";
import { edges, flatGeometry, readPalette, type Palette } from "./flat";
import { cameraCurve, cameraSwing, clamp01, mix, radians, settle, smooth } from "./math";
import {
  caps,
  fromDoor,
  furnitureContacts,
  parts as allParts,
  shutters,
  wallContacts,
  type Contact,
  type PartShape,
} from "./parts";
import { lens, sun as sunPath, timing, type CameraPlan } from "./shots";

export type Layout = {
  /** The stage, in CSS pixels. */
  width: number;
  height: number;
  /** The still compass: its middle on the stage, and pixels per metre. */
  flat: { x: number; y: number; scale: number };
  /** The part of the stage not covered by the header or the phone bar. */
  free: { x: number; y: number; width: number; height: number };
  camera: CameraPlan;
};

export type CameraReport = { height: number; swing: number; distance: number; scale: number };

// Light, in linear values. Sky and sun together make a sunlit floor exactly its own colour.
const skyInShade = [0.48, 0.53, 0.65] as const;
const groundBefore = 0.5;
const groundAfter = [0.32, 0.36, 0.45] as const;
const channels = ["r", "g", "b"] as const;

const slats = 6;

/** A unit box, cylinder or plane that stands on y = 0, so scaling it makes it rise. */
function standing<T extends BufferGeometry>(geometry: T): T {
  geometry.translate(0, 0.5, 0);
  return geometry;
}

/** A soft dark edge along outlines, where paper pieces meet the floor. */
function contactShadow(contacts: Contact[], reach: number, strength: number, colour: Color) {
  const positions: number[] = [];
  const colours: number[] = [];
  const push = ([x, z]: Point, alpha: number) => {
    positions.push(x, 0.012, z);
    colours.push(colour.r, colour.g, colour.b, alpha);
  };
  for (const { line, side } of contacts) {
    // The outlines run clockwise on the plan, so their left edge is the inner one.
    const [inside, outside] = edges(line, reach * 2, true);
    const far = side === "in" ? inside : outside;
    line.forEach((point, i) => {
      const next = (i + 1) % line.length;
      push(point, strength);
      push(far[next], 0);
      push(far[i], 0);
      push(point, strength);
      push(line[next], strength);
      push(far[next], 0);
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 4));
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: 2,
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 1;
  return { mesh, material };
}

function letterTexture(letters: string[], fontFamily: string, colour: Color) {
  const cell = 128;
  const canvas = document.createElement("canvas");
  canvas.width = cell * 4;
  canvas.height = cell * 2;
  const context = canvas.getContext("2d")!;
  context.fillStyle = `#${colour.getHexString()}`;
  context.font = `600 ${cell / 2}px ${fontFamily}`;
  context.textAlign = "center";
  letters.forEach((letter, i) => {
    const box = context.measureText(letter);
    // Capitals have nothing below the line, so centring their own height centres them.
    const y = (Math.floor(i / 4) + 0.5) * cell + box.actualBoundingBoxAscent / 2;
    context.fillText(letter, ((i % 4) + 0.5) * cell, y);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The compass letters lying on the disc, for when the page's buttons have faded. */
function letterGeometry() {
  // The font is 4.6% of the compass (globals.css) and fills half of its cell.
  const size = 0.046 * compass.disc * 2 * 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  directions.forEach((direction, i) => {
    const a = radians(directionAngle(direction));
    const x = Math.sin(a) * compass.letters - size / 2;
    const z = -Math.cos(a) * compass.letters - size / 2;
    const u = (i % 4) / 4;
    const v = 1 - Math.floor(i / 4) / 2;
    for (const [dx, dz] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
      positions.push(x + dx * size, 0.004, z + dz * size);
      uvs.push(u + dx / 4, v - dz / 2);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  return geometry;
}

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;
}

/** Tiles in open floor. The ones under furniture stay flat, so its drawing isn't hidden. */
function buildTiles() {
  const { x, z, w, d, columns, rows } = livingTiles;
  const cell = { w: w / columns, d: d / rows };
  const covered: Rect[] = [...furniture, frontDoorLeaf];
  const tiles: { x: number; z: number; start: number }[] = [];
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const rect = { x: x + i * cell.w, z: z + j * cell.d, w: cell.w, d: cell.d };
      if (covered.some((other) => overlaps(rect, other))) continue;
      const middle = { x: rect.x + cell.w / 2, z: rect.z + cell.d / 2 };
      const { from, spread } = timing.tiles;
      tiles.push({ ...middle, start: from + fromDoor(middle.x, middle.z) * 1.3 * spread });
    }
  }
  return { tiles, size: { w: cell.w - 0.03, d: cell.d - 0.03 } };
}

/**
 * Lets the browser answer a tap or a scroll before the next piece of work.
 * Building everything at once would freeze a slow phone for about a second.
 */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

export async function createScene(
  canvas: HTMLCanvasElement,
  firstLevel: Level,
  letters: string[],
  fontFamily: string,
) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    // Drawing without a graphics chip is far too slow, so use the still page there.
    failIfMajorPerformanceCaveat: true,
  });
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  await pause();

  const palette: Palette = readPalette();
  const scene = new Scene();
  const camera = new PerspectiveCamera(lens, 1, 1, 200);
  camera.rotation.order = "YXZ";
  /** Everything that turns with the chosen direction. */
  const house = new Group();
  scene.add(house);

  const trash: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(thing: T): T => {
    trash.push(thing);
    return thing;
  };
  const paint = (options: ConstructorParameters<typeof MeshLambertMaterial>[0] = {}) =>
    keep(new MeshLambertMaterial(options));

  // The flat drawing: the same shapes as the SVG, in the same order.
  const flatMaterial = paint({ vertexColors: true, depthWrite: false });
  const addFlat = (parent: Scene | Group, geometry: BufferGeometry, order: number) => {
    const mesh = new Mesh(keep(geometry), flatMaterial);
    mesh.receiveShadow = true;
    mesh.renderOrder = order;
    parent.add(mesh);
  };
  addFlat(scene, flatGeometry(compassShapes, palette, 0), -10);
  await pause();
  addFlat(house, flatGeometry(houseShapes.filter((s) => s.layer === "base"), palette, 0), -7);
  await pause();
  // The walls' own caps lie on the floor until they rise. The hairline round a window
  // opening only closes gaps in the SVG. Both would flicker at the foot of a 3D wall.
  const top = houseShapes
    .filter((shape) => shape.layer === "top" && !/^(wall|window)-/.test(shape.id))
    .map((shape) => (shape.id.startsWith("opening-") ? { ...shape, stroke: undefined } : shape));
  addFlat(house, flatGeometry(top, palette, 0.008), -5);

  await pause();
  // Compass letters and the marigold circle, which stay with the world.
  const chip = new Mesh(
    keep(new CircleGeometry(0.045 * compass.disc * 2, 48)),
    paint({ color: palette.marigold, transparent: true, depthWrite: false }),
  );
  chip.rotation.x = -Math.PI / 2;
  chip.position.y = 0.003;
  chip.renderOrder = -9;
  const letterMaterial = keep(
    new MeshBasicMaterial({
      map: keep(letterTexture(letters, fontFamily, palette.neel)),
      transparent: true,
      depthWrite: false,
    }),
  );
  const letterMesh = new Mesh(keep(letterGeometry()), letterMaterial);
  letterMesh.renderOrder = -8;
  scene.add(chip, letterMesh);

  // The page shows through the canvas. Only shadows are drawn on the ground itself.
  const groundMaterial = keep(new ShadowMaterial({ color: palette.neel, opacity: 0 }));
  const ground = new Mesh(keep(new RingGeometry(compass.disc, 40, 96)), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -11;
  scene.add(ground);

  await pause();
  const wallContact = contactShadow(wallContacts, 0.5, 0.2, palette["neel-deep"]);
  const furnitureContact = contactShadow(furnitureContacts, 0.2, 0.32, palette["neel-deep"]);
  for (const { mesh, material } of [wallContact, furnitureContact]) {
    keep(mesh.geometry);
    keep(material);
    house.add(mesh);
  }

  await pause();
  const solid = paint();
  const instances = (geometry: BufferGeometry, count: number, material: Material = solid) => {
    const mesh = keep(new InstancedMesh(keep(geometry), material, count));
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    house.add(mesh);
    return mesh;
  };

  /** Writes a box that is not turned: position is its middle, on the floor. */
  const place = (
    mesh: InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const m = mesh.instanceMatrix.array;
    const o = i * 16;
    m[o] = w;
    m[o + 5] = h;
    m[o + 10] = d;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
  };

  const shapeGeometry: Record<PartShape, () => BufferGeometry> = {
    box: () => standing(new BoxGeometry(1, 1, 1)),
    cylinder: () => standing(new CylinderGeometry(0.5, 0.5, 1, 28)),
    ball: () => standing(new IcosahedronGeometry(0.5, 1)),
  };
  const solids = (["box", "cylinder", "ball"] as const).map((shape) => {
    const list = allParts.filter((part) => part.shape === shape);
    const mesh = instances(shapeGeometry[shape](), list.length);
    list.forEach((part, i) => mesh.setColorAt(i, palette[part.colour]));
    return { list, mesh };
  });

  const capGeometry = new PlaneGeometry(1, 1);
  capGeometry.rotateX(-Math.PI / 2);
  const capMesh = instances(capGeometry, caps.length);
  capMesh.castShadow = false;
  caps.forEach((cap, i) => capMesh.setColorAt(i, palette[cap.colour]));

  await pause();
  const { tiles, size: tileSize } = buildTiles();
  const tileMesh = instances(
    standing(new BoxGeometry(1, 1, 1)),
    tiles.length,
    paint({ color: palette.floor }),
  );
  tileMesh.renderOrder = -6;

  const shutterMesh = instances(
    standing(new BoxGeometry(1, 1, 1)),
    shutters.length * (slats + 1),
    // A little light of their own, or the green turns black on the shaded side.
    paint({ emissive: palette.shutter, emissiveIntensity: 0.3 }),
  );
  // Thin slats are finer than the shadow map, which would only make them blotchy.
  shutterMesh.receiveShadow = false;
  for (let i = 0; i < shutterMesh.count; i++) {
    shutterMesh.setColorAt(i, palette[i % (slats + 1) === 0 ? "neel-deep" : "shutter"]);
  }

  const sky = new HemisphereLight(0xffffff, 0xffffff, Math.PI);
  const sunLight = new DirectionalLight(0xffffff, Math.PI);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.radius = 5;
  sunLight.shadow.normalBias = 0.04;
  sunLight.shadow.bias = -0.0005;
  Object.assign(sunLight.shadow.camera, { left: -11, right: 11, top: 10, bottom: -8, near: 5, far: 60 });
  scene.add(sky, sunLight, sunLight.target);

  let level = firstLevel;
  let layout: Layout | null = null;
  let curves = { height: (at: number) => at, swing: (at: number) => at, frame: (at: number) => at };
  let shadowKey = "";
  const report: CameraReport = { height: 90, swing: 0, distance: 0, scale: 0 };

  function setPixelRatio(limit: number) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, limit));
  }

  function applyLevel() {
    const shadows = level === "full";
    renderer.shadowMap.enabled = shadows;
    sunLight.castShadow = shadows;
    setPixelRatio(shadows ? 1.75 : 1.25);
    // The light level has no shadow map, so its soft edges carry more of the depth.
    solids.forEach(({ mesh }) => ((mesh.material as Material).needsUpdate = true));
    flatMaterial.needsUpdate = true;
    groundMaterial.needsUpdate = true;
    ground.visible = shadows;
    shadowKey = "";
  }
  applyLevel();

  // Prepares the graphics programs one by one, so the first frame has nothing left to wait for.
  const drawn = [...house.children, ...scene.children].filter((child) => child instanceof Mesh);
  for (const mesh of drawn) {
    await pause();
    await renderer.compileAsync(mesh, camera, scene);
  }
  await pause();

  function resize(next: Layout) {
    layout = next;
    const { keys } = next.camera;
    curves = {
      height: cameraCurve(keys, "height"),
      swing: cameraCurve(keys, "swing"),
      frame: cameraCurve(keys, "frame"),
    };
    renderer.setSize(next.width, next.height, false);
    camera.aspect = next.width / next.height;
  }

  function moveCamera(at: number, doorAngle: number, view: Layout) {
    const { flat, free, camera: plan } = view;
    const frame = curves.frame(at);
    const endScale = Math.min(free.width / plan.fit.across, free.height / plan.fit.down);
    const scale = Math.exp(mix(Math.log(flat.scale), Math.log(endScale), frame));
    const x = mix(flat.x, free.x + free.width * plan.place.x, frame);
    const y = mix(flat.y, free.y + free.height * plan.place.y, frame);

    const height = curves.height(at);
    const swing = curves.swing(at) * cameraSwing(doorAngle, plan.besideDoor);
    const distance = view.height / 2 / Math.tan(radians(lens / 2)) / scale;
    const [h, s] = [radians(height), radians(swing)];
    camera.position.set(
      Math.cos(h) * Math.sin(s) * distance,
      Math.sin(h) * distance + frame,
      Math.cos(h) * Math.cos(s) * distance,
    );
    camera.rotation.set(-h, s, 0);
    camera.near = Math.max(1, distance - 26);
    camera.far = distance + 45;
    // Moves the middle of the picture to where the compass is on the page.
    camera.setViewOffset(
      view.width,
      view.height,
      view.width / 2 - x,
      view.height / 2 - y,
      view.width,
      view.height,
    );
    Object.assign(report, { height, swing, distance, scale });
  }

  function moveParts(at: number) {
    const rise = (start: number, each: number) => settle((at - start) / each);

    for (const { list, mesh } of solids) {
      list.forEach((part, i) => {
        const up = level === "light" && part.small ? 0 : rise(part.start, part.each);
        const on = up > 0.0005 ? 1 : 0;
        place(
          mesh,
          i,
          part.x + part.w / 2,
          part.y0 * up,
          part.z + part.d / 2,
          part.w * on,
          Math.max((part.y1 - part.y0) * up, 0.0001),
          part.d * on,
        );
      });
      mesh.instanceMatrix.needsUpdate = true;
    }

    caps.forEach((cap, i) => {
      const up = rise(cap.start, cap.each);
      // The green line of a drawn window narrows away as its wall comes up.
      const wide = cap.shrinks ? 1 - smooth(up, 0, 0.6) : 1;
      place(
        capMesh,
        i,
        cap.x + cap.w / 2,
        heights.wall * up + 0.012,
        cap.z + cap.d / 2,
        cap.shrinks && cap.w < cap.d ? cap.w * wide : cap.w * Math.sign(wide),
        1,
        cap.shrinks && cap.d < cap.w ? cap.d * wide : cap.d * Math.sign(wide),
      );
    });
    capMesh.instanceMatrix.needsUpdate = true;

    tiles.forEach((tile, i) => {
      const t = clamp01((at - tile.start) / timing.tiles.each);
      const lift = Math.sin(Math.PI * t) ** 2 * timing.tiles.lift;
      const on = t > 0 ? 1 : 0;
      place(tileMesh, i, tile.x, lift - 0.034, tile.z, tileSize.w * on, 0.04, tileSize.d * on);
    });
    tileMesh.instanceMatrix.needsUpdate = true;

    moveShutters(at, rise);
  }

  function moveShutters(at: number, rise: (start: number, each: number) => number) {
    const m = shutterMesh.instanceMatrix.array;
    const tall = heights.windowTop - heights.sill;
    shutters.forEach((shutter, index) => {
      const up = rise(shutter.wallStart, timing.walls.each);
      const closed = smooth(at, shutter.start, shutter.start + timing.shutters.each);
      const angle = Math.PI * 0.97 * (1 - closed);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const { along, outward } = shutter;
      const dir = { x: along.x * cos + outward.x * sin, z: along.z * cos + outward.z * sin };
      const face = { x: outward.x * cos - along.x * sin, z: outward.z * cos - along.z * sin };
      // A mirrored box would show its inside, so turn it back when needed.
      const flip = dir.z * face.x - dir.x * face.z > 0 ? 1 : -1;

      for (let i = 0; i <= slats; i++) {
        const o = (index * (slats + 1) + i) * 16;
        const back = i === 0;
        const wide = (shutter.width - (back ? 0.01 : 0.1)) * (up > 0.02 ? 1 : 0);
        const thick = (back ? 0.045 : 0.075) * smooth(up, 0.02, 0.3);
        const step = tall / slats;
        const y = heights.sill + (back ? 0 : (i - 1) * step + step * 0.16);
        m[o] = dir.x * wide * flip;
        m[o + 2] = dir.z * wide * flip;
        m[o + 5] = Math.max((back ? tall : step * 0.7) * up, 0.0001);
        m[o + 8] = face.x * thick;
        m[o + 10] = face.z * thick;
        m[o + 12] = shutter.x + (dir.x * shutter.width) / 2 + (face.x * thick) / 2;
        m[o + 13] = y * up;
        m[o + 14] = shutter.z + (dir.z * shutter.width) / 2 + (face.z * thick) / 2;
        m[o + 15] = 1;
      }
    });
    shutterMesh.instanceMatrix.needsUpdate = true;
  }

  function moveLight(at: number) {
    const amount = 0.2 * smooth(at, 0.18, 0.4) + 0.8 * smooth(at, timing.sun.from, timing.sun.to);
    const climb = smooth(at, 0.35, 0.92);
    const height = radians(mix(sunPath.low.height, sunPath.high.height, climb));
    const bearing = radians(mix(sunPath.low.bearing, sunPath.high.bearing, climb));
    sunLight.position.set(
      Math.sin(bearing) * Math.cos(height) * 30,
      Math.sin(height) * 30,
      -Math.cos(bearing) * Math.cos(height) * 30,
    );
    const full = Math.sin(radians(sunPath.high.height));
    channels.forEach((channel, i) => {
      const shade = mix(1, skyInShade[i], amount);
      sky.color[channel] = shade;
      sky.groundColor[channel] = mix(groundBefore, groundAfter[i], amount);
      sunLight.color[channel] = (1 - shade) / full;
    });
    groundMaterial.opacity = 0.3 * amount;
    const depth = level === "full" ? 1 : 1.8;
    wallContact.material.opacity = smooth(at, 0.25, 0.55) * depth;
    furnitureContact.material.opacity = smooth(at, 0.6, 0.8) * depth;
  }

  function moveLetters(at: number, chosen: Direction) {
    const shown = smooth(at, timing.lettersSwap.from, timing.lettersSwap.to);
    letterMaterial.opacity = shown;
    (chip.material as MeshLambertMaterial).opacity = shown;
    letterMesh.visible = chip.visible = shown > 0;
    const a = radians(directionAngle(chosen));
    chip.position.x = Math.sin(a) * compass.letters;
    chip.position.z = -Math.cos(a) * compass.letters;
  }

  return {
    report,
    renderer,
    resize,
    setLevel(next: Level) {
      level = next;
      applyLevel();
      if (layout) resize(layout);
    },
    lowerSharpness() {
      setPixelRatio(1);
      if (layout) resize(layout);
    },
    /** Draws one frame. "at" is the scroll position, "doorAngle" the turn of the house. */
    draw(at: number, doorAngle: number, chosen: Direction) {
      if (!layout) return;
      house.rotation.y = -radians(doorAngle);
      moveCamera(at, doorAngle, layout);
      moveParts(at);
      moveLight(at);
      moveLetters(at, chosen);

      // Nothing that casts a shadow moves after the sun has settled.
      const key = `${Math.min(at, 0.93)} ${doorAngle}`;
      if (level === "full" && key !== shadowKey) {
        shadowKey = key;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
    },
    dispose() {
      trash.forEach((thing) => thing.dispose());
    },
  };
}

export type WalkScene = Awaited<ReturnType<typeof createScene>>;
