import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/dark-veil/pt/PTComponent';
import { DarkVeilImportDoc } from '@/doc/effects/dark-veil/import-doc';
import { DarkVeilBasicDoc } from '@/doc/effects/dark-veil/basic-doc';
import { DarkVeilEffectsDoc } from '@/doc/effects/dark-veil/effects-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Dark Veil Effect - Optimus UI"
        header="Dark Veil"
        description="Slowly morphing dark veil rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['DarkVeil']"
        [ptDocs]="ptComponent"
        themeDocs="darkveil"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DarkVeilDemo {
    docs = [
        { id: 'import', label: 'Import', component: DarkVeilImportDoc },
        { id: 'basic', label: 'Basic', component: DarkVeilBasicDoc },
        { id: 'effects', label: 'Hue, scanlines and noise', component: DarkVeilEffectsDoc }
    ];

    ptComponent = PTComponent;
}
