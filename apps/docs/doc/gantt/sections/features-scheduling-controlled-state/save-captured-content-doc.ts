import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-controlled-state-save-captured-content-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Call <i>store.createSaveCheckpoint()</i>, save the checkpoint's model, then call <i>store.acknowledgeSave(checkpoint, hostVersion)</i> after success. Read <i>store.getPublication().dirty</i> to see whether later edits are still
                unsaved. An older response cannot regress a newer acknowledged checkpoint. Failed persistence does not replace the current model.
            </p>
            <p>
                Use explicit <i>synchronize</i> for an authoritative replacement. Supply the expected instance, synchronization counter, and context. Synchronization starts a new authority epoch, resets history, and invalidates pending work and
                checkpoints.
            </p>
            <p>
                Select <strong>Capture save</strong>. Enter a different <strong>Recoverable survey name</strong>, propose it, and accept it. Select <strong>Acknowledge captured save</strong>. The later edit stays unsaved. See
                <a [routerLink]="'/gantt/examples/field-persistence'" class="doc-link">Field persistence</a> for stale responses and paste review.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingControlledStateSaveCapturedContentDoc {}
