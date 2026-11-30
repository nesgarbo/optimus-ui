import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-rotate-cancel-undo-and-permissions-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Press Escape while dragging to discard the preview without adding a history entry. Pointer cancellation, lost capture and window blur also cancel unfinished gestures. An accepted release commits one Undo operation. Choose
                <b>Undo</b> to restore both positions and rotations; current permissions still apply to replay.
            </p>
            <p>
                <i>editingOptions</i> defaults to <i>&#123;&#125;</i>. Root read-only, <i>rotate: false</i>, a locked record, ancestor or layer, invalid geometry, a pending proposal or another preview owner can make rotation unavailable. Ask
                <i>session.availability(command, ids)</i> for the current reason instead of inferring it from selection count. Rotating several records succeeds atomically or is rejected as a whole.
            </p>
            <p>
                Reset restores the original model, angle field, history, selection and initial fitted view. Native numeric inputs keep their keyboard behavior. Mouse and keyboard are the authored paths; touch, pen and assistive-technology behavior
                still require device-specific verification.
            </p>
        </app-docsectiontext>
    `
})
export class RotateCancelUndoAndPermissionsDoc {}
