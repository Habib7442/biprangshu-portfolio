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
import { doorTurn, eyeLevel, meetPath, meetPlans, meetTiming, portraitWindow as opening, type HeroEnd } from "./meet-path";
import { parts } from "./parts";
import type { Shading } from "./shade";

export { meetPlans } from "./meet-path";
export { roomLight } from "./room-light";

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

const slats = 14;
/** How far the shutters open. They stay in sight and frame him. */
const openTurn = radians(82);

const box = () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

export function buildMeet({ house, palette, shading, solid, keep, instances, place }: Tools) {
  const { from, to, sill, top, inside, outside } = opening;
  const tall = top - sill;
  const thick = outside - inside;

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

  // The wall below and above the taller window.
  const wall = new Group();
  house.add(wall);
  const ends = instances(box(), 2, solid, wall);
  [[0, sill], [top, heights.wall]].forEach(([low, high], i) => {
    ends.setColorAt(i, palette.white);
    place(ends, i, inside + thick / 2, low, (from + to) / 2, thick, high - low, to - from);
  });

  // Two shutters: a frame, slats, and the daylight that shows between them.
  const half = (to - from) / 2;
  const edge = 0.085;
  const wood = keep(shading.lambert({ emissive: palette.shutter, emissiveIntensity: 0.2 }));
  const lightSheet = keep(new BoxGeometry(0.004, 1, 1));
  const lightPaint = keep(new MeshBasicMaterial({ color: palette["wall-soft"] }));
  const shutters = [
    { hinge: from, side: 1 },
    { hinge: to, side: -1 },
  ].map(({ hinge, side }) => {
    const group = new Group();
    group.position.set(outside - 0.06, sill, hinge);
    wall.add(group);
    const mesh = instances(box(), 4 + slats, wood, group);
    const width = half - 0.006;
    const middle = (side * width) / 2;
    const put = (i: number, y: number, h: number, z: number, d: number, w = 0.055) => {
      mesh.setColorAt(i, palette.shutter);
      place(mesh, i, 0, y, z, w, h, d);
    };
    put(0, 0, tall, (side * edge) / 2, edge);
    put(1, 0, tall, side * (width - edge / 2), edge);
    put(2, 0, edge, middle, width - edge * 2);
    put(3, tall - edge, edge, middle, width - edge * 2);
    const step = (tall - edge * 2) / slats;
    for (let i = 0; i < slats; i++) {
      const at = 4 + i;
      put(at, edge + i * step + step * 0.1, step * 0.84, middle, width - edge * 2, 0.022);
      // Leaning out at the foot, like real slats, so they catch the light from the room.
      const m = mesh.instanceMatrix.array;
      m[at * 16 + 4] = -0.35 * step;
    }
    // Bright daylight behind the slats, or his dark suit would show between them.
    const light = new Mesh(lightSheet, lightPaint);
    light.scale.set(1, tall - edge * 2, width - edge * 2);
    light.position.set(0.012, tall / 2, middle);
    group.add(light);
    return { group, side };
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
  const centre = (from + to) / 2;
  sheet(flat(palette.wall), 6.7, 1.35, centre, 9, 2.7, 1);

  // A very soft shade from the window frame on what stands behind it.
  const size = 48;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [u, v] = [(i % size) / (size - 1), Math.floor(i / size) / (size - 1)];
    const dark = Math.max(Math.exp(-(1 - v) / 0.07), 0.7 * Math.exp(-Math.min(u, 1 - u) / 0.05));
    data.set([255, 255, 255, 255 * dark], i * 4);
  }
  const shade = keep(new DataTexture(data, size, size));
  shade.magFilter = shade.minFilter = LinearFilter;
  shade.needsUpdate = true;
  const shadeMaterial = flat(palette.neel, shade);
  shadeMaterial.opacity = 0.3;
  shadeMaterial.depthWrite = false;
  sheet(shadeMaterial, outside + 0.005, sill + tall / 2, centre, to - from, tall, 3);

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
  const portrait = sheet(portraitMaterial, outside + 1.1, 1.2, centre - 0.13, 1, 1, 2);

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
      const width = 2.42;
      const high = (width * copy.height) / copy.width;
      portrait.scale.set(width, high, 1);
      portrait.position.y = 0.15 + high / 2;
      return (portraitMaterial.map = picture(copy));
    },
    hidden: (m: number) => ({ "front-door": m > 0, "portrait-window": m >= meetTiming.windowSwap }),
    /** Changes whenever something that throws a shadow has moved. */
    shadowKey: (m: number) => (m > 0 ? doorTurn(m).toFixed(1) : ""),
    /** Everything but the camera. */
    draw(m: number) {
      const active = m > 0;
      door.visible = active;
      door.rotation.y = radians(doorTurn(m));
      wall.visible = outsideGroup.visible = m >= meetTiming.windowSwap;
      const { roomLight, leftShutter, rightShutter, doorOpens } = meetTiming;
      const open = [leftShutter, rightShutter].map(({ from: a, to: b }) => smooth(m, a, b));
      shutters.forEach(({ group, side }, i) => (group.rotation.y = side * openTurn * open[i]));
      const { room } = shading.uniforms;
      room.value.set(
        smooth(m, roomLight.from, roomLight.to),
        smooth(m, doorOpens.from, doorOpens.to),
        open[0],
        open[1],
      );
    },
    /** Where the camera stands, with the middle of the picture as a share of the screen. */
    view(m: number, start: HeroEnd, place: { x: number; y: number }) {
      const plan = meetPlans[layout!.phone ? "phone" : "desktop"];
      if (!path || start.yaw !== hero?.yaw || start.distance !== hero.distance) {
        hero = start;
        const { width, height, phone, free, above } = layout!;
        const room = phone ? above * 0.86 : free.height * plan.fit.down;
        const scale = Math.min((width * plan.fit.across) / (to - from), room / tall);
        // Eye level is a little above the middle of the window.
        if (phone) endY = (above / 2 - (eyeLevel - (sill + top) / 2) * scale) / free.height;
        // The camera ends 4.05 m from the window's inner edge.
        path = meetPath(start, height / 2 / (scale * 4.05), plan.doorTan);
      }
      const centred = smooth(m, 0, 0.22);
      const aside = smooth(m, 0.45, 0.95);
      const end = { x: plan.place.x, y: layout!.phone ? endY : plan.place.y };
      return {
        ...path(m),
        place: {
          x: mix(mix(place.x, 0.5, centred), end.x, aside),
          y: mix(mix(place.y, layout!.phone ? 0.44 : 0.52, centred), end.y, aside),
        },
      };
    },
  };
}

export type Meet = ReturnType<typeof buildMeet>;
