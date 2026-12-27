/** The time that moves all water. It stands still for a Player who asked for less motion. */
export const ripples = { uTime: { value: 0 } };

/** GLSL for the slope of small waves at a flat place, in metres. */
export const RIPPLE_FUNCTION = /* glsl */ `
  uniform float uTime;
  vec2 rippleAt(vec2 place, float rough) {
    vec2 slope = vec2(0.0);
    for (int wave = 0; wave < 5; wave++) {
      float turn = float(wave) * 2.4 + 0.4;
      vec2 way = vec2(cos(turn), sin(turn));
      float size = 0.9 + float(wave) * 0.8;
      slope += way * cos(dot(place, way) * size + uTime * (0.7 + float(wave) * 0.22)) * rough;
    }
    // Far away the ripples are finer than a pixel, so they would only sparkle.
    return slope * (1.0 - smoothstep(0.3, 1.2, length(fwidth(place))));
  }`;
