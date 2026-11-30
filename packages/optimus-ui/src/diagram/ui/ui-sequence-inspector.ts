import { ChangeDetectionStrategy, Component, Directive, forwardRef, ViewEncapsulation } from '@angular/core';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramSequenceInspectorModel } from './ui-sequence-model';
import { DiagramSequenceExecutionUI, DiagramSequenceFragmentUI, DiagramSequenceIdentityUI, DiagramSequenceMessageUI, DiagramSequenceStatusUI, DiagramSequenceTransferUI } from './ui-sequence-parts';

/** The shape of the shared Sequence inspector scope. */
export type DiagramSequenceInspector = DiagramSequenceInspectorModel;

/**
 * A shared inspector scope for independently placed Sequence controls: put it on any element and place the identity, message, execution,
 * fragment, transfer and status parts inside it.
 * @group Directives
 */
@Directive({
    selector: '[pDiagramSequenceInspectorHost]',
    exportAs: 'pDiagramSequenceInspectorHost',
    standalone: true,
    providers: [{ provide: DiagramSequenceInspectorModel, useExisting: forwardRef(() => DiagramSequenceInspectorHost) }]
})
export class DiagramSequenceInspectorHost extends DiagramSequenceInspectorModel {}

/**
 * The complete Sequence inspector: an editable form for the selected participant, message, occurrence, execution, fragment or operand,
 * composed from the independently placeable sections. Place it inside `p-diagram-sequence-root` and bind `entityId` to the first selected
 * record. A section only shows for the kind of record it edits, and every edit goes through the editor of the root.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-inspector-ui',
    exportAs: 'pDiagramSequenceInspectorUI',
    standalone: true,
    imports: [DiagramSequenceIdentityUI, DiagramSequenceMessageUI, DiagramSequenceExecutionUI, DiagramSequenceFragmentUI, DiagramSequenceTransferUI, DiagramSequenceStatusUI],
    template: `
        <div class="p-diagram-inspector-body">
            @if (!data()) {
                <p class="p-diagram-hint">Select a Sequence participant, message or execution.</p>
            }
            <p-diagram-sequence-identity-ui />
            <p-diagram-sequence-message-ui />
            <p-diagram-sequence-execution-ui />
            <p-diagram-sequence-fragment-ui />
            <p-diagram-sequence-transfer-ui />
        </div>
        <p-diagram-sequence-status-ui />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DiagramSequenceInspectorModel, useExisting: forwardRef(() => DiagramSequenceInspectorUI) }],
    host: { class: 'p-diagram-inspector-ui p-diagram-sequence-inspector-ui', 'data-scope': 'diagramui', 'data-part': 'sequence-inspector' }
})
export class DiagramSequenceInspectorUI extends DiagramSequenceInspectorModel {}
