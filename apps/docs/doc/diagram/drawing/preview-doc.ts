import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-drawing-preview-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The portable drawing editor exposes <i>begin</i>, <i>update</i>, <i>finish</i>, <i>cancel</i>, <i>availability</i> and <i>getSnapshot</i>. A custom gesture owner uses the transaction ID returned by <i>begin</i> as its token. The
                preview is transient state and never touches the store. <i>finish</i> validates again and creates one transaction. Escape, a lost pointer capture or a blur cancels the unfinished gesture of the viewport.
            </p>
            <p>
                The drawing state reports idle, preview, pending, committed, cancelled or rejected, with a reason. It is not a saved node list. After an accepted commit, Undo removes the created node under the current policy. Reset remounts the
                example, restores the original model and history and resets its local controls. Native selects and text fields keep their keyboard behavior. For host-owned proposal handling see the controlled state guide.
            </p>
        </app-docsectiontext>
    `
})
export class DrawingPreviewDoc {}
