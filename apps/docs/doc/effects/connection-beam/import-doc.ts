import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'connection-beam-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>The component is standalone. Use it as <i>&lt;p-connection-beam&gt;</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class ConnectionBeamImportDoc {
    code = { typescript: `import { ConnectionBeam } from '@openng/optimus-ui/effects/connection-beam';` };
}
