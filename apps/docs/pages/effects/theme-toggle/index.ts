import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { ThemeToggleImportDoc } from '@/doc/effects/theme-toggle/import-doc';
import { ThemeToggleBasicDoc } from '@/doc/effects/theme-toggle/basic-doc';
import { ThemeToggleStylesDoc } from '@/doc/effects/theme-toggle/styles-doc';
import { PTComponent } from '@/doc/effects/theme-toggle/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Theme Toggle Effect - Optimus UI"
        header="Theme Toggle"
        description="Light/dark switch with a View Transitions reveal."
        [docs]="docs"
        [apiDocs]="['ThemeToggle']"
        [ptDocs]="ptComponent"
        themeDocs="themetoggle"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ThemeToggleDemo {
    docs = [
        { id: 'import', label: 'Import', component: ThemeToggleImportDoc },
        { id: 'basic', label: 'Basic', component: ThemeToggleBasicDoc },
        { id: 'styles', label: 'Reveal styles', component: ThemeToggleStylesDoc }
    ];

    ptComponent = PTComponent;
}
