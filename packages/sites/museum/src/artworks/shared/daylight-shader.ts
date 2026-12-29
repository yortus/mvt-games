// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/**
 * GLSL for the light of a clear sky, for a picture that has a triple called
 * `uSun`, the direction of the sun. Call `readDaylight()` first. It sets the
 * sun's own colour and the sky's, as light, which can be brighter than 1.
 * `findAir` returns the colour of the air in any direction, and `showLight`
 * turns light into the colour of a pixel.
 */
export const DAYLIGHT_SHADER = `
float day;
vec3 sunlight;
vec3 skylight;

void readDaylight() {
    day = smoothstep(-0.02, 0.38, uSun.y);
    // Blue light scatters out of a sunbeam first. So the longer its way through the air, the redder it is
    float air = 0.36 / (max(uSun.y, 0.0) + 0.055);
    sunlight = 3.4 * exp(-vec3(0.075, 0.22, 0.52) * air) * smoothstep(-0.07, 0.05, uSun.y);
    skylight = mix(vec3(0.030, 0.038, 0.080), vec3(0.17, 0.25, 0.40), day) + 0.035 * sunlight;
}

vec3 findAir(vec3 way) {
    float up = max(way.y, 0.0);
    float toSun = dot(way, uSun);
    vec3 zenith = mix(vec3(0.012, 0.022, 0.065), vec3(0.055, 0.16, 0.46), day);
    vec3 low = mix(vec3(0.065, 0.065, 0.115), vec3(0.40, 0.56, 0.78), day);
    vec3 colour = mix(low, zenith, 1.0 - exp(-4.2 * up));
    colour += sunlight * (1.0 - 0.72 * day) * 0.20 * pow(0.5 + 0.5 * toSun, 5.0) * exp(-5.0 * up);
    return colour + sunlight * 0.075 * pow(max(toSun, 0.0), 14.0);
}

// As an eye does, it opens wider in the dark. Then the brightest parts are pressed in, so that they keep their colour
vec3 showLight(vec3 light) {
    light *= mix(1.12, 0.70, smoothstep(-0.03, 0.34, uSun.y));
    light = light * (2.51 * light + 0.03) / (light * (2.43 * light + 0.59) + 0.14);
    return pow(clamp(light, 0.0, 1.0), vec3(1.0 / 2.2));
}
`;
