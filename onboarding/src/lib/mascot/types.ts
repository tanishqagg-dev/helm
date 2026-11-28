// The mascot API the onboarding uses. It mirrors the state names in the
// brand/mascot-svg brief, so the real mascot.js can sit behind it unchanged
// or through a thin wrapper in ./index.ts.

export type MascotState =
    | "happy"
    | "working"
    | "thinking"
    | "sleeping"
    | "error"
    | "listening"
    | "surprised"
    | "shy"
    | "love"
    | "sailing"
    | "still"
    | "carrying";

/** One-shot moves. Each resolves when the move has finished. */
export type MascotAction = "hello" | "hop" | "celebrate" | "nod" | "overboard";

export type MascotOptions = {
    state?: MascotState;
    reducedMotion?: boolean;
    followCursor?: boolean;
};

export interface MascotController {
    readonly el: Element;
    readonly state: MascotState;
    /** Refold into a new state. Resolves once the refold has landed. */
    setState(state: MascotState, opts?: { instant?: boolean }): Promise<void>;
    play(action: MascotAction): Promise<void>;
    /** Point the eyes at a viewport position. */
    lookAt(x: number, y: number): void;
    followCursor(on: boolean): void;
    setReducedMotion(on: boolean): void;
    /** Clear any pose left over from a one-shot (e.g. capsized). */
    reset(): void;
    destroy(): void;
}
