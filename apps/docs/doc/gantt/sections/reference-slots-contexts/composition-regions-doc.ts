import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-slots-contexts-composition-regions-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li>
                    <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task bars</a> and <a [routerLink]="'/gantt/features/customization/tooltips'" class="doc-link">tooltips</a> render task content in the Timeline.
                </li>
                <li><a [routerLink]="'/gantt/features/customization/cells-headers'" class="doc-link">Cells and headers</a> use column IDs and interval ranges.</li>
                <li>The <a [routerLink]="'/gantt/features/customization/toolbar'" class="doc-link">toolbar</a> uses the root snapshot and actions.</li>
                <li>The <a [routerLink]="'/gantt/features/customization/editor'" class="doc-link">task editor</a> uses its draft and submit action.</li>
                <li><a [routerLink]="'/gantt/features/customization/diagnostics'" class="doc-link">Plan diagnostics</a> uses an actual schedule warning to reveal its task.</li>
                <li><a [routerLink]="'/gantt/features/customization/resource-ui'" class="doc-link">Resource UI</a> reads the accepted load report.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferenceSlotsContextsCompositionRegionsDoc {}
