import { LAST_FRAME, FRAME_MS } from '@/doc/diagram/movement-lab/pose';

export interface MotionScheduler {
    now(): number;
    request(callback: () => void): number;
    cancel(id: number): void;
}

export class MotionPlayback {
    frame = 0;
    playing = false;
    private generation = 0;
    private handle: number | undefined;
    private destroyed = false;
    constructor(
        private readonly scheduler: MotionScheduler,
        private readonly render: (frame: number) => void,
        private readonly running: (value: boolean) => void,
        private readonly reduced: () => boolean
    ) {}
    seek(value: number) {
        if (this.destroyed || !Number.isFinite(value)) return;

        this.pause();
        this.frame = Math.max(0, Math.min(LAST_FRAME, value));
        this.render(this.frame);
    }
    step() {
        this.seek(Math.min(LAST_FRAME, Math.floor(this.frame + 1e-7) + 1));
    }
    play() {
        if (this.destroyed || this.playing) return;

        if (this.frame === LAST_FRAME) this.seek(0);

        this.playing = true;
        this.running(true);
        const token = ++this.generation,
            start = this.scheduler.now() - this.frame * FRAME_MS;

        const tick = () => {
            if (this.destroyed || !this.playing || token !== this.generation) return;

            this.handle = undefined;
            const next = Math.max(this.frame, Math.min(LAST_FRAME, (this.scheduler.now() - start) / FRAME_MS));
            const frame = this.reduced() ? Math.floor(next) : next;

            if (frame !== this.frame) {
                this.frame = frame;
                this.render(this.frame);
            }

            if (next === LAST_FRAME) {
                this.frame = LAST_FRAME;
                this.pause();
            } else this.handle = this.scheduler.request(tick);
        };

        this.handle = this.scheduler.request(tick);
    }
    pause() {
        this.generation++;
        if (this.handle !== undefined) this.scheduler.cancel(this.handle);

        this.handle = undefined;

        if (this.playing) {
            this.playing = false;
            this.running(false);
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
