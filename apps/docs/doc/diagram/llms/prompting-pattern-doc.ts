import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-llms-prompting-pattern-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Add the exact type or notation profile when the task needs a method signature, a template context or a domain record, and state whether you want a complete component or a change to an existing one.</p>
        </app-docsectiontext>
    `
})
export class LlmsPromptingPatternDoc {
    code = {
        command: `Use the Optimus UI Diagram guides below as the source of truth.
Create a standalone workflow canvas with editable saved titles and Undo controls.
Show the complete model, component imports, template, styles and cleanup.
Use only the runtime parts needed for this task.

Context:
- apps/docs/doc/diagram/architecture/first-diagram-doc.ts
- apps/docs/doc/diagram/setup/usage-doc.ts
- apps/docs/doc/diagram/content/ (the editable fields guide)
- apps/docs/doc/diagram/commands/ (the commands guide)`
    };
}
