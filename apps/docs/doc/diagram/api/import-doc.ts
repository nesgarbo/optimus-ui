import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-import-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use the public name and the import path together when you choose an API. <i>&#64;openng/optimus-ui/diagram</i> exports the Angular parts, the framework-free core, the layouts, the notations, the exchange transports and the editor
                parts. <i>&#64;openng/optimus-ui/types/diagram</i> holds the portable types and no runtime code. The editor parts are part of the library and have their contracts in
                <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ApiImportDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';`
    };
}
