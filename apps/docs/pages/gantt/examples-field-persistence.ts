import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesFieldPersistenceEditAFieldRecordDoc } from '@/doc/gantt/sections/examples-field-persistence/edit-a-field-record-doc';
import { GanttExamplesFieldPersistenceReviewAProposalDoc } from '@/doc/gantt/sections/examples-field-persistence/review-a-proposal-doc';
import { GanttExamplesFieldPersistencePreviewAPasteDoc } from '@/doc/gantt/sections/examples-field-persistence/preview-a-paste-doc';
import { GanttExamplesFieldPersistenceAcknowledgeASaveDoc } from '@/doc/gantt/sections/examples-field-persistence/acknowledge-a-save-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Field persistence - Optimus UI" header="Field persistence" description="Keep drafts, accepted revisions, paste review, and save acknowledgements coherent." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesFieldPersistenceDemo {
    docs = [
        { id: 'edit-a-field-record', label: 'Edit a field record', component: GanttExamplesFieldPersistenceEditAFieldRecordDoc },
        { id: 'review-a-proposal', label: 'Review a proposal', component: GanttExamplesFieldPersistenceReviewAProposalDoc },
        { id: 'preview-a-paste', label: 'Preview a paste', component: GanttExamplesFieldPersistencePreviewAPasteDoc },
        { id: 'acknowledge-a-save', label: 'Acknowledge a save', component: GanttExamplesFieldPersistenceAcknowledgeASaveDoc }
    ];
}
