import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import type { DiagramModel, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramSequenceEditor } from '../core/sequence-editor';
import { diagramSequenceWarnings } from '../core/sequence-validate';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramNotationRootPart, type DiagramNotationWarning } from './ui-notation-root';

/**
 * The semantic root of the UML Sequence profile. Place it inside `p-diagram-root`: it supplies the typed `editor`, the completeness `warnings`,
 * a `status` line and a `busy` flag to the controls inside it. It does not install the notation module: create the store with
 * `createDiagramSequenceModule()`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-sequence-root',
    exportAs: 'pDiagramSequenceRoot',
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
    host: { class: 'p-diagram-sequence-root', 'data-scope': 'diagramui', 'data-part': 'sequence-root' }
})
export class DiagramSequenceRoot extends DiagramNotationRootPart<DiagramSequenceEditor> {
    protected readonly readyText = 'Sequence authoring ready.';

    protected createEditor(store: DiagramStore, session: DiagramSession): DiagramSequenceEditor {
        return new DiagramSequenceEditor(store, session);
    }

    protected collectWarnings(model: DiagramReadonly<DiagramModel>): DiagramNotationWarning[] {
        return diagramSequenceWarnings(model);
    }
}
