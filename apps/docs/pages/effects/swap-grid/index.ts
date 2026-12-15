import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { SwapGridImportDoc } from '@/doc/effects/swap-grid/import-doc';
import { SwapGridBasicDoc } from '@/doc/effects/swap-grid/basic-doc';
import { SwapGridOrderDoc } from '@/doc/effects/swap-grid/order-doc';
import { PTComponent } from '@/doc/effects/swap-grid/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Swap Grid Effect - Optimus UI"
        header="Swap Grid"
        description="Reorder grid cells by dragging one onto another, with keyboard support."
        [docs]="docs"
        [apiDocs]="['SwapGrid', 'SwapItem']"
        [ptDocs]="ptComponent"
        themeDocs="swapgrid"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class SwapGridDemo {
    docs = [
        { id: 'import', label: 'Import', component: SwapGridImportDoc },
        { id: 'basic', label: 'Basic', component: SwapGridBasicDoc },
        { id: 'order', label: 'Order and drop mode', component: SwapGridOrderDoc }
    ];

    ptComponent = PTComponent;
}
