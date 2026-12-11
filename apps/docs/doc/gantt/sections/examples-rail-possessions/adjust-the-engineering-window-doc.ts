import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-rail-possessions-adjust-the-engineering-window-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Toggle <strong>Compact rows</strong> to compare the two densities. Select a row and use the arrow keys to scan line and crew codes. Hover over or focus <strong>Prove interlocking</strong> for its work window and handback dependency.
                Extend its finish edge to see when Control can take the line back.
            </p>
            <p>
                The compact setting uses <strong>28 px</strong> rows and gives each bar about <strong>19 px</strong> of height. Short bars show the crew code. The flag pole marks the handback time. The comfortable setting uses
                <strong>42 px</strong> rows. The sample calendar schedules work Friday through Sunday, 06:00–18:00 UTC, and shades time outside that window.
                <a [routerLink]="'/gantt/features/availability/shifts-and-working-time'" class="doc-link">Shifts and working time</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesRailPossessionsAdjustTheEngineeringWindowDoc {}
