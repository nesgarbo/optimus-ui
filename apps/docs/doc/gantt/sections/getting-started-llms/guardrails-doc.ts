import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-llms-guardrails-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <ul>
                <li>Use <i>GanttModule</i> from <i>&#64;openng/optimus-ui/gantt</i> for Angular templates. Import model factories and types from <i>&#64;openng/optimus-ui/gantt</i> and the UI widgets from <i>&#64;openng/optimus-ui/gantt</i>.</li>
                <li>Bind one stable <i>value</i> or one application-owned <i>store</i>, and use an existing <i>projectId</i>. Give the Workspace enough height to scroll.</li>
                <li>Keep authored records separate from calculated dates and the displayed projection. Use the accepted Store snapshot when reading a schedule.</li>
                <li>Check the operation result. In a controlled Store, distinguish pending proposals, rejected edits, and accepted commits. Preserve a rejected draft so the user can correct it.</li>
                <li>Use documented selectors, inputs, outputs, and template contexts. Dispose application-owned subscriptions, Stores, and Workers when their consumers detach.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedLlmsGuardrailsDoc {}
