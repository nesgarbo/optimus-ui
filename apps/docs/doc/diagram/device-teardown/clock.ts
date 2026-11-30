import { PARTS, type PartId } from '@/doc/diagram/device-teardown/fixture';
import { allAmounts, assemblyState, initialState, type TeardownState } from '@/doc/diagram/device-teardown/scene';

export const TRANSITION_MS = 650;
export interface DeviceScheduler {
    now(): number;
    request(fn: () => void): number;
    cancel(id: number): void;
}

export class TeardownClock {
    state = initialState();
    playing = false;
    private target = allAmounts(0);
    private start = allAmounts(0);
    private began = 0;
    private duration = TRANSITION_MS;
    private job: number | undefined;
    private generation = 0;
    private destroyed = false;
    constructor(
        private readonly scheduler: DeviceScheduler,
        private readonly publish: (state: TeardownState, playing: boolean) => void,
        private readonly reduced: () => boolean
    ) {}
    hasRemaining() {
        return PARTS.some((p) => Math.abs(this.state.amounts[p.id] - this.target[p.id]) > 0.000001);
    }
    private stop() {
        this.generation++;
        if (this.job !== undefined) this.scheduler.cancel(this.job);

        this.job = undefined;
        this.playing = false;
    }
    private emit() {
        this.publish(this.state, this.playing);
    }
    private sample() {
        const t = Math.min(1, Math.max(0, (this.scheduler.now() - this.began) / this.duration)),
            ease = 1 - (1 - t) ** 3;

        this.state = { ...this.state, amounts: Object.fromEntries(PARTS.map((p) => [p.id, t === 1 ? this.target[p.id] : this.start[p.id] + (this.target[p.id] - this.start[p.id]) * ease])) as Record<PartId, number> };
        if (t === 1) this.playing = false;
    }
    private schedule() {
        const generation = this.generation;

        this.job = this.scheduler.request(() => {
            if (this.destroyed || !this.playing || generation !== this.generation) return;

            this.job = undefined;
            this.sample();
            this.emit();
            if (this.playing) this.schedule();
        });
    }
    private begin() {
        this.start = { ...this.state.amounts };
        const distance = Math.max(...PARTS.map((p) => Math.abs(this.target[p.id] - this.start[p.id])));

        if (!distance || this.reduced()) {
            this.state = { ...this.state, amounts: { ...this.target } };
            this.emit();

            return;
        }

        this.duration = TRANSITION_MS * distance;
        this.began = this.scheduler.now();
        this.playing = true;
        this.emit();
        this.schedule();
    }
    transition(amount: 0 | 1) {
        if (this.destroyed) return;

        if (this.playing) this.sample();

        this.stop();
        this.target = allAmounts(amount);
        this.state = { ...this.state, mode: amount ? 'exploded' : 'assembled', step: 0 };
        this.begin();
    }
    pause() {
        if (this.destroyed || !this.playing) return;

        this.sample();
        this.stop();
        this.emit();
    }
    resume() {
        if (this.destroyed || this.playing || !this.hasRemaining()) return;

        this.stop();
        this.begin();
    }
    update(change: (s: TeardownState) => TeardownState) {
        if (this.destroyed) return;

        this.state = change(this.state);
        this.emit();
    }
    startAssembly() {
        if (this.destroyed) return;

        this.stop();
        this.state = assemblyState(this.state, 0);
        this.target = { ...this.state.amounts };
        this.emit();
    }
    stepAssembly() {
        if (this.destroyed || this.state.mode !== 'assembly' || this.state.step >= PARTS.length) return;

        this.stop();
        this.state = assemblyState(this.state, this.state.step + 1);
        this.target = { ...this.state.amounts };
        this.emit();
    }
    reset() {
        if (this.destroyed) return;

        this.stop();
        this.state = initialState();
        this.target = allAmounts(0);
        this.emit();
    }
    visibility(hidden: boolean) {
        if (hidden) this.pause();
    }
    dispose() {
        this.stop();
        this.destroyed = true;
    }
}
