import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/glitch-text/pt/PTComponent';
import { GlitchTextImportDoc } from '@/doc/effects/glitch-text/import-doc';
import { GlitchTextBasicDoc } from '@/doc/effects/glitch-text/basic-doc';
import { GlitchTextColorsDoc } from '@/doc/effects/glitch-text/colors-doc';

@Component({
    template: `<app-doc docTitle="Angular Glitch Text Effect - Optimus UI" header="Glitch Text" description="Clipped, jittering text layers." [docs]="docs" [apiDocs]="['GlitchText']" [ptDocs]="ptComponent" themeDocs="glitchtext"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GlitchTextDemo {
    docs = [
        { id: 'import', label: 'Import', component: GlitchTextImportDoc },
        { id: 'basic', label: 'Basic', component: GlitchTextBasicDoc },
        { id: 'colors', label: 'Colors and speed', component: GlitchTextColorsDoc }
    ];

    ptComponent = PTComponent;
}
