import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { ChartsModule } from '@openng/optimus-ui/charts';
import type { SpreadsheetChartType } from '@openng/optimus-ui/types/spreadsheet';

/** The palette of the series, which the charts of one sheet share so that they look like a set. */
const COLORS = ['#5daeea', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#14b8a6', '#f97316', '#64748b'];

/**
 * A chart over a sheet. The spreadsheet loads it with `@defer`, so the code of the charts is downloaded only when a sheet has one.
 *
 * @group Components
 * @internal
 */
@Component({
    selector: 'p-spreadsheet-chart',
    standalone: true,
    imports: [ChartsModule],
    template: `
        @switch (type()) {
            @case ('pie') {
                <p-chart-svg [height]="height()" [ariaLabel]="label()">
                    <p-chart-pie [data]="rows()" valueField="s0" categoryField="c" />
                    <p-chart-legend />
                </p-chart-svg>
            }
            @case ('line') {
                <p-chart-svg [height]="height()" [ariaLabel]="label()">
                    @for (s of series(); track s.key; let i = $index) {
                        <p-chart-line [data]="rows()" categoryXField="c" [valueYField]="s.key" [name]="s.name" [color]="color(i)" />
                    }
                    <p-chart-x-axis />
                    <p-chart-y-axis />
                    <p-chart-legend />
                </p-chart-svg>
            }
            @default {
                <p-chart-svg [height]="height()" [ariaLabel]="label()">
                    @for (s of series(); track s.key; let i = $index) {
                        <p-chart-bar [data]="rows()" categoryXField="c" [valueYField]="s.key" [name]="s.name" [color]="color(i)" />
                    }
                    <p-chart-x-axis />
                    <p-chart-y-axis />
                    <p-chart-legend />
                </p-chart-svg>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: block' }
})
export class SpreadsheetChartView {
    readonly type = input<SpreadsheetChartType>('bar');
    readonly categories = input<string[]>([]);
    readonly values = input<{ name: string; values: number[] }[]>([]);
    readonly height = input(240);
    readonly label = input<string | undefined>(undefined);

    protected readonly series = computed(() => this.values().map((s, i) => ({ key: `s${i}`, name: s.name })));
    protected readonly rows = computed(() => this.categories().map((c, j) => Object.fromEntries([['c', c], ...this.values().map((s, i) => [`s${i}`, s.values[j] ?? 0])]) as Record<string, string | number>));

    protected color(i: number): string {
        return COLORS[i % COLORS.length];
    }
}
