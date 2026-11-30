import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import type { DiagramModel, DiagramReadonly, DiagramSession, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramActivityEditor } from '../core/activity-editor';
import { diagramActivityWarnings } from '../core/activity-validate';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramNotationRootPart, type DiagramNotationWarning } from './ui-notation-root';

/**
 * The semantic root of the Activity profile. Place it inside `p-diagram-root`, around the viewport and the controls that edit the
 * Activity: it supplies the typed `editor`, the completeness `warnings`, a `status` line and the `busy` flag. Install
 * `createDiagramActivityModule()` in the store; the root does not install it.
 * @group Components
 */
@Component({
    selector: 'p-diagram-activity-root',
    exportAs: 'pDiagramActivityRoot',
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
    host: { class: 'p-diagram-notation-root p-diagram-activity-root', 'data-scope': 'diagramui', 'data-part': 'activity-root' }
})
export class DiagramActivityRoot extends DiagramNotationRootPart<DiagramActivityEditor> {
    protected readonly readyText = 'Activity authoring ready.';

    protected createEditor(store: DiagramStore, session: DiagramSession): DiagramActivityEditor {
        return new DiagramActivityEditor(store, session);
    }

    protected collectWarnings(model: DiagramReadonly<DiagramModel>): DiagramNotationWarning[] {
        return diagramActivityWarnings(model);
    }
}
