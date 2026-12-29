/**
 * The light inside the living room in shot 3. It belongs to the scene and not to the real sun,
 * so the room is the same bright morning for all 8 directions.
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
  float whiteness(vec3 colour) {
    return smoothstep(0.6, 0.68, min(colour.r, min(colour.g, colour.b)));
  }
  /** Paper is a warm white. Indoors the cool light would leave it beige, so it is evened out. */
  vec3 roomPaint(vec3 colour) {
    return colour * mix(vec3(1.0), vec3(1.185, 1.275, 1.365), whiteness(colour));
  }
  vec3 roomLight(vec3 p, vec3 n, float white) {
    float opened = 0.5 * (room.z + room.w);
    // Sun across the window wall, as if through the slats of a tall window on the front. A point
    // goes back along the light to that window; the slats are stripes in height there.
    float run = max(p.z + 3.9, 0.0);
    float high = p.y + run * 0.42;
    float along = p.x - run * 0.5;
    float soft = 0.02 + run * 0.008;
    float slat = abs(fract(high / 0.36) - 0.5) * 0.36;
    float bands = 1.0 - smoothstep(0.115 - soft, 0.115 + soft, slat);
    bands *= between(high, 2.36, 4.0, 0.12) * between(along, 1.75, 4.1, 0.3);
    bands *= smoothstep(0.05, 0.3, dot(n, normalize(vec3(-0.5, 0.42, -1.0)))) * smoothstep(0.15, 1.0, opened);
    // Sun through the portrait window, which lands on the floor in front of it.
    float deep = max(4.9 - p.x, 0.0);
    float edge = 0.025 + deep * 0.03;
    float z = p.z - deep * 0.4;
    float beam = between(p.y + deep * 1.15, 0.45, 2.35, edge)
      * (between(z, -2.4, -1.4, edge) * room.z + between(z, -1.4, -0.4, edge) * room.w);
    beam *= smoothstep(0.0, 0.4, dot(n, normalize(vec3(1.0, 1.15, -0.4))));
    // The same through the front door, which opens from the left as you come in.
    float wide = 0.03 + run * 0.05;
    float x = p.x + run * 0.22;
    float door = between(x, 0.85 - 1.7 * room.y, 0.85, wide) * (1.0 - smoothstep(2.1 - wide, 2.1 + wide, p.y + run * 0.6));
    door *= room.y * step(-3.9, p.z) * smoothstep(0.0, 0.4, dot(n, normalize(vec3(0.22, 0.6, -1.0))));
    // Soft daylight spreading from both openings.
    vec3 toWindow = vec3(4.9, 1.5, -1.4) - p;
    vec3 toDoor = vec3(0.0, 1.4, -4.0) - p;
    float spread = 0.62 * opened * (0.3 + 0.7 * max(dot(n, normalize(toWindow)), 0.0)) / (1.0 + 0.05 * dot(toWindow, toWindow));
    spread += 0.5 * room.y * (0.3 + 0.7 * max(dot(n, normalize(toDoor)), 0.0)) / (1.0 + 0.08 * dot(toDoor, toDoor));
    // The wall round the window lies in the shade of its frame and shutters.
    float onWall = step(4.88, p.x) * step(n.x, -0.5);
    vec2 off = max(abs(p.yz - vec2(1.36, -1.36)) - vec2(1.06, 1.1 + 0.45 * opened), 0.0);
    float shade = 0.3 * onWall * exp(-length(off) / 0.09);
    // In the shade a white wall is a cool blue-grey. Other colours stay themselves, only darker,
    // or the marigold door would turn olive. In the sun every colour is just itself.
    #ifdef HOUSE_ROUNDED
      white *= 0.4;
    #endif
    vec3 cool = mix(mix(vec3(0.76, 0.75, 0.77), vec3(0.55, 0.53, 0.56), smoothstep(0.7, 0.95, n.y)), vec3(0.47, 0.565, 0.7), white);
    float sun = max(max(bands, beam), door);
    vec3 light = mix(cool, vec3(0.97, 0.975, 0.985), clamp(spread, 0.0, 0.75)) * (1.0 - shade);
    #ifndef HOUSE_ROUNDED
    // Leaning slats look up at the sky and catch some of it.
    light *= 1.0 + 0.45 * smoothstep(0.15, 0.45, n.y) * (1.0 - smoothstep(0.6, 0.9, n.y)) * (1.0 - white);
    #endif
    // The soft edge of sunlight is a little warm.
    return mix(light, vec3(1.0), sun * (1.0 - 0.5 * shade)) + vec3(0.09, 0.035, -0.03) * 4.0 * sun * (1.0 - sun) * 0.6;
  }
`;
