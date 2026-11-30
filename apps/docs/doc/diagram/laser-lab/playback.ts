export type RunState = { visible: number; total: number; playing: boolean; fired: boolean };
export type Schedule = (callback: () => void, milliseconds: number) => () => void;

export type CompletionState = { active: boolean; levels: number[]; cue: number };

export class BeamCompletion {
    state: CompletionState = { active: false, levels: [], cue: 0 };
    constructor(private readonly changed: (state: CompletionState) => void) {}
    observe(level: number, activated: boolean, solved: boolean, preview = false): void {
        if (preview) return;

        const active = activated && solved;
        const levels = active ? [...new Set([...this.state.levels, level])] : activated ? this.state.levels.filter((completed) => completed !== level) : this.state.levels;

        if (active === this.state.active && levels.length === this.state.levels.length && levels.every((value, index) => value === this.state.levels[index])) return;

        this.state = { active, levels, cue: this.state.cue + (active && !this.state.active ? 1 : 0) };
        this.changed(this.state);
    }
    clearActive(level: number, invalidate = false): void {
        this.state = { ...this.state, active: false, levels: invalidate ? this.state.levels.filter((completed) => completed !== level) : this.state.levels };
        this.changed(this.state);
    }
    replay(): void {
        this.state = { ...this.state, active: false, levels: [] };
        this.changed(this.state);
    }
}

const browserSchedule: Schedule = (callback, milliseconds) => {
    const timer = setTimeout(callback, milliseconds);

    return () => clearTimeout(timer);
};

export class BeamPlayback {
    state: RunState = { visible: 0, total: 0, playing: false, fired: false };
    private cancel: (() => void) | null = null;
    private epoch = 0;
    private disposed = false;
    private announced = false;
    constructor(
        private readonly changed: (state: RunState) => void,
        private readonly schedule: Schedule = browserSchedule,
        private readonly completed: () => void = () => {}
    ) {}
    private publish(patch: Partial<RunState>): void {
        this.state = { ...this.state, ...patch };
        this.changed(this.state);
    }
    private stop(): void {
        this.epoch++;
        this.cancel?.();
        this.cancel = null;
    }
    private finish(): void {
        if (!this.announced && this.state.fired && this.state.total > 0 && this.state.visible >= this.state.total) {
            this.announced = true;
            this.completed();
        }
    }
    fire(total: number, reducedMotion = false): void {
        if (this.disposed) return;

        this.stop();
        this.announced = false;
        this.publish({ total, visible: reducedMotion ? total : Math.min(1, total), playing: !reducedMotion && total > 1, fired: true });
        this.finish();
        this.tick();
    }
    private tick(): void {
        if (!this.state.playing || this.disposed) return;

        const epoch = this.epoch;

        this.cancel = this.schedule(() => {
            if (this.disposed || epoch !== this.epoch) return;

            this.cancel = null;
            const visible = Math.min(this.state.visible + 1, this.state.total);

            this.publish({ visible, playing: visible < this.state.total });
            this.finish();
            this.tick();
        }, 450);
    }
    pause(): void {
        this.stop();
        if (this.state.playing) this.publish({ playing: false });
    }
    resume(): void {
        if (this.disposed || !this.state.fired || this.state.visible >= this.state.total) return;

        this.stop();
        this.publish({ playing: true });
        this.tick();
    }
    step(total: number): void {
        if (this.disposed) return;

        this.stop();
        this.publish({ total, fired: true, playing: false, visible: Math.min(this.state.visible + 1, total) });
        this.finish();
    }
    recompute(total: number): void {
        if (this.disposed || !this.state.fired) return;

        this.stop();
        this.announced = true;
        this.publish({ total, visible: total, playing: false });
    }
    reset(): void {
        this.stop();
        this.announced = false;
        this.publish({ total: 0, visible: 0, playing: false, fired: false });
    }
    dispose(): void {
        this.stop();
        this.disposed = true;
    }
}
