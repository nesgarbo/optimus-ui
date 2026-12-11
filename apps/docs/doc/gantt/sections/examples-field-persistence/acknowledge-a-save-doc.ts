import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-field-persistence-acknowledge-a-save-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                In <strong>Draft and paste</strong>, choose <strong>Capture save</strong>, then accept another edit. Choose <strong>Acknowledge captured save</strong>. The checkpoint acknowledges the earlier captured content. The demo reads
                <i>getPublication().dirty</i> to show that the later edit is still unsaved, and <i>getPublication().canUndo</i> to enable Undo. Rejected persistence never restores an old document over newer work.
            </p>
            <p>
                Choose <strong>Undo</strong>, then <strong>Accept remote proposal</strong>. If the restored content matches the acknowledged checkpoint, the Store reports it as saved at the new edit revision. The checkpoint continues to identify the
                revision you originally captured.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesFieldPersistenceAcknowledgeASaveDoc {}
