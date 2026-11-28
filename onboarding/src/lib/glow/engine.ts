import glow from "./glow.json";
import * as S from "./shaders";

// Helm glow engine. A hand-written WebGL2 stable-fluids simulation whose dye
// relaxes towards the brand glow (glow.json), plus a calm mode that just
// draws the glow. No libraries.

export type GlowTheme = {
    /** Rotation of the glow field, radians. */
    rot: number;
    /** >1 zooms into a region of the field. */
    zoom: number;
    /** Offset into the field, unit square. */
    ox: number;
    oy: number;
    /** Hue rotation, radians. Keep small to stay on brand. */
    hue: number;
    sat: number;
    gain: number;
};

export const IDENTITY_THEME: GlowTheme = {
    rot: 0, zoom: 1, ox: 0, oy: 0, hue: 0, sat: 1, gain: 1,
};

export type ScrimRect = { x: number; y: number; w: number; h: number };

type FBO = {
    tex: WebGLTexture;
    fbo: WebGLFramebuffer;
    w: number;
    h: number;
    texel: [number, number];
    attach(unit: number): number;
};

type DoubleFBO = {
    read: FBO;
    write: FBO;
    w: number;
    h: number;
    texel: [number, number];
    swap(): void;
};

type Program = {
    prog: WebGLProgram;
    u: Record<string, WebGLUniformLocation | null>;
};

type Splat = { x: number; y: number; dx: number; dy: number; r: number; color?: [number, number, number]; drag: number };

const SIM_RES = 128;
const DYE_RES = 540;
const GLOW_RES = 160;

