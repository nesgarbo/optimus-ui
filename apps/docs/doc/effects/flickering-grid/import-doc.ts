import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'flickering-grid-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>The component is standalone. Use it as <i>&lt;p-flickering-grid&gt;</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class FlickeringGridImportDoc {
    code = { typescript: `import { FlickeringGrid } from '@openng/optimus-ui/effects/flickering-grid';` };
}
