/**
 * Shot 3: the front door, the way in and the portrait window. Its own file, loaded after
 * the page like the rest of the walk.
 */
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Group,
  type InstancedMesh,
  LinearFilter,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Texture,
} from "three";
import { frontDoorLeaf } from "@/lib/house/drawing";
import { heights } from "@/lib/house/plan";
import type { Palette } from "./flat";
import { mix, radians, smooth } from "./math";
import {
  doorTurn,
  eyeLevel,
  lastDistance,
  meetFurniture,
  meetPath,
  meetPlans,
  meetTiming,
  moves,
  portraitWindow as opening,
  shutterFold,
  type HeroEnd,
} from "./meet-path";
import { type Part, parts } from "./parts";
import { drift } from "./shots";
import type { Shading } from "./shade";
import { softShading } from "./stored";

export { roomLight } from "./room-light";

/** What shot 3 leaves out of the house, and the furniture it moves. */
export type Arrangement = {
  hidden: NonNullable<Part["group"]>[];
  moved: Record<string, { x: number; z: number }>;
};

/** How far shot 4 has shut his window and the front door, and gone back into the real sun. */
export type Leave = { shuttersShut: number; doorShut: number; outdoors: number; asDrawn: boolean };
const staying: Leave = { shuttersShut: 0, doorShut: 0, outdoors: 0, asDrawn: false };

type Tools = {
  house: Group;
  palette: Palette;
  shading: Shading;
  solid: Material;
  keep: <T extends { dispose(): void }>(thing: T) => T;
  instances: (geometry: BufferGeometry, count: number, material?: Material, parent?: Group) => InstancedMesh;
  place: (mesh: InstancedMesh, i: number, x: number, y: number, z: number, w: number, h: number, d: number) => void;
};

export type MeetLayout = { width: number; height: number; free: { width: number; height: number };
  phone: boolean;
  /** Phones: the free height above the text, so the window always fits there. */
  above: number;
};

/** Clear space round the window on phones, in CSS pixels. */
const margin = 12;

const slats = 13;
const slatTilt = 0.5;

const box = () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

