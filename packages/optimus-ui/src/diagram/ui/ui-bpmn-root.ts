import { ChangeDetectionStrategy, Component, computed, ViewEncapsulation, type Signal } from '@angular/core';
import type { DiagramBpmnFlow, DiagramBpmnNode, DiagramBpmnWarning, DiagramDiagnostic, DiagramModel, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramBpmnEditor } from '../core/bpmn-editor';
import { inspectDiagramBpmn } from '../core/bpmn-validate';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramNotationRootPart, type DiagramNotationWarning } from './ui-notation-root';

/**
 * The semantic root of the BPMN profile. Place it inside `p-diagram-root`, around the viewport and the controls that edit the process: it
 * supplies the typed `editor`, the model `review` (errors and completeness warnings), a `status` line and the `busy` flag. Install
 * `createDiagramBpmnModule()` in the store; the root does not install it.
 * @group Components
 */
@Component({
    selector: 'p-diagram-bpmn-root',
    exportAs: 'pDiagramBpmnRoot',
    standalone: true,
    template: `
        <ng-content />
        @if (showDefaultStatus()) {
            <div class="p-diagram-notation-status" role="status">{{ summary() }}</div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-notation-root p-diagram-bpmn-root', 'data-scope': 'diagramui', 'data-part': 'bpmn-root' }
})
export class DiagramBpmnRoot extends DiagramNotationRootPart<DiagramBpmnEditor> {
    protected readonly readyText = 'BPMN authoring ready.';

    /** The errors guard integrity, the warnings describe valid unfinished work. */
    readonly review: Signal<{ errors: readonly DiagramDiagnostic[]; warnings: DiagramBpmnWarning[] }> = computed(() => inspectDiagramBpmn(this.diagram.model()));

    protected createEditor(store: DiagramStore, session: DiagramSession): DiagramBpmnEditor {
        return new DiagramBpmnEditor(store, session);
    }

    protected collectWarnings(model: DiagramReadonly<DiagramModel>): DiagramNotationWarning[] {
        return inspectDiagramBpmn(model).warnings;
    }

    /** Replaces the complete semantic value of a node. */
    updateNode(id: string, data: DiagramBpmnNode): void {
        this.run((e) => e.updateNode(id, data));
    }

    /** Replaces the complete semantic value of a flow. */
    updateFlow(id: string, data: DiagramBpmnFlow): void {
        this.run((e) => e.updateFlow(id, data));
    }

    /** Creates a flow through the connection controller. */
    connect(id: string, source: string, target: string, data: DiagramBpmnFlow): void {
        this.run((e) => e.connect(id, source, target, data));
    }

    /** Moves one end of a flow to another node. */
    reconnect(id: string, end: 'source' | 'target', nodeId: string): void {
        this.run((e) => e.reconnect(id, end, nodeId));
    }
}
