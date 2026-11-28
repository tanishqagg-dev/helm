// GLSL for the Helm glow. WebGL2 / GLSL ES 3.00.
//
// The look is "ink in water": a small stable-fluids simulation stirs a dye
// texture, and the dye keeps relaxing back towards the brand glow, which is
// evaluated from glow.json (36 Gaussian blobs). At rest you see the approved
// icon glow exactly; whenever something moves the water, it swirls, then the
// glow re-forms.

export const VERT = /* glsl */ `#version 300 es
precision highp float;
in vec2 aPos;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
    vUv = aPos * 0.5 + 0.5;
    vL = vUv - vec2(uTexel.x, 0.0);
    vR = vUv + vec2(uTexel.x, 0.0);
    vT = vUv + vec2(0.0, uTexel.y);
    vB = vUv - vec2(0.0, uTexel.y);
    gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 o;
`;

// Brand glow: bias + sum(weight * exp(-d^2 / 2 sigma^2)), in image space
// (y down). The field explodes outside the unit square, so q is clamped.
export const TARGET = HEAD + /* glsl */ `
uniform vec2 uCenters[36];
uniform vec3 uWeights[36];
uniform vec3 uBias;
uniform float uSigma;
uniform mat2 uXform;
uniform vec2 uOffset;
uniform float uHue;
uniform float uSat;
uniform float uGain;
uniform vec4 uCursor;   // xy uv (y up), z strength, w radius
uniform float uAspect;

vec3 hueRotate(vec3 c, float a) {
    // Rotate in YIQ so luminance stays put.
    const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
    const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
    vec3 yiq = toYIQ * c;
    float s = sin(a), k = cos(a);
    yiq.yz = mat2(k, s, -s, k) * yiq.yz;
    return toRGB * yiq;
}

void main() {
    vec2 q = vec2(vUv.x, 1.0 - vUv.y);
    q = uXform * (q - 0.5) + 0.5 + uOffset;
    q = clamp(q, 0.0, 1.0);

    vec3 c = uBias;
    float inv = -1.0 / (2.0 * uSigma * uSigma);
    for (int i = 0; i < 36; i++) {
        vec2 d = q - uCenters[i];
        c += uWeights[i] * exp(dot(d, d) * inv);
    }
    c = clamp(c, 0.0, 1.15);

    if (uHue != 0.0) c = max(hueRotate(c, uHue), 0.0);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, uSat) * uGain;

    // The glow leans towards the cursor: a soft lift that follows it.
    vec2 dc = vUv - uCursor.xy;
    dc.x *= uAspect;
    float lamp = exp(-dot(dc, dc) / (uCursor.w * uCursor.w));
    c *= 1.0 + uCursor.z * lamp;
    c += uCursor.z * lamp * vec3(0.10, 0.06, 0.22);

    o = vec4(c, 1.0);
}`;

export const SPLAT = HEAD + /* glsl */ `
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec3 uColor;
uniform vec2 uPoint;
uniform float uRadius;
uniform float uDrag;   // 0: add (bursts); >0: drag towards uColor (moving objects)
void main() {
    vec2 p = vUv - uPoint;
    p.x *= uAspect;
    float f = exp(-dot(p, p) / uRadius);
    vec3 base = texture(uTarget, vUv).xyz;
    o = vec4(uDrag > 0.0 ? mix(base, uColor, f * uDrag) : base + f * uColor, 1.0);
}`;

export const CURL = HEAD + /* glsl */ `
uniform sampler2D uVelocity;
void main() {
    float L = texture(uVelocity, vL).y;
    float R = texture(uVelocity, vR).y;
    float T = texture(uVelocity, vT).x;
    float B = texture(uVelocity, vB).x;
    o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`;

// Vorticity confinement plus an ambient curl-noise current, so the water
// never fully stops.
export const VORTICITY = HEAD + /* glsl */ `
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;
uniform float uTime;
uniform float uNoiseAmp;
uniform float uNoiseScale;
uniform float uAspect;

vec3 hash3(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
             dot(p, vec3(269.5, 183.3, 246.1)),
             dot(p, vec3(113.5, 271.9, 124.6)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float gnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(dot(hash3(i + vec3(0,0,0)), f - vec3(0,0,0)),
                       dot(hash3(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
                   mix(dot(hash3(i + vec3(0,1,0)), f - vec3(0,1,0)),
                       dot(hash3(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x), u.y),
               mix(mix(dot(hash3(i + vec3(0,0,1)), f - vec3(0,0,1)),
                       dot(hash3(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
                   mix(dot(hash3(i + vec3(0,1,1)), f - vec3(0,1,1)),
                       dot(hash3(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x), u.y), u.z);
}

float potential(vec2 p, float t) {
    return gnoise(vec3(p, t)) + 0.5 * gnoise(vec3(p * 2.03 + 7.1, t * 1.3));
}

void main() {
    float L = texture(uCurl, vL).x;
    float R = texture(uCurl, vR).x;
    float T = texture(uCurl, vT).x;
    float B = texture(uCurl, vB).x;
    float C = texture(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= uCurlStrength * C;
    force.y *= -1.0;

    vec2 p = vec2(vUv.x * uAspect, vUv.y) * uNoiseScale;
    float e = 0.02;
    float n1 = potential(p + vec2(0.0, e), uTime);
    float n2 = potential(p - vec2(0.0, e), uTime);
    float n3 = potential(p + vec2(e, 0.0), uTime);
    float n4 = potential(p - vec2(e, 0.0), uTime);
    vec2 curlNoise = vec2(n1 - n2, -(n3 - n4)) / (2.0 * e);

    vec2 vel = texture(uVelocity, vUv).xy;
    vel += (force + curlNoise * uNoiseAmp) * uDt;
    o = vec4(clamp(vel, -1000.0, 1000.0), 0.0, 1.0);
}`;

