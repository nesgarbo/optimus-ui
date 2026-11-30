import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-selection-cancellation-and-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A pointer gesture previews its operation. Escape, pointer cancellation, lost capture or window blur cancels the unfinished gesture and restores its starting selection state. Selection itself is independent of model history. Read-only
                and editing constraints may prevent an edit while still allowing selection.
            </p>
            <p>
                Blank-space mouse dragging starts a marquee after the drag threshold. Blank-space touch dragging pans the viewport; it is not the mouse marquee workflow. The examples are authored for mouse and keyboard. Touch, pen and
                assistive-technology behavior remain device-specific verification work.
            </p>
        </app-docsectiontext>
    `
})
export class SelectionCancellationAndLimitsDoc {}
