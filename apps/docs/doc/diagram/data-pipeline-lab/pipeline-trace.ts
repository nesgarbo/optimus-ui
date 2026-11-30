import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DiagramRoot } from '@openng/optimus-ui/diagram';

@Component({
    selector: 'pipeline-trace',
    template: `@if (path()) {
        <svg class="pipeline-trace" aria-hidden="true"><path [attr.d]="path()" [class.pipeline-trace-playing]="running()" /></svg>
    }`,
    styles: [
        `
            .pipeline-trace {
                position: absolute;
                inset: 0;
                width: 1px;
                height: 1px;
                overflow: visible;
                pointer-events: none;
            }
            .pipeline-trace path {
                fill: none;
                stroke: var(--p-primary-color);
                stroke-width: 5;
                stroke-linecap: round;
                opacity: 0.7;
                stroke-dasharray: 10 12;
            }
            .pipeline-trace-playing {
                animation: pipeline-travel 1.4s linear infinite;
            }
            @keyframes pipeline-travel {
                to {
                    stroke-dashoffset: -44;
                }
            }
            @media (prefers-reduced-motion: reduce) {
                .pipeline-trace path {
                    animation: none;
                    stroke-dasharray: none;
                }
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PipelineTrace {
    readonly root = input.required<DiagramRoot>();
    readonly connectors = input<readonly string[]>([]);
    readonly running = input(false);
    readonly path = computed(
        () =>
            this.root()
                .scene()
                ?.connectors.filter((e) => this.connectors().includes(e.id))
                .flatMap((e) => e.path.segments)
                .map((s) => (s.kind === 'line' ? `M${s.start.x},${s.start.y}L${s.end.x},${s.end.y}` : `M${s.start.x},${s.start.y}C${s.control1.x},${s.control1.y} ${s.control2.x},${s.control2.y} ${s.end.x},${s.end.y}`))
                .join('') ?? ''
    );
}
