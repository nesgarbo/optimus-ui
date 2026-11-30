import { activeParcel, beginTransfer, finishTransfer, initialState, progressTransfer, type SorterState } from '@/doc/diagram/parcel-sorter/state';

export const TRANSFER_MS = 850;
export interface SorterScheduler {
    now(): number;
    request(callback: () => void): number;
    cancel(id: number): void;
}

export class SorterClock {
    state: SorterState;
    playing = false;
    private generation = 0;
    private handle: number | undefined;
    private destroyed = false;
    private elapsedProgress = 0;
    constructor(
        private readonly scheduler: SorterScheduler,
        private readonly publish: (state: SorterState, playing: boolean) => void,
        private readonly reduced: () => boolean,
        state = initialState()
    ) {
        this.state = state;
    }
    private show() {
        this.publish(this.state, this.playing);
    }
    update(change: (s: SorterState) => SorterState) {
        if (this.destroyed) return;

        this.state = change(this.state);

        if (activeParcel(this.state)?.status === 'held') {
            const checked = beginTransfer(this.state),
                parcel = activeParcel(checked)!;

            this.state = parcel.status === 'moving' ? { ...checked, parcels: checked.parcels.map((p) => (p.id === parcel.id ? { ...p, status: 'ready', route: undefined, progress: 0 } : p)) } : checked;
        }

        this.show();
    }
    play() {
        if (this.destroyed || this.playing) return;

        this.state = beginTransfer(this.state);

        if (activeParcel(this.state)?.status !== 'moving') {
            this.show();

            return;
        }

        this.playing = true;
        this.show();
        this.schedule();
    }
    private schedule() {
        const token = ++this.generation;
        const start = this.scheduler.now() - this.elapsedProgress * TRANSFER_MS;

        const tick = () => {
            if (this.destroyed || !this.playing || token !== this.generation) return;

            this.handle = undefined;
            const progress = Math.min(1, Math.max(0, (this.scheduler.now() - start) / TRANSFER_MS));

            this.elapsedProgress = progress;

            if (progress === 1) {
                this.elapsedProgress = 0;
                this.state = finishTransfer(this.state);
                this.state = beginTransfer(this.state);

                if (activeParcel(this.state)?.status !== 'moving') this.pause();
                else {
                    this.show();
                    this.schedule();
                }
            } else {
                if (!this.reduced()) {
                    this.state = progressTransfer(this.state, progress);
                    this.show();
                }

                this.handle = this.scheduler.request(tick);
            }
        };

        this.handle = this.scheduler.request(tick);
    }
    pause() {
        this.generation++;
        if (this.handle !== undefined) this.scheduler.cancel(this.handle);

        this.handle = undefined;
        this.playing = false;
        this.show();
    }
    step() {
        if (this.destroyed) return;

        this.pause();
        this.state = finishTransfer(beginTransfer(this.state));
        this.elapsedProgress = 0;
        this.show();
    }
    reset() {
        if (!this.destroyed) {
            this.pause();
            this.state = initialState();
            this.elapsedProgress = 0;
            this.show();
        }
    }
    visibility(hidden: boolean) {
        if (hidden) this.pause();
    }
    dispose() {
        this.pause();
        this.destroyed = true;
    }
}