export function buildMeet({ house, palette, shading, solid, keep, instances, place }: Tools) {
  const { from, to, sill, top, inside, outside } = opening;
  const tall = top - sill;

  // The front door again, but on a hinge.
  const door = new Group();
  door.position.set(frontDoorLeaf.x, 0, frontDoorLeaf.z);
  house.add(door);
  const leaves = parts.filter((part) => part.group === "front-door");
  for (const shape of ["box", "cylinder"] as const) {
    const list = leaves.filter((part) => part.shape === shape);
    const mesh = instances(
      shape === "box" ? box() : new CylinderGeometry(0.5, 0.5, 1, 20).translate(0, 0.5, 0),
      list.length,
      solid,
      door,
    );
    list.forEach((part, i) => {
      mesh.setColorAt(i, palette[part.colour]);
      const [x, z] = [part.x - frontDoorLeaf.x + part.w / 2, part.z - frontDoorLeaf.z + part.d / 2];
      place(mesh, i, x, part.y0, z, part.w, part.y1 - part.y0, part.d);
    });
  }

  // The wall below and above the taller window, its frame and its deep sill.
  const wall = new Group();
  house.add(wall);
  const centre = (from + to) / 2;
  const casing = 0.12;
  const front = inside - 0.05;
  const across = to - from;
  /** From the room outwards, bottom, top, middle and width along the wall. */
  const lining = 0.05;
  const boards: [number, number, number, number, number, number][] = [
    [inside, outside, 0, sill, centre, across],
    [inside, outside, top, heights.wall, centre, across],
    [front, inside + 0.02, sill, top, from - casing / 2, casing],
    [front, inside + 0.02, sill, top, to + casing / 2, casing],
    [front, inside + 0.02, top, top + casing, centre, across + casing * 2],
    [front, inside + 0.02, sill - 0.17, sill - 0.07, centre, across + casing * 2],
    [outside - 0.08, outside, sill, top, from + lining / 2, lining],
    [outside - 0.08, outside, sill, top, to - lining / 2, lining],
    [outside - 0.08, outside, top - lining, top, centre, across],
    [inside - 0.16, outside + 0.1, sill - 0.07, sill, centre, across + casing * 2 + 0.14],
  ];
  // Painted wood is a brighter white than the wall in the shade.
  const painted = keep(shading.lambert({ emissive: palette.white, emissiveIntensity: 0.42 }));
  const wallPieces = 2;
  for (const [list, material] of [[boards.slice(0, wallPieces), solid], [boards.slice(wallPieces), painted]] as const) {
    const mesh = instances(box(), list.length, material, wall);
    list.forEach(([near, far, low, high, z, w], i) => {
      mesh.setColorAt(i, palette.white);
      place(mesh, i, (near + far) / 2, low, z, far - near, high - low, w);
    });
  }

  // Two folding shutters of two leaves each: a frame, slats, and the daylight between them.
  const leafWide = across / 4 - 0.004;
  const leafThick = 0.045;
  const edge = 0.07;
  const leafTall = tall - 0.012;
  const wood = keep(shading.lambert({ emissive: palette.shutter, emissiveIntensity: 0.16 }));
  const backing = keep(new BoxGeometry(0.004, 1, 1));
  const shutters = [
    { hinge: from, side: 1 },
    { hinge: to, side: -1 },
  ].map(({ hinge, side }) => {
    // Bright daylight behind closed slats. Folded open it is the dark between them.
    const behind = keep(new MeshBasicMaterial({ color: palette["wall-soft"] }));
    const panels: Mesh[] = [];
    const leaf = (parent: Group) => {
      const mesh = instances(box(), 4 + slats, wood, parent);
      const middle = (side * leafWide) / 2;
      const put = (i: number, y: number, h: number, z: number, d: number) => {
        mesh.setColorAt(i, palette.shutter);
        place(mesh, i, 0, y, z, leafThick, h, d);
      };
      put(0, 0, leafTall, (side * edge) / 2, edge);
      put(1, 0, leafTall, side * (leafWide - edge / 2), edge);
      put(2, 0, edge, middle, leafWide - edge * 2);
      put(3, leafTall - edge, edge, middle, leafWide - edge * 2);
      const step = (leafTall - edge * 2) / slats;
      const [lean, stand] = [Math.sin(slatTilt), Math.cos(slatTilt)];
      for (let i = 0; i < slats; i++) {
        const at = 4 + i;
        const high = step * 0.86;
        put(at, edge + i * step + step * 0.07, high, middle, leafWide - edge * 2);
        // Leaning away at the top, so each slat's face looks up and catches the light.
        const m = mesh.instanceMatrix.array;
        const o = at * 16;
        const thin = 0.014;
        [m[o], m[o + 1], m[o + 4], m[o + 5]] = [stand * thin, -lean * thin, lean * high, stand * high];
        m[o + 12] = (-lean * high) / 2;
      }
      const sheet = new Mesh(backing, behind);
      sheet.scale.set(1, leafTall - edge * 2, leafWide - edge * 2);
      sheet.position.set(leafThick / 2 - 0.004, leafTall / 2, middle);
      parent.add(sheet);
      panels.push(sheet);
    };
    const first = new Group();
    first.position.set(front - leafThick / 2 - 0.012, sill + 0.006, hinge);
    wall.add(first);
    leaf(first);
    // The second leaf turns on the edge where the two meet, on the side they fold to.
    const second = new Group();
    const pin = leafThick / 2 + 0.003;
    second.position.set(pin, 0, side * leafWide);
    first.add(second);
    const shifted = new Group();
    shifted.position.x = -pin;
    second.add(shifted);
    leaf(shifted);
    return { first, second, side, behind, panels };
  });

  // Plain wall blue behind him, wide enough to fill the window from every place on the way.
  const outsideGroup = new Group();
  house.add(outsideGroup);
  const flat = (colour: Palette["wall"] | null, map: Texture | null = null) =>
    keep(new MeshBasicMaterial({ color: colour ?? 0xffffff, map, side: DoubleSide, transparent: Boolean(map) }));
  const sheet = (material: Material, x: number, y: number, z: number, w: number, h: number, order: number) => {
    const mesh = new Mesh(keep(new PlaneGeometry(w, h)), material);
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.renderOrder = order;
    outsideGroup.add(mesh);
    return mesh;
  };
  sheet(flat(palette.wall), 6.7, 1.35, centre, 9, 2.7, 1);

  // A soft shade from the window frame on the blue. He is drawn after it, so it never touches him.
  const size = 96;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [u, v] = [(i % size) / (size - 1), Math.floor(i / size) / (size - 1)];
    const near = (away: number, reach: number) => Math.exp(-((away / reach) ** 2));
    const dark = 1 - (1 - near(1 - v, 0.2)) * (1 - 0.8 * near(u, 0.16)) * (1 - 0.45 * near(1 - u, 0.1));
    data.set([255, 255, 255, 255 * dark], i * 4);
  }
  const shade = keep(new DataTexture(data, size, size));
  shade.magFilter = shade.minFilter = LinearFilter;
  shade.needsUpdate = true;
  const shadeMaterial = flat(palette.neel, shade);
  shadeMaterial.opacity = 0.24;
  shadeMaterial.depthWrite = false;
  sheet(shadeMaterial, outside + 0.005, sill + tall / 2, centre, across, tall, 2);

  /** Where eye level ends, as a share of the free part of the screen. */
  let endY = 0;
  let path: ReturnType<typeof meetPath> | null = null;
  let layout: MeetLayout | null = null;
  let hero: HeroEnd | null = null;

  // His photo stands behind the open shutters, never lit or tinted by the scene. Until it has
  // loaded a clear picture takes its place, so nothing is left to prepare when it arrives.
  const empty = document.createElement("canvas");
  empty.width = empty.height = 4;
  const picture = (canvas: HTMLCanvasElement) => {
    const map = keep(new Texture(canvas));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    // Mixing colours with the see-through edge would leave a dark line round his hair.
    map.premultiplyAlpha = true;
    map.needsUpdate = true;
    return map;
  };
  const portraitMaterial = flat(null, picture(empty));
  portraitMaterial.premultipliedAlpha = true;
  const portrait = sheet(portraitMaterial, outside + 0.45, 1.2, centre + 0.06, 1, 1, 3);

  // The soft shade round furniture lies elsewhere once the furniture has moved.
  const drawnShade = shading.uniforms.softShade.value;
  const movedShade = keep(softShading(meetFurniture));

  return {
    resize(next: MeetLayout) {
      layout = next;
      path = null;
    },
    /** Returns the picture, so it can be sent to the graphics chip ahead of time. */
    showPortrait(image: HTMLImageElement) {
      // The picture on the page is hidden in the walk and has no size there, so copy it at its real one.
      const copy = document.createElement("canvas");
      copy.width = image.naturalWidth;
      copy.height = image.naturalHeight;
      copy.getContext("2d")!.drawImage(image, 0, 0);
      const width = 2.34;
      const high = (width * copy.height) / copy.width;
      portrait.scale.set(width, high, 1);
      // Its straight lower edge stays out of sight behind the sill.
      portrait.position.y = 0.2 + high / 2;
      return (portraitMaterial.map = picture(copy));
    },
    /** How the house's own pieces stand: 0 as in the hero, then the arrangements below. */
    stage: (m: number) => (m <= 0 ? 0 : m < meetTiming.windowSwap ? 1 : 2),
    arrangements: [
      { hidden: ["front-door"], moved: {} },
      { hidden: ["front-door", "portrait-window"], moved: moves },
    ] as Arrangement[],
    /** Changes whenever something that throws a shadow has moved. */
    shadowKey: (m: number) => (m > 0 ? doorTurn(m).toFixed(1) + (m >= meetTiming.windowSwap) : ""),
    /** Everything but the camera. "leave" is how the room is left in shot 4. */
    draw(m: number, leave: Leave = staying) {
      const active = m > 0 && !leave.asDrawn;
      door.visible = active;
      door.rotation.y = radians(doorTurn(m) + 90 * leave.doorShut);
      wall.visible = active && m >= meetTiming.windowSwap;
      // From above one would look over the wall at the back of his picture.
      outsideGroup.visible = wall.visible && leave.shuttersShut < 1;
      const { roomLight, leftShutter, rightShutter, doorOpens } = meetTiming;
      const open = [leftShutter, rightShutter].map(({ from: a, to: b }) => smooth(m, a, b) * (1 - leave.shuttersShut));
      const widest = meetPlans[layout?.phone ? "phone" : "desktop"].shutters;
      shutters.forEach(({ first, second, side, behind, panels }, i) => {
        // Seen from outside, shut slats would let thin lines of sun through onto the shadow of the house.
        for (const panel of panels) panel.castShadow = leave.shuttersShut > 0;
        const { swing, fold } = shutterFold(open[i], widest);
        first.rotation.y = -side * radians(swing);
        second.rotation.y = side * radians(fold);
        behind.color.lerpColors(palette["wall-soft"], palette["shutter-deep"], smooth(open[i], 0.1, 0.6));
      });
      const { room, softShade } = shading.uniforms;
      softShade.value = wall.visible ? movedShade : drawnShade;
      room.value.set(
        smooth(m, roomLight.from, roomLight.to) * (1 - leave.outdoors),
        smooth(m, doorOpens.from, doorOpens.to),
        open[0],
        open[1],
      );
    },
    /** Where the camera stands, with the middle of the picture as a share of the screen. */
    view(m: number, start: HeroEnd, place: { x: number; y: number }, drifted: number) {
      const plan = meetPlans[layout!.phone ? "phone" : "desktop"];
      if (!path || start.yaw !== hero?.yaw || start.distance !== hero.distance) {
        hero = start;
        const { width, height, phone, free, above } = layout!;
        const byWidth = (width * plan.across) / plan.group;
        // Desktop keeps a strip of red floor below the wall. Phones fit the frame above the text.
        // The open shutters stand nearer than the wall, so they reach a little lower.
        const frame = { top: top + casing, foot: sill - 0.2 };
        const byHeight = phone
          ? (above - 2 * margin) / (frame.top - frame.foot)
          : (free.height * 0.8) / heights.wall;
        const scale = Math.min(byWidth, byHeight);
        // The header hides the top of the wall, so eye level can't be lower than this.
        const lowest = (heights.wall - eyeLevel) * scale - 4;
        const centred = above / 2 - (eyeLevel - (frame.top + frame.foot) / 2) * scale;
        endY = Math.min(phone ? centred : lowest, lowest) / free.height;
        path = meetPath(start, height / 2 / (scale * lastDistance), plan.doorTan);
      }
      const centred = smooth(m, 0, 0.22);
      const aside = smooth(m, 0.45, 0.95);
      const end = { x: plan.middle, y: endY };
      const camera = path(m);
      return {
        ...camera,
        x: camera.x + drift.forward * drifted,
        place: {
          x: mix(mix(place.x, 0.5, centred), end.x, aside),
          y: mix(mix(place.y, layout!.phone ? 0.44 : 0.52, centred), end.y, aside),
        },
      };
    },
  };
}

export type Meet = ReturnType<typeof buildMeet>;
