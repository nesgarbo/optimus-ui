import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/connection-beam/pt/PTComponent';
import { ConnectionBeamImportDoc } from '@/doc/effects/connection-beam/import-doc';
import { ConnectionBeamBasicDoc } from '@/doc/effects/connection-beam/basic-doc';
import { ConnectionBeamCurvedDoc } from '@/doc/effects/connection-beam/curved-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Connection Beam Effect - Optimus UI"
        header="Connection Beam"
        description="An animated beam of light travelling between two elements."
        [docs]="docs"
        [apiDocs]="['ConnectionBeam']"
        [ptDocs]="ptComponent"
        themeDocs="connectionbeam"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ConnectionBeamDemo {
    docs = [
        { id: 'import', label: 'Import', component: ConnectionBeamImportDoc },
        { id: 'basic', label: 'Basic', component: ConnectionBeamBasicDoc },
        { id: 'curved', label: 'Curved and reversed', component: ConnectionBeamCurvedDoc }
    ];

    ptComponent = PTComponent;
}
