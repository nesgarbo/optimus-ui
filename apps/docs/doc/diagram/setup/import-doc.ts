import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-setup-import-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import <i>DiagramModule</i> and add it to the <i>imports</i> array of the standalone component. The complete component appears under <a routerLink="/diagram" fragment="setup-usage" class="doc-link">First canvas</a>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>DiagramModule</i> includes the base rendering, the node definitions, the field and port directives, the command button and the overlay parts. To import only the parts a simple canvas uses:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Add those parts to the <i>imports</i> of the component. The types of the model, the store and the session come from <i>&#64;openng/optimus-ui/types/diagram</i>. See
                <a routerLink="/diagram" fragment="imports-entry-point" class="doc-link">Imports</a>.
            </p>
        </app-docsectiontext>
    `
})
export class SetupImportDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        typescript: `import { DiagramRoot, DiagramViewport, DiagramNodeDef } from '@openng/optimus-ui/diagram';`
    };
}
