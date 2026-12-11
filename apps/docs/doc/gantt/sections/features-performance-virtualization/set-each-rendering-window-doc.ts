import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-performance-virtualization-set-each-rendering-window-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Row, time-cell, and grid-column virtualization are independent and enabled by default. Their default overscan is 8 rows, 4 time cells, and 2 columns. <strong>Zero overscan</strong> mounts only the visible range and locked columns.
                <strong>Default overscan</strong> restores those defaults.
            </p>
            <p>The example uses 52-pixel rows for every tenth task and 36-pixel rows for the rest. Search, scheduling, resource calculations, and full-plan output consume the accepted complete model independently of these mounted windows.</p>
            <p>
                With a fixed row height and an unfiltered task view, Angular can reuse logical row positions for verified sparse edits. Grid cells and taskbars update from the latest accepted records, including a focused task kept mounted outside the
                viewport. Dependency paths can cross the viewport even when neither endpoint row is mounted.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceVirtualizationSetEachRenderingWindowDoc {}
