import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-search-and-reveal-composition-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramExplorerUI</i> is part of the editor parts of the library. Place <i>p-diagram-explorer-ui</i> under a root and pass the viewport as its required <i>canvas</i>. The explorer reads the semantic graph of the root and reveals
                through that viewport, so the results stay available beyond the node views that are currently mounted.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SearchAndRevealCompositionDoc {
    code = {
        typescript: `import { DiagramExplorerUI } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-explorer-ui [canvas]="canvas" />
    <p-diagram-viewport #canvas="pDiagramViewport" label="Searchable workflow" style="height: 24rem">
        <!-- Optional viewport overlays -->
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
