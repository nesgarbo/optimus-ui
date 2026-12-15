import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/particles/pt/PTComponent';
import { ParticlesImportDoc } from '@/doc/effects/particles/import-doc';
import { ParticlesBasicDoc } from '@/doc/effects/particles/basic-doc';
import { ParticlesGpuDoc } from '@/doc/effects/particles/gpu-doc';
import { ParticlesDriftDoc } from '@/doc/effects/particles/drift-doc';

@Component({
    template: `<app-doc docTitle="Angular Particles Effect - Optimus UI" header="Particles" description="Floating particles that react to the pointer." [docs]="docs" [apiDocs]="['Particles']" [ptDocs]="ptComponent" themeDocs="particles"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ParticlesDemo {
    docs = [
        { id: 'import', label: 'Import', component: ParticlesImportDoc },
        { id: 'basic', label: 'Basic', component: ParticlesBasicDoc },
        { id: 'gpu', label: 'WebGPU compute', component: ParticlesGpuDoc },
        { id: 'drift', label: 'Constant drift', component: ParticlesDriftDoc }
    ];

    ptComponent = PTComponent;
}
