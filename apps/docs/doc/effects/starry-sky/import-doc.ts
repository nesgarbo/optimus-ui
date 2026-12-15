import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'starry-sky-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>The component is standalone. Use it as <i>&lt;p-starry-sky&gt;</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class StarrySkyImportDoc {
    code = { typescript: `import { StarrySky } from '@openng/optimus-ui/effects/starry-sky';` };
}
