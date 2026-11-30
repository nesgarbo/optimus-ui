import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-drag-and-drop-cancel-or-undo-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Press Escape during a pointer drag to discard its preview. Pointer cancellation, lost capture and window blur also cancel an unfinished gesture. Cancellation adds no model history entry. Release an accepted gesture, then choose
                <b>Undo</b> to restore its previous geometry. Current policy can block history replay.
            </p>
            <p>
                Reset restores the example's model, numeric values, history, selection and initial fitted view. Native numeric inputs retain their own keyboard behavior. Mouse and keyboard are the authored paths here; touch, pen and
                assistive-technology behavior remain subject to device-specific verification.
            </p>
        </app-docsectiontext>
    `
})
export class DragAndDropCancelOrUndoDoc {}
