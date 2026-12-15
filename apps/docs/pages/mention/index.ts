import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/mention/accessibility-doc';
import { BasicDoc } from '@/doc/mention/basic-doc';
import { EditableDoc } from '@/doc/mention/editable-doc';
import { FieldsDoc } from '@/doc/mention/fields-doc';
import { LabelsDoc } from '@/doc/mention/labels-doc';
import { ImportDoc } from '@/doc/mention/import-doc';
import { RemoteDoc } from '@/doc/mention/remote-doc';
import { PTComponent } from '@/doc/mention/pt/PTComponent';
import { Component } from '@angular/core';

@Component({
    template: `<app-doc
        docTitle="Angular Mention Component - Optimus UI"
        header="Mention"
        description="Mention opens a list when the user types a trigger character into a textarea, an input or a contenteditable element, and writes the pick back."
        [docs]="docs"
        [apiDocs]="['Mention']"
        [ptDocs]="ptComponent"
        themeDocs="mention"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class MentionDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'fields', label: 'Fields, Groups and Templates', component: FieldsDoc },
        { id: 'editable', label: 'Contenteditable', component: EditableDoc },
        { id: 'remote', label: 'Remote Data', component: RemoteDoc },
        { id: 'labels', label: 'Labels', component: LabelsDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];

    ptComponent = PTComponent;
}
