import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/lava-lamp/pt/PTComponent';
import { LavaLampImportDoc } from '@/doc/effects/lava-lamp/import-doc';
import { LavaLampBasicDoc } from '@/doc/effects/lava-lamp/basic-doc';
import { LavaLampCursorDoc } from '@/doc/effects/lava-lamp/cursor-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Lava Lamp Effect - Optimus UI"
        header="Lava Lamp"
        description="Merging metaballs rendered with one GPU shader (WebGPU, WebGL2 fallback)."
        [docs]="docs"
        [apiDocs]="['LavaLamp']"
        [ptDocs]="ptComponent"
        themeDocs="lavalamp"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class LavaLampDemo {
    docs = [
        { id: 'import', label: 'Import', component: LavaLampImportDoc },
        { id: 'basic', label: 'Basic', component: LavaLampBasicDoc },
        { id: 'cursor', label: 'Cursor ball', component: LavaLampCursorDoc }
    ];

    ptComponent = PTComponent;
}
