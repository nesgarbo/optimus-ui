import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import type { DiagramModel, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramErEditor } from '../core/er-editor';
import { diagramErWarnings } from '../core/er-validate';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramNotationRootPart, type DiagramNotationWarning } from './ui-notation-root';

/**
 * The semantic root of the ER profile. Place it inside `p-diagram-root`, around the viewport and the controls that edit the entities:
 * it supplies the typed `editor`, the completeness `warnings`, a `status` line and the `busy` flag. Install `createDiagramErModule()` in
 * the store; the root does not install it.
 * @group Components
 */
@Component({
    selector: 'p-diagram-er-root',
    exportAs: 'pDiagramErRoot',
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
    host: { class: 'p-diagram-notation-root p-diagram-er-root', 'data-scope': 'diagramui', 'data-part': 'er-root' }
})
export class DiagramErRoot extends DiagramNotationRootPart<DiagramErEditor> {
    protected readonly readyText = 'ER authoring ready.';

    protected createEditor(store: DiagramStore, session: DiagramSession): DiagramErEditor {
        return new DiagramErEditor(store, session);
    }

    protected collectWarnings(model: DiagramReadonly<DiagramModel>): DiagramNotationWarning[] {
        return diagramErWarnings(model);
    }
}
