import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { TracingBeamImportDoc } from '@/doc/effects/tracing-beam/import-doc';
import { TracingBeamBasicDoc } from '@/doc/effects/tracing-beam/basic-doc';
import { TracingBeamColorsDoc } from '@/doc/effects/tracing-beam/colors-doc';
import { PTComponent } from '@/doc/effects/tracing-beam/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Tracing Beam Effect - Optimus UI"
        header="Tracing Beam"
        description="A beam that follows scroll progress beside long content, in pure CSS."
        [docs]="docs"
        [apiDocs]="['TracingBeam']"
        [ptDocs]="ptComponent"
        themeDocs="tracingbeam"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class TracingBeamDemo {
    docs = [
        { id: 'import', label: 'Import', component: TracingBeamImportDoc },
        { id: 'basic', label: 'Basic', component: TracingBeamBasicDoc },
        { id: 'colors', label: 'Colors', component: TracingBeamColorsDoc }
    ];

    ptComponent = PTComponent;
}
