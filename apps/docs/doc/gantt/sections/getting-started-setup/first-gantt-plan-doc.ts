import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-setup-first-gantt-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Copy the <a [routerLink]="'/gantt/getting-started/architecture'" fragment="first-gantt-plan" class="doc-link">runtime-only First Gantt Plan</a> into your app. It renders one read-only task in a synchronized Grid and Timeline.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupFirstGanttPlanDoc {}
