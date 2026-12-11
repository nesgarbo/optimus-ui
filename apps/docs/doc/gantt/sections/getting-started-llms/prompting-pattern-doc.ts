import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-llms-prompting-pattern-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Name Angular Gantt, the widget preset, and the output you need. Describe who owns the Store and how the app handles a rejected edit.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttGettingStartedLlmsPromptingPatternDoc {
    readonly code1: Code = {
        data: `Build a standalone Angular Gantt task editor with an application-owned Store
and the task editor part. Keep the draft on rejection. Use a save
checkpoint to persist an accepted model. Show the component imports, the
template, the host's acceptance and save handling, and cleanup.

Use these Angular Gantt guides:
- /raw/docs/gantt/getting-started/setup.md
- /raw/docs/gantt/features/scheduling/controlled-state.md
- /raw/docs/gantt/examples/field-persistence.md
- /raw/docs/gantt/reference/api.md`
    };
}
