import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-setup-quickstarts-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the runnable setup example above as a starter in an existing Angular application. For a complete editable project, open <a [routerLink]="'/gantt/examples/engineering-delivery'" class="doc-link">Engineering delivery</a>. Try the
                editor in <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">Task authoring</a>. Import the UI parts from <i>&#64;openng/optimus-ui/gantt</i>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupQuickstartsDoc {}
