import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-entry-point-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Everything runtime lives in one entry point, <i>&#64;openng/optimus-ui/diagram</i>: the Angular parts, the framework-free core (model, store, session, clipboard, persistence, geometry, routing, export), the layout providers, the
                palette, the notations (BPMN, UML Class, ER, Activity, Sequence), the BPMN XML reader and writer, and the editor parts. The original product splits these across seventeen entry points (<i>/module</i>, <i>/context</i>, <i>/parts/*</i>,
                <i>/palette</i>, <i>/layout</i>, <i>/layout-worker</i>, <i>/bpmn</i>, <i>/uml</i>, <i>/er</i>, <i>/activity</i>, <i>/sequence</i>, <i>/bpmn-xml</i>, <i>/export</i>). Here they are folded into this one, so there is nothing optional to
                import separately and no <i>/palette</i>, <i>/layout</i> or <i>/export</i> path to look for.
            </p>
            <p>
                Add standalone parts to the <i>imports</i> of the owning component, or use <i>DiagramModule</i> for the base composition. The library uses the same Angular version as the rest of Optimus UI. Install and theme setup are in
                <a routerLink="/diagram" fragment="setup-installation" class="doc-link">Setup</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ImportsEntryPointDoc {
    code = {
        typescript: `import { DiagramRoot, DiagramViewport, DiagramNodeDef, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';`
    };
}
