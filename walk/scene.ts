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
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { directionAngle, directions, type Direction } from "@/lib/house/direction";
import {
  compass,
  compassShapes,
  frontDoorLeaf,
  houseShapes,
  ringShapes,
  livingTiles,
  type Shape,
} from "@/lib/house/drawing";
import { furniture, heights, house as house2d, rooms, type Rect } from "@/lib/house/plan";
import type { Level } from "./levels";
import { flatGeometry, readPalette, type Palette } from "./flat";
import { cameraCurve, cameraSwing, clamp01, mix, radians, settle, smooth } from "./math";
import {
  caps,
  fromDoor,
  parts as allParts,
  shutters,
  type PartShape,
} from "./parts";
import { bandWidths, createShading } from "./shade";
import { bush, roundedBox } from "./shapes";
import { foldedTo, laidPlan, laneEnd, lanePlans, riseAt, windowDistance, type LaneState } from "./lane-path";
import { drift, lens, sun as sunPath, timing, type CameraPlan } from "./shots";
import { createStoredSun, softShading } from "./stored";

export type Layout = {
  /** The stage, in CSS pixels. */
  width: number;
  height: number;
  /** The still compass: its middle on the stage, and pixels per metre. */
  flat: { x: number; y: number; scale: number };
  /** The part of the stage not covered by the header or the phone bar. */
  free: { x: number; y: number; width: number; height: number };
  camera: CameraPlan;
  /** The free height above the text of shot 3. */
  above: number;
  /** Phones: the free height above the panel of shot 4. */
  aboveLane: number;
};

/** Where the bands of shade lie when no text stands in their way, in metres from the house. */
const bandPlaces = [-12.5, -18.5, 12.6];

/** The same over the paper of shot 4: one crosses it, the others lie on either side. */
const paperBandPlaces = [2.6, -8.2, 11.5];
const heroBands = 0.55;

/** "first" is for the flat drawing. It keeps the first frame quick, so the page can answer a tap. */
type Sharpness = "first" | "best" | "low";

/** Half the width the house takes in the last view, in metres. */
const halfAcross = 6.95;

export type CameraReport = { height: number; swing: number; distance: number; scale: number };

// Light, in linear values. Sky and sun together make a sunlit floor exactly its own colour.
// Without the sun a colour keeps this much, more of the blue than of the red.
const skyInShade = [0.455, 0.505, 0.61] as const;
const groundBefore = 0.5;
const groundAfter = [0.375, 0.41, 0.485] as const;
const channels = ["r", "g", "b"] as const;

/** Each panel: a thin back, four frame pieces, then the slats. */
const slats = 8;
const panelPieces = 5 + slats;

