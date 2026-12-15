import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/faulty-terminal/pt/PTComponent';
import { FaultyTerminalImportDoc } from '@/doc/effects/faulty-terminal/import-doc';
import { FaultyTerminalBasicDoc } from '@/doc/effects/faulty-terminal/basic-doc';
import { FaultyTerminalTintDoc } from '@/doc/effects/faulty-terminal/tint-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Faulty Terminal Effect - Optimus UI"
        header="Faulty Terminal"
        description="Glitching green-screen terminal rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['FaultyTerminal']"
        [ptDocs]="ptComponent"
        themeDocs="faultyterminal"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class FaultyTerminalDemo {
    docs = [
        { id: 'import', label: 'Import', component: FaultyTerminalImportDoc },
        { id: 'basic', label: 'Basic', component: FaultyTerminalBasicDoc },
        { id: 'tint', label: 'Tint and CRT', component: FaultyTerminalTintDoc }
    ];

    ptComponent = PTComponent;
}
