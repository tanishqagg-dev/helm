// The h-sail glyph, from helm/resources/helm/AppIcon.icon/Assets/logo.svg
// (viewBox 256). Split into three paper panels so the launch can fold it
// together: the mast (stem), the hull (arch) and the sail.

export const GLYPH_VIEWBOX = "0 0 256 256";

/** The complete glyph, exactly as logo.svg draws it. */
export const GLYPH_PATH =
    "M30.38 5.12L76.8 5.12L76.8 159.57C106.92 141.02 144.72 140.21 175.6 157.46" +
    "C206.48 174.71 225.62 207.31 225.62 242.69L225.62 250.88L179.2 250.88" +
    "L179.2 242.69C179.2 214.41 156.28 191.49 128 191.49C99.72 191.49 76.8 214.41" +
    " 76.8 242.69L76.8 250.88L30.38 250.88Z" +
    "M89.77 6.49C150.3 35.91 201.19 96.92 207.19 165.49C176.72 134.24 130.73 123.83" +
    " 89.77 138.91L89.77 6.49Z";

export const STEM_PATH = "M30.38 5.12L76.8 5.12L76.8 250.88L30.38 250.88Z";

// The hull overlaps the mast by 3 units so the seam never shows a hairline.
export const ARCH_PATH =
    "M73.8 161.4L76.8 159.57C106.92 141.02 144.72 140.21 175.6 157.46" +
    "C206.48 174.71 225.62 207.31 225.62 242.69L225.62 250.88L179.2 250.88" +
    "L179.2 242.69C179.2 214.41 156.28 191.49 128 191.49C99.72 191.49 76.8 214.41" +
    " 76.8 242.69L76.8 250.88L73.8 250.88Z";

/** Hinge lines, as fractions of the 256 box. */
export const HINGE = {
    stemBase: { x: 53.6 / 256, y: 250.88 / 256 },
    arch: { x: 76.8 / 256 },
    sail: { x: 89.77 / 256 },
};

type V = [number, number];
type SailShape = { p1: V; p2: V; tip: V; c1: V; c2: V; foot: V };

const EXACT: SailShape = {
    p1: [150.3, 35.91], p2: [201.19, 96.92], tip: [207.19, 165.49],
    c1: [176.72, 134.24], c2: [130.73, 123.83], foot: [89.77, 138.91],
};
// Slack canvas: flatter and a little smaller, before the wind arrives.
const LUFF: SailShape = {
    p1: [128, 44], p2: [170, 104], tip: [192, 158],
    c1: [166, 142], c2: [128, 134], foot: [89.77, 141],
};
// Full of wind: the leech bellies out, the foot lifts.
const FULL: SailShape = {
    p1: [166, 24], p2: [222, 90], tip: [216, 170],
    c1: [184, 128], c2: [134, 112], foot: [89.77, 136.5],
};

const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f = (v: V) => `${v[0].toFixed(2)} ${v[1].toFixed(2)}`;

/**
 * Sail path for a fill amount: -1 slack, 0 the exact logo, 1 bellied out.
 */
export const sailPath = (fill: number) => {
    const s: SailShape = fill >= 0
        ? {
            p1: mix(EXACT.p1, FULL.p1, fill), p2: mix(EXACT.p2, FULL.p2, fill),
            tip: mix(EXACT.tip, FULL.tip, fill), c1: mix(EXACT.c1, FULL.c1, fill),
            c2: mix(EXACT.c2, FULL.c2, fill), foot: mix(EXACT.foot, FULL.foot, fill),
        }
        : {
            p1: mix(EXACT.p1, LUFF.p1, -fill), p2: mix(EXACT.p2, LUFF.p2, -fill),
            tip: mix(EXACT.tip, LUFF.tip, -fill), c1: mix(EXACT.c1, LUFF.c1, -fill),
            c2: mix(EXACT.c2, LUFF.c2, -fill), foot: mix(EXACT.foot, LUFF.foot, -fill),
        };
    return `M89.77 6.49C${f(s.p1)} ${f(s.p2)} ${f(s.tip)}C${f(s.c1)} ${f(s.c2)} ${f(s.foot)}L89.77 6.49Z`;
};

export const SAIL_PATH = sailPath(0);

export const PAPER = "#F7F5F0";
const PAPER_RGB = [247, 245, 240];
const BACK_RGB = [214, 208, 197];

/**
 * Paper colour for a panel turned by `deg` around its hinge: full Paper
 * face-on, darker as it turns edge-on, and the back of the sheet past 90°.
 */
export const foldShade = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    const c = Math.cos(rad);
    const base = c >= 0 ? PAPER_RGB : BACK_RGB;
    const light = 0.62 + 0.38 * Math.abs(c);
    return `rgb(${base.map(v => Math.round(v * light)).join(",")})`;
};
