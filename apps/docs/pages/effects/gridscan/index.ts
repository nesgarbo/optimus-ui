import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/gridscan/pt/PTComponent';
import { GridScanImportDoc } from '@/doc/effects/gridscan/import-doc';
import { GridScanBasicDoc } from '@/doc/effects/gridscan/basic-doc';
import { GridScanInteractiveDoc } from '@/doc/effects/gridscan/interactive-doc';
import { GridScanDottedDoc } from '@/doc/effects/gridscan/dotted-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Grid Scan Effect - Optimus UI"
        header="Grid Scan"
        description="Perspective grid with a moving scan line rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['GridScan']"
        [ptDocs]="ptComponent"
        themeDocs="gridscan"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GridScanDemo {
    docs = [
        { id: 'import', label: 'Import', component: GridScanImportDoc },
        { id: 'basic', label: 'Basic', component: GridScanBasicDoc },
        { id: 'interactive', label: 'Pointer and click', component: GridScanInteractiveDoc },
        { id: 'dotted', label: 'Line styles', component: GridScanDottedDoc }
    ];

    ptComponent = PTComponent;
}
