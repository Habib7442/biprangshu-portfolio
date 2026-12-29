/**
 * The light inside the living room in shot 3. It always comes in at the front door and the
 * portrait window, whichever way the house faces, so the room is bright for all 8 directions.
 * "room" holds: how much of it shows, the door, the left and the right shutter, each 0 to 1.
 */
export const roomLight = /* glsl */ `
  uniform vec4 room;
  float between(float at, float low, float high, float soft) {
    return smoothstep(low - soft, low + soft, at) * (1.0 - smoothstep(high - soft, high + soft, at));
  }
  /** 1 inside the house and in its windows, 0 on the outside of the front. */
  float inRoom(vec3 p) {
    return room.x * smoothstep(-3.98, -3.9, p.z);
  }
  vec3 roomLight(vec3 p, vec3 n) {
    float opened = 0.5 * (room.z + room.w);
    // Morning light through the window: back along its direction to the opening.
    vec3 sun = normalize(vec3(1.0, 0.58, -0.35));
    float run = max(4.9 - p.x, 0.0);
    float soft = 0.03 + run * 0.035;
    float z = p.z - run * 0.35;
    float beam = between(p.y + run * 0.58, 0.45, 2.35, soft)
      * (between(z, -2.4, -1.4, soft) * room.z + between(z, -1.4, -0.4, soft) * room.w);
    // The low table is the only thing standing in it.
    float back = max(0.38 - p.y, 0.0) / 0.58;
    vec2 over = vec2(p.x + back, p.z - back * 0.35);
    beam *= 1.0 - step(p.y, 0.3) * between(over.x, 2.05, 3.25, 0.04) * between(over.y, -0.8, -0.2, 0.04);
    // The same through the front door, which opens from the left as you come in.
    vec3 morning = normalize(vec3(0.22, 0.6, -1.0));
    float deep = max(p.z + 3.9, 0.0);
    float wide = 0.03 + deep * 0.05;
    float x = p.x + deep * 0.22;
    float patchAtDoor = between(x, 0.85 - 1.7 * room.y, 0.85, wide) * (1.0 - smoothstep(2.1 - wide, 2.1 + wide, p.y + deep * 0.6));
    patchAtDoor *= room.y * step(-3.9, p.z);
    // Soft light spreading from both openings.
    vec3 toWindow = vec3(4.9, 1.5, -1.4) - p;
    float window = opened * (0.35 + 0.65 * max(dot(n, normalize(toWindow)), 0.0)) / (1.0 + 0.05 * dot(toWindow, toWindow));
    vec3 toDoor = vec3(0.0, 1.4, -4.0) - p;
    float door = room.y * (0.35 + 0.65 * max(dot(n, normalize(toDoor)), 0.0)) / (1.0 + 0.1 * dot(toDoor, toDoor));
    vec3 light = vec3(0.76, 0.78, 0.815) - 0.2 * max(n.y, 0.0);
    light += vec3(0.72, 0.71, 0.68) * window + vec3(0.36, 0.35, 0.33) * door;
    light += vec3(0.62, 0.54, 0.42) * (beam * max(dot(n, sun), 0.0) * 1.5 + patchAtDoor * max(dot(n, morning), 0.0) * 1.4);
    // A floor in the sun is its own colour, and never burns out.
    return min(light, vec3(1.08));
  }
`;