// Quality steps for slower GPUs: dye resolution scale and pressure solver
// iterations. The engine drops a step if it can't hold 60fps.
const QUALITY = [
    { dye: 1, iterations: 18 },
    { dye: 0.75, iterations: 12 },
    { dye: 0.55, iterations: 8 },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Each blob drifts on its own slow Lissajous path, so the glow breathes even
// when nothing touches it.
const BLOB_COUNT = glow.centers.length;
const drift = glow.centers.map((_, i) => ({
    ax: 0.012 + 0.018 * Math.abs(Math.sin(i * 12.9898)),
    ay: 0.012 + 0.018 * Math.abs(Math.cos(i * 78.233)),
    fx: 0.11 + 0.09 * Math.abs(Math.sin(i * 3.17)),
    fy: 0.09 + 0.1 * Math.abs(Math.cos(i * 5.41)),
    px: i * 1.7,
    py: i * 2.3,
}));
const weights = new Float32Array(glow.weights.flat());
const bias = glow.bias as [number, number, number];

export class GlowEngine {
    readonly canvas: HTMLCanvasElement;
    /** "fluid" when the simulation runs; "calm" draws the static glow. */
    readonly mode: "fluid" | "calm";

    private gl: WebGL2RenderingContext;
    private quad!: WebGLVertexArrayObject;
    private programs: Record<string, Program> = {};
    private velocity!: DoubleFBO;
    private dye!: DoubleFBO;
    private pressure!: DoubleFBO;
    private divergence!: FBO;
    private curl!: FBO;
    private glowTarget!: FBO;
    private halfFloat: GLenum;

    private raf = 0;
    private running = false;
    private last = 0;
    private time = 0;
    private dirty = true;
    private width = 0;
    private height = 0;
    private destroyed = false;
    private centers = new Float32Array(BLOB_COUNT * 2);

    // Theme transition
    private theme: GlowTheme = { ...IDENTITY_THEME };
    private themeFrom: GlowTheme = { ...IDENTITY_THEME };
    private themeTo: GlowTheme = { ...IDENTITY_THEME };
    private themeT = 1;
    private themeDuration = 1.4;

    // Ambient motion; surge() spikes these for a moment.
    private surgeLevel = 0;
    private baseNoise = 7;
    private baseCurl = 18;

    // Cursor
    private pointer = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, strength: 0, active: false };
    private pendingSplats: Splat[] = [];

    // Public, tweenable from the launch sequence.
    exposure = 1;
    dim = 0;
    spark = { x: 0.5, y: 0.5, intensity: 0, size: 6 };
    reveal = { x: 0.5, y: 0.5, radius: 3, rim: 0, flash: 0, inject: 0 };
    relax = 0.7;
    sheen = 0.22;
    grain = 0.035;
    vignette = 0.32;
    /** Multiplies the ambient current; 0 leaves only what's stirred in. */
    ambient = 1;
    scrim = { rect: { x: 0, y: 0, w: 0, h: 0 } as ScrimRect, strength: 0, feather: 140, radius: 48 };
    private scrimDrawn = { x: 0, y: 0, w: 0, h: 0, strength: 0 };

    constructor(canvas: HTMLCanvasElement, opts: { calm?: boolean } = {}) {
        this.canvas = canvas;
        const gl = canvas.getContext("webgl2", {
            alpha: false,
            antialias: false,
            depth: false,
            stencil: false,
            preserveDrawingBuffer: false,
            powerPreference: "high-performance",
        });
        if (!gl) {
            throw new Error("webgl2 unavailable");
        }
        this.gl = gl;

        const canRenderHalf = !!gl.getExtension("EXT_color_buffer_float")
            || !!gl.getExtension("EXT_color_buffer_half_float");
        gl.getExtension("OES_texture_float_linear");
        this.halfFloat = gl.HALF_FLOAT;
        this.mode = opts.calm || !canRenderHalf ? "calm" : "fluid";

        this.init();
    }

    private init() {
        const gl = this.gl;
        this.quad = gl.createVertexArray()!;
        gl.bindVertexArray(this.quad);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const make = (name: string, frag: string) => {
            this.programs[name] = this.compile(frag);
        };
        make("target", S.TARGET);
        make("display", S.DISPLAY);
        if (this.mode === "fluid") {
            make("splat", S.SPLAT);
            make("curl", S.CURL);
            make("vorticity", S.VORTICITY);
            make("divergence", S.DIVERGENCE);
            make("clear", S.CLEAR);
            make("pressure", S.PRESSURE);
            make("gradient", S.GRADIENT);
            make("advect", S.ADVECT);
            make("advectDye", S.ADVECT_DYE);
        }
        this.resize();
    }

    private compile(fragSrc: string): Program {
        const gl = this.gl;
        const sh = (type: GLenum, src: string) => {
            const s = gl.createShader(type)!;
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
            }
            return s;
        };
        const prog = gl.createProgram()!;
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, S.VERT));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fragSrc));
        gl.bindAttribLocation(prog, 0, "aPos");
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(prog) ?? "link error");
        }
        const u: Program["u"] = {};
        const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) {
            const info = gl.getActiveUniform(prog, i)!;
            const name = info.name.replace(/\[0\]$/, "");
            u[name] = gl.getUniformLocation(prog, info.name);
        }
        return { prog, u };
    }

    private fbo(w: number, h: number, internal: GLenum, format: GLenum, type: GLenum): FBO {
        const gl = this.gl;
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
        const fbo = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return {
            tex, fbo, w, h,
            texel: [1 / w, 1 / h],
            attach: (unit: number) => {
                gl.activeTexture(gl.TEXTURE0 + unit);
                gl.bindTexture(gl.TEXTURE_2D, tex);
                return unit;
            },
        };
    }

    private double(w: number, h: number, internal: GLenum, format: GLenum, type: GLenum): DoubleFBO {
        let a = this.fbo(w, h, internal, format, type);
        let b = this.fbo(w, h, internal, format, type);
        return {
            w, h,
            texel: [1 / w, 1 / h],
            get read() { return a; },
            get write() { return b; },
            swap() { const t = a; a = b; b = t; },
        } as DoubleFBO;
    }

    private dispose() {
        const gl = this.gl;
        const kill = (f?: FBO) => {
            if (!f) return;
            gl.deleteTexture(f.tex);
            gl.deleteFramebuffer(f.fbo);
        };
        for (const d of [this.velocity, this.dye, this.pressure]) {
            if (d) { kill(d.read); kill(d.write); }
        }
        kill(this.divergence);
        kill(this.curl);
        kill(this.glowTarget);
    }

    private res(base: number) {
        const aspect = this.width / Math.max(1, this.height);
        return aspect >= 1
            ? { w: Math.round(base * aspect), h: base }
            : { w: base, h: Math.round(base / aspect) };
    }

    resize() {
        const gl = this.gl;
        // The glow is soft, so 1x is plenty even on Retina; grain hides the
        // upscale.
        const w = Math.max(1, Math.floor(this.canvas.clientWidth || innerWidth));
        const h = Math.max(1, Math.floor(this.canvas.clientHeight || innerHeight));
        if (w === this.width && h === this.height && this.glowTarget) {
            return;
        }
        this.width = w;
        this.height = h;
        this.canvas.width = w;
        this.canvas.height = h;

        const keepDye = this.dye;
        this.dispose();

        const g = this.res(GLOW_RES);
        if (this.mode === "fluid") {
            const RGBA16F = gl.RGBA16F, RG16F = gl.RG16F, R16F = gl.R16F;
            const sim = this.res(SIM_RES);
            const dyeBase = Math.min(DYE_RES, Math.max(256, Math.round(Math.min(w, h) * 0.6)));
            const dye = this.res(Math.round(dyeBase * QUALITY[this.quality].dye));
            this.glowTarget = this.fbo(g.w, g.h, RGBA16F, gl.RGBA, this.halfFloat);
            this.velocity = this.double(sim.w, sim.h, RG16F, gl.RG, this.halfFloat);
            this.dye = this.double(dye.w, dye.h, RGBA16F, gl.RGBA, this.halfFloat);
            this.pressure = this.double(sim.w, sim.h, R16F, gl.RED, this.halfFloat);
            this.divergence = this.fbo(sim.w, sim.h, R16F, gl.RED, this.halfFloat);
            this.curl = this.fbo(sim.w, sim.h, R16F, gl.RED, this.halfFloat);
            // A resize mid-session starts the dye on the glow, not on black.
            if (keepDye) {
                this.seedDye = true;
            }
        } else {
            this.glowTarget = this.fbo(g.w, g.h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
        }
        this.dirty = true;
    }

    private seedDye = false;
    private quality = 0;
    private frameTimes: number[] = [];
    private warmup = 90;

    // ---- uniforms -------------------------------------------------------

    private use(name: string) {
        const p = this.programs[name];
        this.gl.useProgram(p.prog);
        return p.u;
    }

    private blit(target: FBO | null) {
        const gl = this.gl;
        if (target) {
            gl.viewport(0, 0, target.w, target.h);
            gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        } else {
            gl.viewport(0, 0, this.width, this.height);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        gl.bindVertexArray(this.quad);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // ---- public API -------------------------------------------------------

    /** Move to a new arrangement of the glow, with a surge of motion. */
    setTheme(t: GlowTheme, duration = 1.4) {
        this.themeFrom = { ...this.theme };
        this.themeTo = { ...t };
        this.themeT = 0;
        this.themeDuration = Math.max(0.001, duration);
        this.dirty = true;
        this.wake();
    }

    /** Briefly churn the water. 1 = a step change. */
    surge(amount = 1) {
        this.surgeLevel = Math.min(2.5, this.surgeLevel + amount);
        this.wake();
    }

    /**
     * Something moving through the water at (x, y), CSS px, with velocity
     * dx/dy in CSS px per second (positive dy points UP the screen): the water around it is dragged towards
     * that velocity. Safe to call every frame; it never overshoots.
     */
    splat(x: number, y: number, dx: number, dy: number, radius = 60, color?: [number, number, number]) {
        if (this.mode !== "fluid") return;
        this.pendingSplats.push({ x, y, dx, dy, r: radius, color, drag: 0.85 });
        this.wake();
    }

    /** A one-off kick (explosions, splashes): adds velocity and optional dye. */
    burst(x: number, y: number, dx: number, dy: number, radius = 60, color?: [number, number, number]) {
        if (this.mode !== "fluid") return;
        this.pendingSplats.push({ x, y, dx, dy, r: radius, color, drag: 0 });
        this.wake();
    }

    pointerMove(x: number, y: number) {
        const p = this.pointer;
        const nx = x / this.width, ny = 1 - y / this.height;
        if (p.active && this.mode === "fluid") {
            const dx = (nx - p.x) * this.width, dy = (ny - p.y) * this.height;
            const speed = Math.hypot(dx, dy);
            if (speed > 0.5) {
                // A soft wake behind the cursor.
                this.pendingSplats.push({
                    x, y,
                    dx: dx * 9, dy: -dy * 9,
                    r: 46,
                    drag: 0,
                });
            }
        }
        p.x = nx;
        p.y = ny;
        p.active = true;
        p.strength = 0.22;
    }

    pointerLeave() {
        this.pointer.active = false;
        this.pointer.strength = 0;
    }

    setScrim(rect: ScrimRect, strength: number) {
        this.scrim.rect = rect;
        this.scrim.strength = strength;
        this.dirty = true;
        this.wake();
    }

    /** Start the dye on the finished glow instead of fading up from black. */
    seed() {
        this.seedDye = true;
        this.wake();
    }

    /** Call when anything that affects the calm render changes. */
    invalidate() {
        this.dirty = true;
        this.wake();
    }

    start() {
        if (this.running || this.destroyed) return;
        this.running = true;
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.frame);
    }

    stop() {
        this.running = false;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
    }

    destroy() {
        this.stop();
        this.dispose();
        this.destroyed = true;
    }

    private wake() {
        if (this.running && !this.raf) {
            this.last = performance.now();
            this.raf = requestAnimationFrame(this.frame);
        }
    }

    // ---- frame ------------------------------------------------------------

    private frame = (now: number) => {
        this.raf = 0;
        if (!this.running) return;
        const elapsed = now - this.last;
        const dt = Math.min(elapsed / 1000, 1 / 30);
        this.last = now;
        if (this.mode === "fluid") this.watchFrameRate(elapsed);

        const keepGoing = this.mode === "fluid"
            ? (this.stepFluid(dt), true)
            : this.stepCalm(dt);

        if (keepGoing) {
            this.raf = requestAnimationFrame(this.frame);
        }
    };

    // If the 90th-percentile frame over ~2s misses the 60fps budget, step the
    // quality down (at most twice) and keep the dye on screen.
    private watchFrameRate(ms: number) {
        if (this.warmup > 0) {
            this.warmup--;
            return;
        }
        if (ms > 250 || this.quality >= QUALITY.length - 1) return;
        this.frameTimes.push(ms);
        if (this.frameTimes.length < 120) return;
        const sorted = [...this.frameTimes].sort((a, b) => a - b);
        this.frameTimes = [];
        if (sorted[Math.floor(sorted.length * 0.9)] > 19) {
            this.quality++;
            this.width = 0;
            this.resize();
            this.seedDye = true;
            console.info(`helm glow: quality step ${this.quality}`);
        }
    }

    /** Dev/QA: current quality step. */
    get qualityLevel() {
        return this.quality;
    }

    private advanceTheme(dt: number) {
        if (this.themeT >= 1) return false;
        this.themeT = Math.min(1, this.themeT + dt / this.themeDuration);
        const k = easeInOut(this.themeT);
        const a = this.themeFrom, b = this.themeTo, t = this.theme;
        t.rot = lerp(a.rot, b.rot, k);
        t.zoom = lerp(a.zoom, b.zoom, k);
        t.ox = lerp(a.ox, b.ox, k);
        t.oy = lerp(a.oy, b.oy, k);
        t.hue = lerp(a.hue, b.hue, k);
        t.sat = lerp(a.sat, b.sat, k);
        t.gain = lerp(a.gain, b.gain, k);
        return true;
    }

    private advanceScrim(dt: number) {
        const s = this.scrimDrawn, t = this.scrim;
        const k = 1 - Math.exp(-dt * 7);
        const before = s.x + s.y + s.w + s.h + s.strength;
        if (s.w === 0 && s.h === 0) {
            Object.assign(s, t.rect);
        }
        s.x = lerp(s.x, t.rect.x, k);
        s.y = lerp(s.y, t.rect.y, k);
        s.w = lerp(s.w, t.rect.w, k);
        s.h = lerp(s.h, t.rect.h, k);
        s.strength = lerp(s.strength, t.strength, k);
        return Math.abs(before - (s.x + s.y + s.w + s.h + s.strength)) > 0.01;
    }

    private drawTarget(animate: boolean, dt = 0.016) {
        const gl = this.gl;
        const t = this.time;
        for (let i = 0; i < BLOB_COUNT; i++) {
            const d = drift[i], c = glow.centers[i];
            this.centers[i * 2] = c[0] + (animate ? d.ax * Math.sin(t * d.fx + d.px) : 0);
            this.centers[i * 2 + 1] = c[1] + (animate ? d.ay * Math.cos(t * d.fy + d.py) : 0);
        }
        const th = this.theme;
        const cs = Math.cos(th.rot) / th.zoom, sn = Math.sin(th.rot) / th.zoom;
        const p = this.pointer;
        const pk = animate ? 1 - Math.exp(-dt * 4) : 1;
        p.sx = lerp(p.sx, p.x, pk);
        p.sy = lerp(p.sy, p.y, pk);

        const u = this.use("target");
        gl.uniform2fv(u.uCenters, this.centers);
        gl.uniform3fv(u.uWeights, weights);
        gl.uniform3f(u.uBias, bias[0], bias[1], bias[2]);
        gl.uniform1f(u.uSigma, glow.sigma);
        // Column-major mat2.
        gl.uniformMatrix2fv(u.uXform, false, [cs, sn, -sn, cs]);
        gl.uniform2f(u.uOffset, th.ox, th.oy);
        gl.uniform1f(u.uHue, th.hue);
        gl.uniform1f(u.uSat, th.sat);
        gl.uniform1f(u.uGain, th.gain);
        gl.uniform4f(u.uCursor, p.sx, p.sy, animate ? p.strength : 0, 0.22);
        gl.uniform1f(u.uAspect, this.width / this.height);
        gl.uniform2f(u.uTexel, this.glowTarget.texel[0], this.glowTarget.texel[1]);
        this.blit(this.glowTarget);
    }

    private applySplat(s: Splat) {
        const gl = this.gl;
        const u = this.use("splat");
        const aspect = this.width / this.height;
        const px = s.x / this.width, py = 1 - s.y / this.height;
        // Radius in CSS px -> squared uv units (aspect corrected on x).
        const r = s.r / this.height;
        gl.uniform1f(u.uAspect, aspect);
        gl.uniform2f(u.uPoint, px, py);
        gl.uniform1f(u.uRadius, r * r);
        gl.uniform2f(u.uTexel, this.velocity.texel[0], this.velocity.texel[1]);
        gl.uniform1i(u.uTarget, this.velocity.read.attach(0));
        // Velocity is in sim texels per second.
        const sx = this.velocity.w / this.width, sy = this.velocity.h / this.height;
        gl.uniform3f(u.uColor, s.dx * sx, s.dy * sy, 0);
        gl.uniform1f(u.uDrag, s.drag);
        this.blit(this.velocity.write);
        this.velocity.swap();

        if (s.color) {
            gl.uniform1f(u.uDrag, 0);
            gl.uniform1i(u.uTarget, this.dye.read.attach(0));
            gl.uniform3f(u.uColor, s.color[0], s.color[1], s.color[2]);
            gl.uniform2f(u.uTexel, this.dye.texel[0], this.dye.texel[1]);
            this.blit(this.dye.write);
            this.dye.swap();
        }
    }

    private stepFluid(dt: number) {
        const gl = this.gl;
        this.time += dt;
        this.advanceTheme(dt);
        this.advanceScrim(dt);
        this.surgeLevel *= Math.exp(-dt * 1.6);
        this.pointer.strength *= Math.exp(-dt * 0.6);

        this.drawTarget(true, dt);

        if (this.seedDye) {
            this.seedDye = false;
            const u = this.use("clear");
            gl.uniform1f(u.uValue, 1);
            gl.uniform1i(u.uTexture, this.glowTarget.attach(0));
            this.blit(this.dye.write);
            this.dye.swap();
        }

        const splats = this.pendingSplats.splice(0, 48);
        for (const s of splats) this.applySplat(s);

        const simTexel = this.velocity.texel;
        const surge = this.surgeLevel;

        let u = this.use("curl");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uVelocity, this.velocity.read.attach(0));
        this.blit(this.curl);

        u = this.use("vorticity");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uVelocity, this.velocity.read.attach(0));
        gl.uniform1i(u.uCurl, this.curl.attach(1));
        gl.uniform1f(u.uCurlStrength, this.baseCurl * (1 + surge * 1.4));
        gl.uniform1f(u.uDt, dt);
        gl.uniform1f(u.uTime, this.time * 0.09);
        gl.uniform1f(u.uNoiseAmp, this.baseNoise * (this.ambient + surge * 9));
        gl.uniform1f(u.uNoiseScale, 1.6);
        gl.uniform1f(u.uAspect, this.width / this.height);
        this.blit(this.velocity.write);
        this.velocity.swap();

        u = this.use("divergence");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uVelocity, this.velocity.read.attach(0));
        this.blit(this.divergence);

        u = this.use("clear");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uTexture, this.pressure.read.attach(0));
        gl.uniform1f(u.uValue, 0.8);
        this.blit(this.pressure.write);
        this.pressure.swap();

        u = this.use("pressure");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uDivergence, this.divergence.attach(0));
        for (let i = 0; i < QUALITY[this.quality].iterations; i++) {
            gl.uniform1i(u.uPressure, this.pressure.read.attach(1));
            this.blit(this.pressure.write);
            this.pressure.swap();
        }

        u = this.use("gradient");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uPressure, this.pressure.read.attach(0));
        gl.uniform1i(u.uVelocity, this.velocity.read.attach(1));
        this.blit(this.velocity.write);
        this.velocity.swap();

        u = this.use("advect");
        gl.uniform2f(u.uTexel, simTexel[0], simTexel[1]);
        gl.uniform2f(u.uSimTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uVelocity, this.velocity.read.attach(0));
        gl.uniform1i(u.uSource, this.velocity.read.attach(0));
        gl.uniform1f(u.uDt, dt);
        gl.uniform1f(u.uDissipation, 0.9);
        this.blit(this.velocity.write);
        this.velocity.swap();

        u = this.use("advectDye");
        gl.uniform2f(u.uTexel, this.dye.texel[0], this.dye.texel[1]);
        gl.uniform2f(u.uSimTexel, simTexel[0], simTexel[1]);
        gl.uniform1i(u.uVelocity, this.velocity.read.attach(0));
        gl.uniform1i(u.uSource, this.dye.read.attach(1));
        gl.uniform1i(u.uGlow, this.glowTarget.attach(2));
        gl.uniform1f(u.uDt, dt);
        // Relax faster while the theme moves, so recolours land.
        gl.uniform1f(u.uRelax, this.relax * (this.themeT < 1 ? 1.6 : 1));
        gl.uniform1f(u.uAspect, this.width / this.height);
        gl.uniform3f(u.uReveal, this.reveal.x, 1 - this.reveal.y, this.reveal.radius);
        gl.uniform1f(u.uRim, this.reveal.inject);
        this.blit(this.dye.write);
        this.dye.swap();

        this.drawDisplay(this.dye.read);
    }

    private stepCalm(dt: number) {
        const themeMoving = this.advanceTheme(dt);
        const scrimMoving = this.advanceScrim(dt);
        const sparkLive = this.spark.intensity > 0 || this.reveal.rim > 0 || this.reveal.flash > 0;
        if (!this.dirty && !themeMoving && !scrimMoving && !sparkLive) {
            // Nothing changes: stop drawing until something wakes us.
            return false;
        }
        this.dirty = false;
        this.drawTarget(false);
        this.drawDisplay(this.glowTarget);
        return themeMoving || scrimMoving || sparkLive;
    }

    private drawDisplay(src: FBO) {
        const gl = this.gl;
        const u = this.use("display");
        const W = this.width, H = this.height;
        const s = this.scrimDrawn;
        gl.uniform2f(u.uTexel, 1 / W, 1 / H);
        gl.uniform1i(u.uDye, src.attach(0));
        gl.uniform2f(u.uRes, W, H);
        gl.uniform2f(u.uDyeTexel, src.texel[0], src.texel[1]);
        gl.uniform1f(u.uExposure, this.exposure);
        // DOM rect (y down) -> GL px (y up).
        gl.uniform4f(u.uScrim, s.x, H - (s.y + s.h), s.x + s.w, H - s.y);
        gl.uniform3f(u.uScrimShape, clamp01(s.strength), this.scrim.feather, this.scrim.radius);
        gl.uniform1f(u.uDim, clamp01(this.dim));
        gl.uniform4f(u.uSpark, this.spark.x, 1 - this.spark.y, this.spark.intensity, this.spark.size);
        gl.uniform3f(u.uRevealRim, this.reveal.radius, this.reveal.rim, this.reveal.flash);
        gl.uniform2f(u.uRevealCenter, this.reveal.x, 1 - this.reveal.y);
        gl.uniform1f(u.uSheen, this.mode === "fluid" ? this.sheen : 0);
        gl.uniform1f(u.uTime, this.time);
        gl.uniform1f(u.uGrain, this.mode === "fluid" ? this.grain : this.grain * 0.5);
        gl.uniform1f(u.uVignette, this.vignette);
        this.blit(null);
    }
}

/**
 * Renders the exact brand glow on the CPU into a small canvas. Used for the
 * look-step previews so they don't need a second WebGL context.
 */
export const renderGlowImage = (w: number, h: number): HTMLCanvasElement => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(w, h);
    const inv = -1 / (2 * glow.sigma * glow.sigma);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const qx = (x + 0.5) / w, qy = (y + 0.5) / h;
            let r = bias[0], g = bias[1], b = bias[2];
            for (let i = 0; i < BLOB_COUNT; i++) {
                const cx = glow.centers[i][0] - qx, cy = glow.centers[i][1] - qy;
                const e = Math.exp((cx * cx + cy * cy) * inv);
                r += glow.weights[i][0] * e;
                g += glow.weights[i][1] * e;
                b += glow.weights[i][2] * e;
            }
            const o = (y * w + x) * 4;
            img.data[o] = clamp01(r) * 255;
            img.data[o + 1] = clamp01(g) * 255;
            img.data[o + 2] = clamp01(b) * 255;
            img.data[o + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return c;
};
