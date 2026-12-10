import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';

const WINDOW = 120;
const REPORT_MS = 500;
const TASK_WINDOW_MS = 10_000;

@Component({
    selector: 'data-grid-frame-meter',
    imports: [Tag],
    template: `
        <div class="frame-meter" role="status" aria-live="off" [attr.aria-label]="summary()">
            <p-tag [severity]="severity()" [rounded]="true">
                <i class="pi pi-gauge" aria-hidden="true"></i>
                <span>{{ hidden() ? 'paused' : fps() + ' fps' }}</span>
            </p-tag>
            <span class="metric"
                >p95 <strong class="p95">{{ p95() }} ms</strong>
            </span>
            <span class="metric"
                >long tasks, 10 s <strong class="tasks">{{ longTasks() }}</strong>
            </span>
            @if (rateLabel()) {
                <span class="metric rate" [class.idle]="rate() === undefined" [attr.aria-hidden]="rate() === undefined ? 'true' : null">
                    <strong>{{ (rate() ?? 0).toLocaleString() }}</strong>
                    {{ rateLabel() }}
                </span>
            }
            @if (operation()) {
                <span class="metric">{{ operation() }}</span>
            }
        </div>
    `,
    styles: `
        :host {
            display: inline-flex;
            max-inline-size: 100%;
        }

        .frame-meter {
            display: inline-flex;
            flex-wrap: wrap;
            max-width: 100%;
            align-items: center;
            gap: 0.75rem;
            font-size: 0.8125rem;
            font-variant-numeric: tabular-nums;
            color: var(--p-text-muted-color);
            white-space: nowrap;
        }

        .frame-meter p-tag {
            min-inline-size: 6.5rem;
            justify-content: center;
        }

        .frame-meter .idle {
            visibility: hidden;
        }

        .frame-meter .p95,
        .frame-meter .tasks,
        .frame-meter .rate strong {
            display: inline-block;
        }

        .frame-meter .p95 {
            min-inline-size: 9ch;
        }

        .frame-meter .tasks {
            min-inline-size: 4ch;
        }

        .frame-meter .rate strong {
            min-inline-size: 6ch;
        }

        .frame-meter strong {
            color: var(--p-text-color);
            font-weight: 600;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FrameMeter {
    readonly rate = input<number | undefined>(undefined);
    readonly rateLabel = input<string | undefined>(undefined);
    readonly operation = input<string | undefined>(undefined);

    protected readonly fps = signal(0);
    protected readonly p95 = signal(0);
    protected readonly longTasks = signal(0);
    protected readonly hidden = signal(false);
    protected readonly severity = computed(() => (this.hidden() ? 'secondary' : this.fps() >= 55 ? 'success' : this.fps() >= 30 ? 'warn' : 'danger'));
    protected readonly summary = computed(() => `${this.fps()} frames per second, 95th percentile frame ${this.p95()} milliseconds, ${this.longTasks()} long tasks in the last ten seconds`);

    constructor() {
        if (typeof requestAnimationFrame !== 'function') return;

        const frames = new Float64Array(WINDOW);
        let count = 0;
        let last = performance.now();
        let reported = last;
        let frame = 0;
        const tasks: number[] = [];

        const tick = (now: number) => {
            frames[count++ % WINDOW] = now - last;
            last = now;

            if (now - reported >= REPORT_MS) {
                const n = Math.min(count, WINDOW);
                const sorted = Array.from(frames.subarray(0, n)).sort((a, b) => a - b);
                const total = sorted.reduce((sum, value) => sum + value, 0);

                this.fps.set(Math.round((n * 1000) / Math.max(total, 1)));
                this.p95.set(Math.round(sorted[Math.min(n - 1, Math.floor(n * 0.95))] * 10) / 10);
                while (tasks.length > 0 && tasks[0] < now - TASK_WINDOW_MS) tasks.shift();

                this.longTasks.set(tasks.length);
                reported = now;
            }

            frame = requestAnimationFrame(tick);
        };

        const visibility = () => {
            this.hidden.set(document.hidden);
            last = performance.now();
        };

        let observer: PerformanceObserver | undefined;

        if (typeof PerformanceObserver === 'function' && PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
            observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) tasks.push(entry.startTime + entry.duration);
            });
            observer.observe({ type: 'longtask' });
        }

        document.addEventListener('visibilitychange', visibility);
        visibility();
        frame = requestAnimationFrame(tick);

        inject(DestroyRef).onDestroy(() => {
            cancelAnimationFrame(frame);
            observer?.disconnect();
            document.removeEventListener('visibilitychange', visibility);
        });
    }
}
