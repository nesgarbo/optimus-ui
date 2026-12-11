import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-llms-output-checklist-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li>Runtime imports, global styles, and local paths match the chosen preset.</li>
                <li>The model validates and <i>projectId</i> exists.</li>
                <li>The template binds one source and uses only the required compound parts.</li>
                <li>The code distinguishes a draft, a pending proposal, and an accepted revision where relevant.</li>
                <li>The app releases the subscriptions and resources it owns.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedLlmsOutputChecklistDoc {}
