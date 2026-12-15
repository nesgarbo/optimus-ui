import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'background-beams-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>The component is standalone. Use it as <i>&lt;p-background-beams&gt;</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class BackgroundBeamsImportDoc {
    code = { typescript: `import { BackgroundBeams } from '@openng/optimus-ui/effects/background-beams';` };
}