export const DIVERGENCE = HEAD + /* glsl */ `
uniform sampler2D uVelocity;
void main() {
    float L = texture(uVelocity, vL).x;
    float R = texture(uVelocity, vR).x;
    float T = texture(uVelocity, vT).y;
    float B = texture(uVelocity, vB).y;
    vec2 C = texture(uVelocity, vUv).xy;
    if (vL.x < 0.0) L = -C.x;
    if (vR.x > 1.0) R = -C.x;
    if (vT.y > 1.0) T = -C.y;
    if (vB.y < 0.0) B = -C.y;
    o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

export const CLEAR = HEAD + /* glsl */ `
uniform sampler2D uTexture;
uniform float uValue;
void main() {
    o = uValue * texture(uTexture, vUv);
}`;

export const PRESSURE = HEAD + /* glsl */ `
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
    float L = texture(uPressure, vL).x;
    float R = texture(uPressure, vR).x;
    float T = texture(uPressure, vT).x;
    float B = texture(uPressure, vB).x;
    float div = texture(uDivergence, vUv).x;
    o = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0);
}`;

export const GRADIENT = HEAD + /* glsl */ `
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
    float L = texture(uPressure, vL).x;
    float R = texture(uPressure, vR).x;
    float T = texture(uPressure, vT).x;
    float B = texture(uPressure, vB).x;
    vec2 vel = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
    o = vec4(vel, 0.0, 1.0);
}`;

export const ADVECT = HEAD + /* glsl */ `
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uSimTexel;
uniform float uDt;
uniform float uDissipation;
void main() {
    vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uSimTexel;
    o = texture(uSource, coord) / (1.0 + uDissipation * uDt);
}`;

// Dye advection, relaxation towards the brand glow, and the launch reveal:
// a ragged circular front that floods the screen with glow.
export const ADVECT_DYE = HEAD + /* glsl */ `
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform sampler2D uGlow;
uniform vec2 uSimTexel;
uniform float uDt;
uniform float uRelax;
uniform float uAspect;
uniform vec3 uReveal;   // xy centre (uv), z radius (aspect-corrected uv)
uniform float uRim;     // dye injected at the reveal front

void main() {
    vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uSimTexel;
    vec3 tgt = texture(uGlow, vUv).rgb;
    // Water flowing in from off-screen carries the glow, not a smear of
    // whatever sits on the edge.
    vec2 outside = max(-coord, coord - 1.0);
    float inflow = smoothstep(0.0, 0.02, max(outside.x, outside.y));
    vec3 dye = mix(texture(uSource, clamp(coord, 0.0, 1.0)).rgb, tgt, inflow);

    vec2 d = vUv - uReveal.xy;
    d.x *= uAspect;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float ragged = 0.035 * sin(ang * 7.0 + r * 9.0) + 0.02 * sin(ang * 13.0 - 2.1);
    float front = uReveal.z * (1.0 + ragged);
    float inside = 1.0 - smoothstep(front - 0.12, front, r);
    tgt *= inside;

    float ring = exp(-pow((r - front) / 0.06, 2.0));
    dye += uRim * ring * uDt * mix(vec3(1.0, 0.45, 0.2), vec3(0.6, 0.35, 1.0), 0.5 + 0.5 * sin(ang * 3.0));

    dye = mix(dye, tgt, 1.0 - exp(-uRelax * uDt));
    o = vec4(max(dye, 0.0), 1.0);
}`;

export const DISPLAY = HEAD + /* glsl */ `
uniform sampler2D uDye;
uniform vec2 uRes;
uniform vec2 uDyeTexel;
uniform float uExposure;
uniform vec4 uScrim;        // px rect (x0, y0, x1, y1), y up
uniform vec3 uScrimShape;   // strength, feather px, corner radius px
uniform float uDim;
uniform vec4 uSpark;        // xy uv, z intensity, w size px
uniform vec3 uRevealRim;    // reveal radius (aspect uv), rim intensity, flash
uniform vec2 uRevealCenter;
uniform float uSheen;
uniform float uTime;
uniform float uGrain;
uniform float uVignette;

