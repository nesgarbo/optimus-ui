import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/fielderror/accessibility-doc';
import { BasicDoc } from '@/doc/fielderror/basic-doc';
import { ClassicDoc } from '@/doc/fielderror/classic-doc';
import { ComponentDoc } from '@/doc/fielderror/component-doc';
import { ImportDoc } from '@/doc/fielderror/import-doc';
import { MessagesDoc } from '@/doc/fielderror/messages-doc';
import { TemplateDoc } from '@/doc/fielderror/template-doc';
import { Component } from '@angular/core';

@Component({
    template: `<app-doc
        docTitle="Angular FieldError Component - Optimus UI"
        header="FieldError"
        description="FieldError shows the validation errors of a signal form field or a classic control, once the user has changed the field or left it."
        [docs]="docs"
        [apiDocs]="['FieldError', 'FieldErrorDirective']"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class FieldErrorDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'component', label: 'Component', component: ComponentDoc },
        { id: 'classic', label: 'Classic Forms', component: ClassicDoc },
        { id: 'messages', label: 'Messages', component: MessagesDoc },
        { id: 'template', label: 'Template', component: TemplateDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];
}
