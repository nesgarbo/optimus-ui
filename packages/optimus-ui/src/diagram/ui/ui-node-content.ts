import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';

/**
 * Presentation of the content of a node: projects `[diagramNodeHeader]`, `[diagramNodeBody]` and `[diagramNodeFooter]`. Unmarked content
 * also enters the body. It provides no node behavior; native fields inside it need the runtime node view.
 * @group Components
 */
@Component({
    selector: 'p-diagram-node-content-ui',
    exportAs: 'pDiagramNodeContentUI',
    standalone: true,
    template: `
        <div class="p-diagram-node-content-ui-header"><ng-content select="[diagramNodeHeader]" /></div>
        <div class="p-diagram-node-content-ui-body"><ng-content select="[diagramNodeBody]" /><ng-content /></div>
        <div class="p-diagram-node-content-ui-footer"><ng-content select="[diagramNodeFooter]" /></div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-node-content-ui', 'data-scope': 'diagramui', 'data-part': 'node-content', '[attr.data-align]': 'align()' }
})
export class DiagramNodeContentUI extends DiagramUIPart {
    /**
     * Alignment of the header, body and footer.
     * @group Props
     */
    readonly align = input<'center' | 'start'>('center');
}