float hash(vec2 p) {
    p = fract(p * vec2(443.897, 441.423));
    p += dot(p, p.yx + 19.19);
    return fract((p.x + p.y) * p.x);
}

void main() {
    vec3 c = texture(uDye, vUv).rgb;

    // Liquid sheen: highlights where the dye has been stirred into folds.
    if (uSheen > 0.0) {
        float lx = dot(texture(uDye, vUv + vec2(uDyeTexel.x, 0.0)).rgb - texture(uDye, vUv - vec2(uDyeTexel.x, 0.0)).rgb, vec3(0.333));
        float ly = dot(texture(uDye, vUv + vec2(0.0, uDyeTexel.y)).rgb - texture(uDye, vUv - vec2(0.0, uDyeTexel.y)).rgb, vec3(0.333));
        vec3 n = normalize(vec3(-lx * 9.0, -ly * 9.0, 1.0));
        vec3 h = normalize(vec3(-0.35, 0.55, 1.0));
        float spec = pow(max(dot(n, h), 0.0), 40.0);
        float flat_ = pow(max(h.z / length(h), 0.0), 40.0);
        c += uSheen * max(spec - flat_, 0.0) * (0.4 + c);
    }

    c *= uExposure;

    vec2 px = vUv * uRes;
    float aspect = uRes.x / uRes.y;

    // Reveal rim: a hot shockwave on the launch explosion.
    if (uRevealRim.y > 0.0) {
        vec2 d = vUv - uRevealCenter;
        d.x *= aspect;
        float r = length(d);
        float ang = atan(d.y, d.x);
        float ragged = 0.035 * sin(ang * 7.0 + r * 9.0) + 0.02 * sin(ang * 13.0 - 2.1);
        float front = uRevealRim.x * (1.0 + ragged);
        // Behind the front: a hot band that breaks up into flame tongues.
        float behind = (front - r) / max(0.04, uRevealRim.x * 0.22);
        float tongues = 0.55 + 0.45 * sin(ang * 23.0 + r * 40.0) * sin(ang * 9.0 - r * 17.0);
        float band = smoothstep(0.0, 0.08, behind) * exp(-behind * 2.2) * tongues;
        float edge = exp(-pow((r - front) / 0.012, 2.0)) * (0.6 + 0.4 * tongues);
        c += uRevealRim.y * (band * mix(vec3(1.0, 0.35, 0.18), vec3(0.55, 0.3, 1.0), 0.5 + 0.5 * sin(ang * 2.0 + 1.0))
                           + edge * vec3(1.0, 0.86, 0.74) * 0.7);
    }
    c += uRevealRim.z * vec3(1.0, 0.93, 0.88);

    // Scrim: the glow parts around whatever the reader is looking at.
    vec2 ctr = 0.5 * (uScrim.xy + uScrim.zw);
    vec2 hs = 0.5 * (uScrim.zw - uScrim.xy);
    vec2 q = abs(px - ctr) - hs + uScrimShape.z;
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uScrimShape.z;
    float m = 1.0 - smoothstep(-uScrimShape.y * 0.35, uScrimShape.y, sd);
    c *= 1.0 - uScrimShape.x * m;
    c *= 1.0 - uDim;

    // Spark: white-hot core, ember bloom and an anamorphic blue streak.
    if (uSpark.z > 0.0) {
        vec2 d = px - uSpark.xy * uRes;
        float s = uSpark.w;
        float core = exp(-dot(d, d) / (s * s));
        float bloom = exp(-length(d) / (s * 5.0));
        float streak = exp(-abs(d.y) / (s * 0.22)) * exp(-abs(d.x) / (s * 26.0));
        float rays = exp(-abs(d.x) / (s * 0.18)) * exp(-abs(d.y) / (s * 7.0));
        c += uSpark.z * (core * vec3(1.0, 0.98, 0.95)
                       + bloom * vec3(1.0, 0.24, 0.25) * 0.55
                       + streak * vec3(0.20, 0.36, 1.0) * 0.85
                       + rays * vec3(0.75, 0.55, 1.0) * 0.35);
    }

    // Vignette.
    vec2 v = vUv - 0.5;
    v.x *= aspect * 0.8;
    c *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(v));

    // Grain doubles as dithering, so the gradients never band.
    float g = hash(px + fract(uTime * 7.31) * 113.0) - 0.5;
    c += g * uGrain;
    c += (hash(px.yx + 3.7) - 0.5) / 255.0;

    o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

// The calm version: no simulation, just the glow texture through the same
// display pass. Used for prefers-reduced-motion and for GPUs that can't
// render to half-float textures.
export const COPY = HEAD + /* glsl */ `
uniform sampler2D uTexture;
void main() {
    o = texture(uTexture, vUv);
}`;