/** A unit box, cylinder or plane that stands on y = 0, so scaling it makes it rise. */
function standing<T extends BufferGeometry>(geometry: T): T {
  geometry.translate(0, 0.5, 0);
  return geometry;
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

/** The red tiles. The ones under furniture stay flat, or they would come up through its drawing. */
function buildTiles() {
  const { x, z, w, d, size } = livingTiles;
  const covered: Rect[] = [...furniture, frontDoorLeaf];
  const tiles: (Rect & { start: number; lift: number })[] = [];
  for (let i = 0; i * size < w - 0.01; i++) {
    for (let j = 0; j * size < d - 0.01; j++) {
      const left = x + i * size;
      const top = z + j * size;
      const rect = { x: left, z: top, w: Math.min(size, x + w - left), d: Math.min(size, z + d - top) };
      const { from, spread, lift } = timing.tiles;
      const start = from + fromDoor(left + rect.w / 2, top + rect.d / 2) * 1.3 * spread;
      tiles.push({ ...rect, start, lift: covered.some((other) => overlaps(rect, other)) ? 0 : lift });
    }
  }
  return tiles;
}

/** The plan on the paper. Its floors end under the walls, or their colour would show along the outside. */
function laidShapes(): Shape[] {
  const inside = 0.17;
  const [x, z] = [house2d.x + inside, house2d.z + inside];
  return houseShapes
    .filter(({ id }) => id !== "base" && id !== "arrow")
    .map((shape) =>
      shape.id.startsWith("floor-")
        ? {
            ...shape,
            lines: shape.lines.map((line) =>
              line.map(([a, b]) => [Math.min(Math.max(a, x), -x), Math.min(Math.max(b, z), -z)] as const),
            ),
          }
        : shape,
    );
}

/** The other floors turn from drawing paper into pale blue tiles. */
const blueFloors = rooms
  .filter((room) => room.id !== "living")
  .flatMap((room) => room.floors)
  .map(
    (floor, i): Shape => ({
      id: `blue-${i}`,
      lines: [
        [
          [floor.x, floor.z],
          [floor.x + floor.w, floor.z],
          [floor.x + floor.w, floor.z + floor.d],
          [floor.x, floor.z + floor.d],
        ],
      ],
      closed: true,
      fill: "wall",
      layer: "base",
    }),
  );

/**
 * Lets the browser answer a tap or a scroll before the next piece of work.
 * Building everything at once would freeze a slow phone for about a second.
 */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

/** The camera of shot 3, seen from the unturned house. */
type MeetModule = typeof import("./meet");
type Meet = import("./meet").Meet;
type Arrangement = import("./meet").Arrangement;
type LaneModule = typeof import("./lane");
type Lane = import("./lane").Lane;
const asDrawn: Arrangement = { hidden: [], moved: {} };

export async function createScene(
  canvas: HTMLCanvasElement,
  firstLevel: Level,
  letters: string[],
  fontFamily: string,
  meetModule: MeetModule,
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
  // Only for the factory's front wall in shot 4.
  renderer.localClippingEnabled = true;
  await pause();

  const palette: Palette = readPalette();
  const scene = new Scene();
  const camera = new PerspectiveCamera(lens, 1, 1, 200);
  camera.rotation.order = "YXZ";
  /** Everything that turns with the chosen direction. */
  const house = new Group();
  scene.add(house);
  /** The house alone, without the lane of shot 4. */
  const home = new Group();
  house.add(home);

  const trash: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(thing: T): T => {
    trash.push(thing);
    return thing;
  };
  await pause();
  const soft = keep(softShading());
  const storedSun = createStoredSun();
  keep(storedSun.texture);
  const shading = createShading(soft, storedSun.texture, meetModule.roomLight);
  const paint = (...options: Parameters<typeof shading.lambert>) => keep(shading.lambert(...options));

  // The flat drawing: the same shapes as the SVG, in the same order.
  // All of it is "transparent", or three.js would draw it in its own order and not in ours.
  const flat = () => paint({ vertexColors: true, depthWrite: false, transparent: true });
  const baseMaterial = flat();
  const discMaterial = flat();
  const ringMaterial = flat();
  const lineMaterial = flat();
  const addFlat = (
    parent: Scene | Group,
    geometry: BufferGeometry,
    material: Material,
    order: number,
  ) => {
    const mesh = new Mesh(keep(geometry), material);
    mesh.receiveShadow = true;
    mesh.renderOrder = order;
    parent.add(mesh);
    return mesh;
  };
  addFlat(scene, flatGeometry(compassShapes, palette, 0), discMaterial, -11);
  addFlat(scene, flatGeometry(ringShapes(), palette, 0), ringMaterial, -8);
  await pause();
  const underWalls = [addFlat(home, flatGeometry(houseShapes.filter((s) => s.layer === "base" && s.id !== "step"), palette, 0), baseMaterial, -7)];
  await pause();
  // The walls' own caps lie on the floor until they rise. The hairline round a window
  // opening only closes gaps in the SVG. Both would flicker at the foot of a 3D wall.
  const top = houseShapes
    .filter((shape) => (shape.layer === "top" || shape.id === "step") && !/^(wall|window|arrow)/.test(shape.id))
    .map((shape) => (shape.id.startsWith("opening-") ? { ...shape, stroke: undefined } : shape));
  underWalls.push(addFlat(home, flatGeometry(top, palette, 0.008), lineMaterial, -5));
  const floorMaterial = keep(
    shading.lambert({ vertexColors: true, depthWrite: false, transparent: true }, "tiles"),
  );
  addFlat(home, flatGeometry(blueFloors, palette, 0), floorMaterial, -6);
  const arrow = houseShapes.filter((shape) => shape.id === "arrow");
  addFlat(home, flatGeometry(arrow, palette, 0), discMaterial, -8);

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
  const groundMaterial = keep(
    shading.ground(palette.neel.clone().lerp(palette["model-ground"], 0.24)),
  );
  const ground = new Mesh(keep(new CircleGeometry(60, 48)), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -12;
  scene.add(ground);

  await pause();
  await pause();
  const solid = paint();
  const instances = (geometry: BufferGeometry, count: number, material: Material = solid, parent: Group = home) => {
    const mesh = keep(new InstancedMesh(keep(geometry), material, count));
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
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
    rounded: roundedBox,
    bush,
  };
  const solids = (["box", "rounded", "cylinder", "bush"] as const).map((shape) => {
    const list = allParts.filter((part) => part.shape === shape);
    const material = shape === "rounded" ? paint({}, "rounded") : solid;
    const mesh = instances(shapeGeometry[shape](), list.length, material);
    list.forEach((part, i) => mesh.setColorAt(i, palette[part.colour]));
    return { list, mesh };
  });

  const capGeometry = new PlaneGeometry(1, 1);
  capGeometry.rotateX(-Math.PI / 2);
  const capMesh = instances(capGeometry, caps.length);
  capMesh.castShadow = false;
  caps.forEach((cap, i) => capMesh.setColorAt(i, palette[cap.colour]));

  await pause();
  const tiles = buildTiles();
  const tileMesh = instances(
    standing(new BoxGeometry(1, 1, 1)),
    tiles.length,
    paint({ color: palette.floor }, "tiles"),
  );
  tileMesh.renderOrder = -6;

  const shutterMesh = instances(
    standing(new BoxGeometry(1, 1, 1)),
    shutters.length * panelPieces,
    // A little light of their own, or the green turns black on the shaded side.
    paint({ emissive: palette.shutter, emissiveIntensity: 0.22 }),
  );
  // Thin slats are finer than the shadow map, which would only make them blotchy.
  shutterMesh.receiveShadow = false;
  for (let i = 0; i < shutterMesh.count; i++) {
    shutterMesh.setColorAt(i, palette[i % panelPieces === 0 ? "gap" : "shutter"]);
  }

  /** Shot 3. It is built once the visitor starts to scroll, so loading the page stays light. */
  let meet: Meet | null = null;

  /** Shot 4, built after shot 3. */
  let lane: Lane | null = null;
  /** The 2D plan in one piece. It takes the place of the whole folded house. */
  let flatPlan: Mesh | null = null;

  const sky = new HemisphereLight(0xffffff, 0xffffff, Math.PI);
  const sunLight = new DirectionalLight(0xffffff, Math.PI);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.radius = 4;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.bias = -0.0009;
  const shadowReach = { left: -9, right: 9, top: 7, bottom: -6, near: 10, far: 55 };
  Object.assign(sunLight.shadow.camera, shadowReach);
  scene.add(sky, sunLight, sunLight.target);

  let level = firstLevel;
  let sharpness: Sharpness = "first";
  let text: DOMRect | null = null;
  let bandsFor = "";
  let layout: Layout | null = null;
  let curves = { height: (at: number) => at, swing: (at: number) => at, frame: (at: number) => at };
  let shadowKey = "";
  let partsKey = "";
  /**
   * The house's own pieces: first as the hero moves them, then one ready copy for each
   * arrangement of shot 3. Rewriting them on the way would make the graphics chip wait.
   */
  const pieces = [{ solids: solids.map(({ mesh }) => mesh), shutters: shutterMesh, arrangement: asDrawn }];
  let copiesReady = false;
  let storedFor = NaN;
  const report: CameraReport = { height: 90, swing: 0, distance: 0, scale: 0 };

  function setSharpness() {
    const phone = window.innerWidth < 1024;
    // Drawing more points than the screen shows makes edges smooth. A phone's lines are
    // thinner and its picture smaller, so it both needs and can afford more of them.
    const full = level === "full";
    let [least, most] = phone ? [2, full ? 2.5 : 2] : [1.5, 1.75];
    if (sharpness === "first") [least, most] = full ? [1.5, 1.75] : [1.25, 1.25];
    if (sharpness === "low") least = most = phone ? 1.5 : 1.25;
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, least), most));
  }

  function applyLevel() {
    const shadows = level === "full";
    renderer.shadowMap.enabled = shadows;
    sunLight.castShadow = shadows;
    // Without a shadow map, shade.ts reads the stored shadow instead.
    solids.forEach(({ mesh }) => ((mesh.material as Material).needsUpdate = true));
    for (const material of [baseMaterial, discMaterial, ringMaterial, lineMaterial, floorMaterial]) {
      material.needsUpdate = true;
    }
    groundMaterial.needsUpdate = true;
    shadowKey = partsKey = "";
    copiesReady = false;
  }
  applyLevel();

  // Prepares the graphics programs one by one, so the first frame has nothing left to wait for.
  const ready = new Set<Mesh>();
  async function prepare() {
    const waiting: Mesh[] = [];
    scene.traverse((child) => child instanceof Mesh && !ready.has(child) && waiting.push(child));
    for (const mesh of waiting) {
      await pause();
      ready.add(mesh);
      await renderer.compileAsync(mesh, camera, scene);
    }
    await pause();
  }
  await prepare();

  let gone = false;
  /** Builds shot 3 in short steps. Until it is done the walk waits at the end of shot 2. */
  async function buildMeet() {
    await pause();
    if (gone) return;
    const built = meetModule.buildMeet({ house: home, palette, shading, solid, keep, instances, place });
    built.draw(0);
    for (const arrangement of built.arrangements) {
      const copy = (mesh: InstancedMesh) => {
        const next = instances(mesh.geometry, mesh.count, mesh.material as Material);
        next.instanceColor = mesh.instanceColor;
        next.receiveShadow = mesh.receiveShadow;
        next.visible = false;
        return next;
      };
      pieces.push({ solids: solids.map(({ mesh }) => copy(mesh)), shutters: copy(shutterMesh), arrangement });
    }
    if (layout) built.resize({ ...layout, phone: layout.width < 1024 });
    await prepare();
    if (!gone) meet = built;
  }

  /** The same for shot 4: until it is done the walk waits at his window. */
  async function buildLane(module: LaneModule) {
    await pause();
    if (gone) return;
    flatPlan = new Mesh(keep(flatGeometry(laidShapes(), palette, 0.004)), lineMaterial);
    flatPlan.receiveShadow = true;
    flatPlan.renderOrder = -4.5;
    flatPlan.visible = false;
    home.add(flatPlan);
    const built = module.buildLane({ house, palette, shading, shade: groundMaterial.color, keep, instances, place });
    await prepare();
    if (gone) return;
    lane = built;
  }

  function resize(next: Layout) {
    layout = next;
    setSharpness();
    const { keys } = next.camera;
    curves = {
      height: cameraCurve(keys, "height"),
      swing: cameraCurve(keys, "swing"),
      frame: cameraCurve(keys, "frame"),
    };
    renderer.setSize(next.width, next.height, false);
    camera.aspect = next.width / next.height;
    // Shade on the ground fades out before it would be cut off by the plain header.
    const ratio = renderer.getPixelRatio();
    shading.uniforms.topEdge.value.set((next.height - next.free.y) * ratio, 110 * ratio);
    meet?.resize({ ...next, phone: next.width < 1024 });
    keepClear(text);
  }

  /** Keeps shadows and bands of shade off text that stands on the bare ground. */
  function keepClear(box: DOMRect | null) {
    text = box;
    bandsFor = "";
    if (!box || !layout) return;
    const ratio = renderer.getPixelRatio();
    shading.uniforms.clear.value
      .set(box.x + box.width / 2, layout.height - box.y - box.height / 2, box.width / 2, box.height / 2)
      .multiplyScalar(ratio);
  }

  /** Moves a band that would lie under the text in the last view to the nearest free place. */
  function placeBands(doorAngle: number) {
    const key = `${doorAngle}`;
    if (!layout || key === bandsFor) return;
    bandsFor = key;
    let [low, high] = [Infinity, -Infinity];
    if (text) {
      moveCamera(1, doorAngle, layout);
      camera.updateMatrixWorld();
      const bearing = radians(sunPath.high.bearing);
      for (const x of [text.left, text.right]) {
        for (const y of [text.top, text.bottom]) {
          const point = new Vector3((x / layout.width) * 2 - 1, 1 - (y / layout.height) * 2, 0.5).unproject(camera);
          // On from the camera through that spot, down to the ground.
          const along = camera.position.y / (camera.position.y - point.y);
          point.sub(camera.position).multiplyScalar(along).add(camera.position);
          const across = point.x * Math.cos(bearing) + point.z * Math.sin(bearing);
          low = Math.min(low, across);
          high = Math.max(high, across);
        }
      }
    }
    const places = bandPlaces.map((place, i) => {
      const half = Number(bandWidths[i]) + 0.7;
      if (place + half < low || place - half > high) return place;
      const free = [low - half, high + half].filter((at) => Math.abs(at) > 10);
      return free.sort((a, b) => Math.abs(a - place) - Math.abs(b - place))[0] ?? place;
    });
    shading.uniforms.bandsAt.value.fromArray(places);
  }

  /** The hero's bands of morning light again, now over the paper too. */
  function layBands(amount: number) {
    const { bands, bandsAt, paperBands } = shading.uniforms;
    paperBands.value = amount;
    if (amount === 0) return;
    bandsFor = "";
    bandsAt.value.fromArray(paperBandPlaces);
    bands.value = heroBands * amount;
  }

  /** Where the house's left edge ends up on the stage, in CSS pixels. */
  function houseLeft() {
    if (!layout) return 0;
    const { free, camera: plan } = layout;
    const scale = Math.min(free.width / plan.fit.across, free.height / plan.fit.down);
    return free.x + free.width * plan.place.x - halfAcross * scale;
  }

  /** "drifted" is how far the hold after shot 2 has come. Shot 3 goes on from where it ends. */
  function moveCamera(at: number, doorAngle: number, view: Layout, drifted = 0) {
    const { flat, free, camera: plan } = view;
    const frame = curves.frame(at);
    const endScale = Math.min(free.width / plan.fit.across, free.height / plan.fit.down);
    const scale = Math.exp(mix(Math.log(flat.scale), Math.log(endScale), frame));
    const x = mix(flat.x, free.x + free.width * plan.place.x, frame);
    const y = mix(flat.y, free.y + free.height * plan.place.y, frame);

    const height = curves.height(at);
    const settled = curves.swing(at) * cameraSwing(doorAngle, plan.besideDoor, sunPath.high.bearing);
    // Drifting goes towards the front door, the way shot 3 will go.
    const side = Math.sign(Math.sin(radians(settled - 180 + doorAngle)));
    const swing = settled - side * drift.swing * drifted;
    const distance = (view.height / 2 / Math.tan(radians(lens / 2)) / scale) * (1 - drift.closer * drifted);
    const [h, s] = [radians(height), radians(swing)];
    camera.position.set(
      Math.cos(h) * Math.sin(s) * distance,
      Math.sin(h) * distance + frame,
      Math.cos(h) * Math.cos(s) * distance,
    );
    camera.rotation.set(-h, s, 0);
    camera.fov = lens;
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

  /** Which side of the front door has the better light: 1 is the right of the plan, -1 the left. */
  function betterSide(doorAngle: number) {
    const yaw = radians(cameraSwing(doorAngle, 30, sunPath.high.bearing) + doorAngle);
    return Math.sin(yaw) < 0 ? -1 : 1;
  }

  /** Shot 4 goes on from his window. It looks from the same side as the hero. */
  function alongLane(from: ReturnType<Meet["view"]>, { rise, x }: LaneState, doorAngle: number, view: Layout) {
    const phone = view.width < 1024;
    const plan = lanePlans[phone ? "phone" : "desktop"];
    const { free } = view;
    const down = phone ? view.aboveLane : free.height;
    const scale = Math.min(free.width / plan.fit.across, down / plan.fit.down);
    const tan = Math.tan(radians(lens / 2));
    const distance = view.height / 2 / tan / scale;
    const end = laneEnd(plan, 180 - betterSide(doorAngle) * plan.beside, distance, tan);
    const [turn, reach] = [radians(from.yaw), windowDistance];
    // The same camera, told as a look at the window.
    const start = { ...from, x: from.x - Math.sin(turn) * reach, z: from.z - Math.cos(turn) * reach, distance: reach };
    const now = riseAt(start, end, rise);
    const [h, s] = [radians(now.pitch), radians(now.yaw)];
    const moved = smooth(rise, 0, 0.9);
    return {
      x: now.x + x * smooth(rise, 0, 1) + Math.cos(h) * Math.sin(s) * now.distance,
      y: now.y + Math.sin(h) * now.distance,
      z: now.z + Math.cos(h) * Math.cos(s) * now.distance,
      yaw: now.yaw,
      pitch: now.pitch,
      tan: now.tan,
      place: {
        x: mix(from.place.x, plan.place.x, moved),
        y: mix(from.place.y, (plan.place.y * down) / free.height, moved),
      },
      away: now.distance,
    };
  }

  /** Shot 3 goes on from where the hero's camera ends. */
  function moveInside(m: number, doorAngle: number, view: Layout, drifted: number, along: LaneState | null) {
    moveCamera(1, doorAngle, view, 1);
    const { free, camera: plan } = view;
    const inside = meet!.view(
      m,
      {
        yaw: (((report.swing + doorAngle) % 360) + 360) % 360,
        pitch: report.height,
        distance: report.distance,
        tan: Math.tan(radians(lens / 2)),
      },
      plan.place,
      drifted,
    );
    const seen = along ? alongLane(inside, along, doorAngle, view) : { ...inside, away: Math.hypot(inside.x, inside.y, inside.z) };
    const { x, y, z, yaw, pitch, tan, place: at, away } = seen;
    const turn = radians(doorAngle);
    camera.position.set(
      x * Math.cos(turn) - z * Math.sin(turn),
      y,
      x * Math.sin(turn) + z * Math.cos(turn),
    );
    camera.rotation.set(-radians(pitch), radians(yaw - doorAngle), 0);
    camera.fov = (Math.atan(tan) * 360) / Math.PI;
    camera.near = Math.max(0.1, away - (along ? 45 : 26));
    camera.far = away + 60;
    camera.setViewOffset(
      view.width,
      view.height,
      view.width / 2 - free.x - free.width * at.x,
      view.height / 2 - free.y - free.height * at.y,
      view.width,
      view.height,
    );
  }

  const risen = (at: number) => (start: number, each: number) => settle((at - start) / each);

  function movePieces(at: number, { solids: meshes, shutters: panels, arrangement }: (typeof pieces)[number]) {
    const rise = risen(at);
    const { hidden, moved } = arrangement;
    solids.forEach(({ list }, shape) => {
      const mesh = meshes[shape];
      list.forEach((part, i) => {
        const gone = (level === "light" && part.small) || (part.group && hidden.includes(part.group));
        const up = gone ? 0 : rise(part.start, part.each);
        const on = up > 0.0005 ? 1 : 0;
        const move = part.item ? moved[part.item] : undefined;
        place(
          mesh,
          i,
          part.x + part.w / 2 + (move?.x ?? 0),
          part.y0 * up,
          part.z + part.d / 2 + (move?.z ?? 0),
          part.w * on,
          Math.max((part.y1 - part.y0) * up, 0.0001),
          part.d * on,
        );
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    moveShutters(at, rise, panels, hidden);
  }

  function moveParts(at: number) {
    const rise = risen(at);
    movePieces(at, pieces[0]);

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
        // A hair wider than the wall once it is up, or a white line shows along the edge.
        cap.shrinks && cap.w < cap.d ? cap.w * wide : cap.w * Math.sign(wide) + 0.016 * up,
        1,
        cap.shrinks && cap.d < cap.w ? cap.d * wide : cap.d * Math.sign(wide) + 0.016 * up,
      );
    });
    capMesh.instanceMatrix.needsUpdate = true;

    tiles.forEach((tile, i) => {
      const t = clamp01((at - tile.start) / timing.tiles.each);
      const lift = Math.sin(Math.PI * t) ** 2 * tile.lift;
      const on = t > 0 ? 1 : 0;
      const [x, z] = [tile.x + tile.w / 2, tile.z + tile.d / 2];
      place(tileMesh, i, x, lift - 0.036, z, tile.w * on, 0.04, tile.d * on);
    });
    tileMesh.instanceMatrix.needsUpdate = true;
  }

  function moveShutters(
    at: number,
    rise: (start: number, each: number) => number,
    panels: InstancedMesh,
    hidden: Arrangement["hidden"],
  ) {
    const m = panels.instanceMatrix.array;
    const tall = heights.windowTop - heights.sill;
    shutters.forEach((shutter, index) => {
      const up = shutter.group && hidden.includes(shutter.group) ? 0 : rise(shutter.wallStart, timing.walls.each);
      const closed = smooth(at, shutter.start, shutter.start + timing.shutters.each);
      const angle = Math.PI * 0.97 * (1 - closed);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const { along, outward } = shutter;
      const dir = { x: along.x * cos + outward.x * sin, z: along.z * cos + outward.z * sin };
      const face = { x: outward.x * cos - along.x * sin, z: outward.z * cos - along.z * sin };
      // A mirrored box would show its inside, so turn it back when needed.
      const flip = dir.x * face.z - dir.z * face.x > 0 ? 1 : -1;
      // Open panels rest on the outside of the wall; sunk into it, the wall would cut through
      // their slats and flicker. Closed ones sit a little inside, so its edge shades them.
      const inset = mix(0.13, -0.16, closed);
      const shown = up > 0.02 ? 1 : 0;
      const edge = 0.075;
      const width = shutter.width - 0.012;

      /** "from" and "wide" run along the panel; "low" and "high" up it. */
      const piece = (
        i: number,
        from: number,
        wide: number,
        low: number,
        high: number,
        thick: number,
        tilt = 0,
        /** Where its middle sits between the panel's two faces. */
        centre = 0.045,
      ) => {
        const o = (index * panelPieces + i) * 16;
        const middle = from + wide / 2;
        const depth = thick * smooth(up, 0.02, 0.3);
        m[o] = dir.x * wide * shown * flip;
        m[o + 2] = dir.z * wide * shown * flip;
        // A tilted slat leans back, so its face looks up and out and catches the light.
        const [lean, stand] = [Math.sin(tilt), Math.cos(tilt)];
        const long = Math.max((high - low) * up, 0.0001);
        m[o + 4] = -face.x * lean * long;
        m[o + 5] = stand * long;
        m[o + 6] = -face.z * lean * long;
        m[o + 8] = face.x * stand * depth;
        m[o + 9] = lean * depth;
        m[o + 10] = face.z * stand * depth;
        const out = centre + (lean * long) / 2;
        m[o + 12] = shutter.x + dir.x * middle + face.x * out + outward.x * inset;
        m[o + 13] = (heights.sill + low) * up;
        m[o + 14] = shutter.z + dir.z * middle + face.z * out + outward.z * inset;
        m[o + 15] = 1;
      };

      piece(0, 0.01, width - 0.02, 0.01, tall - 0.01, 0.012);
      piece(1, 0.006, edge, 0, tall, 0.09);
      piece(2, width - edge, edge, 0, tall, 0.09);
      piece(3, edge, width - edge * 2, 0, edge, 0.09);
      piece(4, edge, width - edge * 2, tall - edge, tall, 0.09);
      const step = (tall - edge * 2) / slats;
      for (let i = 0; i < slats; i++) {
        const low = edge + i * step + step * 0.12;
        piece(5 + i, edge, width - edge * 2, low, low + step * 0.78, 0.03, 0.6);
      }
    });
    panels.instanceMatrix.needsUpdate = true;
  }

  /** Sun and ground go along the lane. The shadow map moves in whole points, or its edges would crawl. */
  function followLane(along: LaneState | null, doorAngle: number) {
    const { target, shadow } = sunLight;
    const wide = along !== null;
    const reach = wide ? { ...shadowReach, left: -15, right: 15, top: 12, bottom: -11, near: 5, far: 65 } : shadowReach;
    if (shadow.camera.left !== reach.left) {
      Object.assign(shadow.camera, reach);
      // The points of the wider map are larger, so surfaces need more room to not shade themselves.
      shadow.normalBias = wide ? 0.07 : 0.03;
      shadow.bias = wide ? -0.0014 : -0.0009;
      shadow.camera.updateProjectionMatrix();
    }
    const turn = radians(doorAngle);
    const x = wide ? along.x * smooth(along.rise, 0, 1) : 0;
    ground.position.set(x * Math.cos(turn), 0, x * Math.sin(turn));
    target.position.copy(ground.position);
    if (!wide) return;
    const [towards, height] = [radians(sunPath.high.bearing), radians(sunPath.high.height)];
    const across = new Vector3(Math.cos(towards), 0, Math.sin(towards));
    const flat = new Vector3(Math.sin(towards), 0, -Math.cos(towards));
    const points = shadow.mapSize.x;
    const stepAcross = (reach.right - reach.left) / points;
    const stepAlong = (reach.top - reach.bottom) / points / Math.sin(height);
    const a = Math.round(target.position.dot(across) / stepAcross) * stepAcross;
    const b = Math.round(target.position.dot(flat) / stepAlong) * stepAlong;
    target.position.copy(across.multiplyScalar(a)).add(flat.multiplyScalar(b));
    sunLight.position.add(target.position);
  }

  function moveLight(at: number, m: number, stand: number) {
    const amount = 0.35 * smooth(at, 0.18, 0.4) + 0.65 * smooth(at, timing.sun.from, timing.sun.to);
    const climb = smooth(at, 0.35, 0.92);
    const height = radians(mix(sunPath.low.height, sunPath.high.height, climb));
    const bearing = radians(mix(sunPath.low.bearing, sunPath.high.bearing, climb));
    sunLight.position.set(
      Math.sin(bearing) * Math.cos(height) * 30,
      Math.sin(height) * 30,
      -Math.cos(bearing) * Math.cos(height) * 30,
    );
    // The sum below holds for the sun at any height.
    const full = Math.sin(height);
    channels.forEach((channel, i) => {
      const shade = mix(1, skyInShade[i], amount);
      sky.color[channel] = shade;
      sky.groundColor[channel] = mix(groundBefore, groundAfter[i], amount);
      sunLight.color[channel] = (1 - shade) / full;
    });
    groundMaterial.opacity = 0.64 * amount;

    const { softWalls, softFurniture, linesFade, floors } = timing;
    const { uniforms } = shading;
    uniforms.sunRise.value = Math.sin(height);
    uniforms.acrossSun.value.set(Math.cos(bearing), Math.sin(bearing));
    uniforms.clearAmount.value = text ? 0.9 * smooth(at, 0.6, 0.85) * (1 - smooth(m, 0, 0.12)) : 0;
    // At eye level the bands on the far ground would only be streaks.
    uniforms.bands.value = heroBands * smooth(at, timing.sun.from, timing.sun.to) * (1 - smooth(m, 0.02, 0.18));
    uniforms.softAmount.value.set(
      smooth(stand, softWalls.from, softWalls.to),
      smooth(stand, softFurniture.from, softFurniture.to),
    );
    uniforms.tileLines.value = smooth(stand, floors.from, floors.to);
    lineMaterial.opacity = 1 - smooth(stand, linesFade.from, linesFade.to);
    lineMaterial.visible = lineMaterial.opacity > 0;
    floorMaterial.opacity = smooth(stand, floors.from, floors.to);
    floorMaterial.visible = floorMaterial.opacity > 0;
    uniforms.storedSunAmount.value = level === "full" ? 0 : Math.min(smooth(at, 0.5, 0.75), smooth(stand, 0.2, 0.7));
  }

  function moveLetters(at: number, chosen: Direction, rise: number) {
    const { discFade, ringShow, lettersSwap } = timing;
    const disc = 1 - smooth(at, discFade.from, discFade.to);
    discMaterial.opacity = disc;
    discMaterial.visible = disc > 0;
    // The lane takes the ring's place. From inside the house nobody sees it go.
    ringMaterial.opacity = 0.82 * smooth(at, ringShow.from, ringShow.to) * (1 - smooth(rise, 0, 0.1));
    ringMaterial.visible = ringMaterial.opacity > 0;
    const shown = smooth(at, lettersSwap.from, lettersSwap.to) * disc;
    letterMaterial.opacity = shown;
    chip.material.opacity = shown;
    letterMesh.visible = chip.visible = shown > 0;
    const a = radians(directionAngle(chosen));
    chip.position.x = Math.sin(a) * compass.letters;
    chip.position.z = -Math.cos(a) * compass.letters;
  }

  return {
    report,
    renderer,
    houseLeft,
    resize,
    keepClear,
    setLevel(next: Level) {
      level = next;
      applyLevel();
      if (layout) resize(layout);
    },
    setSharpness(next: Sharpness) {
      sharpness = next;
      if (layout) resize(layout);
    },
    buildMeet,
    buildLane,
    showPortrait(image: HTMLImageElement) {
      if (meet) renderer.initTexture(meet.showPortrait(image));
    },
    /** Draws one frame. "at" is the scroll position, "m" the place in shot 3, "drifts" how far the holds after shots 2 and 3 have come, "doorAngle" the turn of the house, "state" the place in shot 4. */
    draw(at: number, m: number, drifts: [number, number], doorAngle: number, chosen: Direction, state: LaneState) {
      if (!layout) return;
      house.rotation.y = -radians(doorAngle);
      house.updateMatrixWorld();
      shading.uniforms.toHouse.value.copy(house.matrixWorld).invert();
      if (level === "light" && storedFor !== directionAngle(chosen)) {
        storedFor = directionAngle(chosen);
        storedSun.update(sunPath.high.bearing - storedFor, sunPath.high.height);
      }
      placeBands(doorAngle);
      if (!meet) m = 0;
      const along = lane && meet && state.rise > 0 ? state : null;
      if (m > 0) moveInside(m, doorAngle, layout, smooth(drifts[1], 0, 1), along);
      else moveCamera(at, doorAngle, layout, smooth(drifts[0], 0, 1));
      const stage = along?.asDrawn ? 0 : (meet?.stage(m) ?? 0);
      const stand = along ? foldedTo(along.move.online) : at;
      const rise = along?.rise ?? 0;
      /** Nothing of the house stands any more. */
      const flat = along !== null && stand <= timing.walls.from;
      home.visible = !along || Math.abs(along.x) < 34;
      // In shot 3 the house stands as it does at the end of shot 2, so its caps and tiles stay put.
      if (`${stand}` !== partsKey) {
        partsKey = `${stand}`;
        moveParts(stand);
      }
      if (meet && !copiesReady) {
        copiesReady = true;
        pieces.slice(1).forEach((copy) => movePieces(1, copy));
      }
      pieces.forEach((set, i) => {
        for (const mesh of [...set.solids, set.shutters]) mesh.visible = i === stage && !flat;
      });
      capMesh.visible = tileMesh.visible = !flat;
      for (const mesh of underWalls) mesh.visible = !flat;
      if (flatPlan) flatPlan.visible = flat;
      const laid = along ? smooth(along.move.online, 0.2, 1) : 0;
      home.position.x = laidPlan.x * laid;
      home.scale.set(mix(1, laidPlan.size, laid), 1, mix(1, laidPlan.size, laid));
      meet?.draw(m, along ? {
        shuttersShut: smooth(rise, 0, 0.24),
        doorShut: smooth(rise, 0.1, 0.4) - along.move.home,
        outdoors: smooth(rise, 0.12, 0.5),
        asDrawn: along.asDrawn,
      } : undefined);
      lane?.draw(state, betterSide(doorAngle), doorAngle, { opacity: groundMaterial.opacity, light: level === "light" });
      moveLight(at, m, stand);
      followLane(along, doorAngle);
      layBands(along ? smooth(along.move.online, 0.4, 1) : 0);
      moveLetters(at, chosen, rise);

      // Nothing that casts a shadow moves after the sun has settled.
      const key = `${Math.min(at, 0.93)} ${doorAngle} ${meet?.shadowKey(m)} ${along ? JSON.stringify(along) : ""}`;
      if (level === "full" && key !== shadowKey) {
        shadowKey = key;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
    },
    dispose() {
      gone = true;
      trash.forEach((thing) => thing.dispose());
    },
  };
}

export type WalkScene = Awaited<ReturnType<typeof createScene>>;
