import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-overview-gantt-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a> covers installation and styles.
                <a [routerLink]="'/gantt/getting-started/architecture'" fragment="first-gantt-plan" class="doc-link">First Gantt Plan</a> shows a complete runtime-only Angular component.
            </p>
        </app-docsectiontext>
    `
})
export class GanttOverviewGanttDoc {}
