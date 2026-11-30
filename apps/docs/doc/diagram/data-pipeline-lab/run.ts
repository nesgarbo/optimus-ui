import type { PipelinePlan } from '@/doc/diagram/data-pipeline-lab/evaluate';

export interface RunState {
    plan: PipelinePlan | null;
    revision: number;
    index: number;
    running: boolean;
    complete: boolean;
    notice: string;
}
export interface RunDriver {
    now(): number;
    set(fn: () => void, ms: number): unknown;
    clear(handle: unknown): void;
}
const driver: RunDriver = { now: () => Date.now(), set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) };

export const STAGE_DURATION = 1400;

export class PipelineRun {
    private state: RunState = { plan: null, revision: -1, index: -1, running: false, complete: false, notice: 'Live evaluation ready. Select an order or run the flow.' };
    private epoch = 0;
    private timer: unknown;
    private deadline = 0;
    private remaining = STAGE_DURATION;
    private visible = true;
    private disposed = false;
    constructor(
        private currentRevision: () => number,
        private publish: (state: RunState) => void,
        private timing = driver
    ) {}
    get snapshot(): RunState {
        return { ...this.state };
    }
    private cancel(): void {
        ++this.epoch;
        if (this.timer !== undefined) this.timing.clear(this.timer);

        this.timer = undefined;
    }
    private emit(): void {
        if (!this.disposed) this.publish(this.snapshot);
    }
    start(plan: PipelinePlan, revision: number, play = true): void {
        if (this.disposed || revision !== this.currentRevision()) return;

        this.cancel();
        this.remaining = STAGE_DURATION;
        this.state = {
            plan,
            revision,
            index: plan.diagnostics.length ? -1 : 0,
            running: !plan.diagnostics.length && play && this.visible,
            complete: !plan.diagnostics.length && plan.stages.length === 1,
            notice: plan.diagnostics.length ? 'Repair the marked operator and run again.' : 'Sample evaluated at this saved revision.'
        };
        this.emit();
        if (this.state.running) this.schedule();
    }
    private schedule(): void {
        this.deadline = this.timing.now() + this.remaining;
        const epoch = this.epoch;

        this.timer = this.timing.set(() => {
            if (this.disposed || epoch !== this.epoch || !this.state.running) return;

            if (this.state.revision !== this.currentRevision()) {
                this.invalidate();

                return;
            }

            this.timer = undefined;
            this.advance();
            if (this.state.running) this.schedule();
        }, this.remaining);
    }
    private advance(): void {
        const count = this.state.plan?.stages.length ?? 0;
        const index = Math.min(count - 1, this.state.index + 1),
            complete = index >= count - 1;

        this.remaining = STAGE_DURATION;
        this.state = { ...this.state, index, complete, running: this.state.running && !complete };
        this.emit();
    }
    pause(): void {
        if (!this.state.running || this.disposed) return;

        this.remaining = Math.max(0, this.deadline - this.timing.now());
        this.cancel();
        this.state = { ...this.state, running: false };
        this.emit();
    }
    resume(): void {
        if (this.disposed || !this.visible || this.state.running || this.state.complete || !this.state.plan || this.state.plan.diagnostics.length) return;

        if (this.state.revision !== this.currentRevision()) {
            this.invalidate();

            return;
        }

        this.state = { ...this.state, running: true };
        this.emit();
        this.schedule();
    }
    step(): void {
        if (this.disposed || this.state.complete || !this.state.plan || this.state.plan.diagnostics.length) return;

        if (this.state.revision !== this.currentRevision()) {
            this.invalidate();

            return;
        }

        this.pause();
        this.cancel();
        this.advance();
    }
    invalidate(): void {
        this.clear('Pipeline changed. Live results recomputed; run the flow to follow this revision.');
    }
    restart(): void {
        this.clear('Live evaluation ready. Select an order or run the flow.');
    }
    private clear(notice: string): void {
        if (this.disposed) return;

        this.cancel();
        this.remaining = STAGE_DURATION;
        this.state = { plan: null, revision: -1, index: -1, running: false, complete: false, notice };
        this.emit();
    }
    visibility(visible: boolean): void {
        this.visible = visible;
        if (!visible) this.pause();
    }
    dispose(): void {
        this.cancel();
        this.disposed = true;
    }
}
