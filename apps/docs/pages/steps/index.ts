import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/steps/accessibility-doc';
import { BasicDoc } from '@/doc/steps/basic-doc';
import { ImportDoc } from '@/doc/steps/import-doc';
import { InteractiveDoc } from '@/doc/steps/interactive-doc';
import { Component } from '@angular/core';

@Component({
    template: `<app-doc
        docTitle="Angular Steps Component - Optimus UI"
        header="Steps"
        description="Steps is an indicator for the steps in a wizard workflow. Stepper is the component to build the wizard itself."
        [docs]="docs"
        [apiDocs]="['Steps']"
        themeDocs="steps"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class StepsDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'interactive', label: 'Interactive', component: InteractiveDoc },
        { id: 'accessibility', label: 'Accessibility', component: AccessibilityDoc }
    ];
}
