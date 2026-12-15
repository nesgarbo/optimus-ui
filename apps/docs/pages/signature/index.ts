import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/signature/accessibility-doc';
import { BasicDoc } from '@/doc/signature/basic-doc';
import { FormsDoc } from '@/doc/signature/forms-doc';
import { LabelsDoc } from '@/doc/signature/labels-doc';
import { ImportDoc } from '@/doc/signature/import-doc';
import { StyleDoc } from '@/doc/signature/style-doc';
import { TypedDoc } from '@/doc/signature/typed-doc';
import { PTComponent } from '@/doc/signature/pt/PTComponent';
import { Component } from '@angular/core';

@Component({
    template: `<app-doc
        docTitle="Angular Signature Component - Optimus UI"
        header="Signature"
        description="Signature captures a handwritten signature from a mouse, a pen or a finger, with undo, redo, and export to PNG, JPEG or SVG."
        [docs]="docs"
        [apiDocs]="['Signature']"
        [ptDocs]="ptComponent"
        themeDocs="signature"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SignatureDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'style', label: 'Pen and Background', component: StyleDoc },
        { id: 'typed', label: 'Typed and Loaded', component: TypedDoc },
        { id: 'forms', label: 'Forms', component: FormsDoc },
        { id: 'labels', label: 'Labels, Debounce and Undo', component: LabelsDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];

    ptComponent = PTComponent;
}
