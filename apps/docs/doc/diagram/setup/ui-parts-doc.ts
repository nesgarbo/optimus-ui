import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-setup-ui-parts-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The first canvas needs only the runtime parts. Add the editor parts for a toolbar, palette, inspector, workspace, explorer, persistence controls or node content. They ship with the library as <i>p-diagram-*-ui</i> components and use
                the store and the session of the mounted root rather than creating another editable graph. Import <i>DiagramUIModule</i> for the whole set of base parts, or import the classes you use.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The notation roots and inspectors, the layout settings panel and the BPMN XML parts are not part of <i>DiagramUIModule</i>: import their classes individually. Each part, its required ancestor and its bindings are listed in
                <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a>.
            </p>
            <p>You can also compose your own controls directly under the root and use the standalone runtime parts. The editor parts are ordinary components of the library; replace one by leaving it out and placing your own control in its region.</p>
        </app-docsectiontext>
    `
})
export class SetupUiPartsDoc {
    code = {
        typescript: `import { DiagramModule, DiagramUIModule } from '@openng/optimus-ui/diagram';`
    };
}
