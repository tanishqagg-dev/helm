// A tiny timeline: tracks that map local progress to updates, plus one-off
// calls, driven by requestAnimationFrame. Enough for the launch sequence and
// step choreography without pulling in an animation library.

export type Ease = (t: number) => number;

const c1 = 1.70158;
export const ease = {
    linear: (t: number) => t,
    inCubic: (t: number) => t * t * t,
    outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
    inExpo: (t: number) => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
    outExpo: (t: number) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    inOutExpo: (t: number) => t === 0 ? 0 : t === 1 ? 1 : t < 0.5
        ? Math.pow(2, 20 * t - 10) / 2
        : (2 - Math.pow(2, -20 * t + 10)) / 2,
    inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: (s = c1) => (t: number) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
    inBack: (s = c1) => (t: number) => (s + 1) * t * t * t - s * t * t,
    /** Damped spring from 0 to 1. Overshoots, then settles. */
    spring: (stiffness = 9, damping = 0.35) => (t: number) =>
        t >= 1 ? 1 : 1 - Math.exp(-damping * stiffness * t) * Math.cos(stiffness * t),
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** Progress of `t` through [a, b], clamped. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

type Track = {
    at: number;
    dur: number;
    ease: Ease;
    update: (k: number) => void;
    done: boolean;
    started: boolean;
};

type Call = { at: number; fn: () => void; fired: boolean };

export class Timeline {
    private tracks: Track[] = [];
    private calls: Call[] = [];
    private raf = 0;
    private t = 0;
    private last = 0;
    private resolve?: () => void;
    duration = 0;
    timeScale = 1;
    paused = false;

    /** Run update(k) with eased k in [0, 1] from `at` for `dur` seconds. */
    to(at: number, dur: number, update: (k: number) => void, easing: Ease = ease.outCubic) {
        this.tracks.push({ at, dur: Math.max(dur, 1e-4), ease: easing, update, done: false, started: false });
        this.duration = Math.max(this.duration, at + dur);
        return this;
    }

    /** Fire fn once when the playhead passes `at`. */
    call(at: number, fn: () => void) {
        this.calls.push({ at, fn, fired: false });
        this.duration = Math.max(this.duration, at);
        return this;
    }

    play(): Promise<void> {
        return new Promise(resolve => {
            this.resolve = resolve;
            this.last = performance.now();
            this.raf = requestAnimationFrame(this.tick);
        });
    }

    /** Jump to time t (seconds), applying every track and call up to it. */
    seek(t: number) {
        this.t = t;
        this.apply();
    }

    /** Jump to the end: every update lands on its final value. */
    finish() {
        this.seek(this.duration + 1);
        this.stop();
        this.resolve?.();
        this.resolve = undefined;
    }

    stop() {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
    }

    get time() {
        return this.t;
    }

    private apply() {
        const t = this.t;
        for (const c of this.calls) {
            if (!c.fired && t >= c.at) {
                c.fired = true;
                c.fn();
            }
        }
        for (const tr of this.tracks) {
            if (t < tr.at) {
                continue;
            }
            const raw = Math.min(1, (t - tr.at) / tr.dur);
            if (tr.done && raw >= 1) {
                continue;
            }
            tr.started = true;
            tr.update(tr.ease(raw));
            tr.done = raw >= 1;
        }
    }

    private tick = (now: number) => {
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        if (!this.paused) {
            this.t += dt * this.timeScale;
            this.apply();
        }
        if (this.t > this.duration) {
            this.raf = 0;
            this.resolve?.();
            this.resolve = undefined;
            return;
        }
        this.raf = requestAnimationFrame(this.tick);
    };
}

/** One-off tween; resolves when done. */
export const tween = (
    dur: number,
    update: (k: number) => void,
    easing: Ease = ease.outCubic,
) => {
    const tl = new Timeline().to(0, dur, update, easing);
    return { done: tl.play(), cancel: () => tl.stop(), finish: () => tl.finish() };
};
