import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-field-persistence-preview-a-paste-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                In <strong>Draft and paste</strong>, the initial tab-separated text has one invalid duration. <strong>Preview paste</strong> rejects the entire rectangle. Correct the second duration, preview again, and choose
                <strong>Propose preview</strong>. The host reviews the complete atomic edit.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesFieldPersistencePreviewAPasteDoc {}
