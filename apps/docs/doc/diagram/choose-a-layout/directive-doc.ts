import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-choose-a-layout-directive-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import <i>DiagramLayout</i> and a provider from <i>@openng/optimus-ui/diagram</i>. Apply the directive to <i>p-diagram-root</i> with <b>[diagramLayout]</b> for the options and <i>[provider]</i> for the provider instance. It is
                exported as <i>diagramLayout</i>. <i>DiagramModule</i> supplies the root, the node templates and the viewport separately.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Run is explicit: mounting the directive never arranges the graph. The default executor is cooperative main-thread work, and installing the directive does not create a worker. The layout execution page shows an explicit
                application-owned worker with a fallback. The first hierarchical example also shows the optional settings part, <i>p-diagram-layout-settings-ui</i>.
            </p>
        </app-docsectiontext>
    `
})
export class ChooseALayoutDirectiveDoc {
    code = {
        typescript: `import { DiagramLayout, DiagramModule, layeredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';

readonly layeredDiagramLayout = layeredDiagramLayout;
readonly options: DiagramLayoutOptions = { direction: 'right' };`,
        html: `<p-diagram-root #layout="diagramLayout" [store]="store" pageId="page" [diagramLayout]="options" [provider]="layeredDiagramLayout">
    <button type="button" (click)="layout.run()">Run layout</button>
    <p-diagram-viewport label="Layout canvas" />
</p-diagram-root>`
    };
}
