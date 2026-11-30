import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import type { DiagramModel, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramUmlEditor } from '../core/uml-editor';
import { diagramUmlWarnings } from '../core/uml-validate';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramNotationRootPart, type DiagramNotationWarning } from './ui-notation-root';

/**
 * The semantic root of the UML Class profile. Place it inside `p-diagram-root`, around the viewport and the controls that edit the classes:
 * it supplies the typed `editor`, the completeness `warnings`, a `status` line and the `busy` flag. Install `createDiagramUmlModule()` in
 * the store; the root does not install it.
 * @group Components
 */
@Component({
    selector: 'p-diagram-uml-root',
    exportAs: 'pDiagramUmlRoot',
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
    host: { class: 'p-diagram-notation-root p-diagram-uml-root', 'data-scope': 'diagramui', 'data-part': 'uml-root' }
})
export class DiagramUmlRoot extends DiagramNotationRootPart<DiagramUmlEditor> {
    protected readonly readyText = 'UML class authoring ready.';

    protected createEditor(store: DiagramStore, session: DiagramSession): DiagramUmlEditor {
        return new DiagramUmlEditor(store, session);
    }

    protected collectWarnings(model: DiagramReadonly<DiagramModel>): DiagramNotationWarning[] {
        return diagramUmlWarnings(model);
    }
}
