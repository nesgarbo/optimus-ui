import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pan-and-zoom-start-with-a-readable-detail-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>For a large drawing in a narrow canvas, opt in to one-time detail framing:</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This fragment belongs inside the root from the usage example. Widths up to the threshold frame the visible target; wider measurements use Fit all. The runtime waits for a nonzero viewport and the target. It respects prior host or user
                camera changes and initializes once per session. Edits, themes and resizes do not reset the camera. Replacing the Store or page allows the new session to initialize. Viewports under one root share the session, camera and measured
                viewport size; the first eligible viewport initializes the camera. Use independent roots for independent sizes and navigation. Content updates and unchanged measurements do not resize the session or cancel active gestures.
            </p>
            <p>
                <i>view.frame(id, options?)</i> and <i>session.frame(id, options?)</i> explicitly frame a visible node or connector without changing selection or history. Options default to <i>minZoom: 0.9</i> and <i>padding: 16</i>. Navigation
                limits and scroll bounds apply; an oversized target may be partly outside the canvas. Hidden/missing targets, zero-size viewports or invalid options return false. Keep pan, zoom and Fit all reachable. Without <i>initialFrame</i>,
                existing <i>autoFit</i> behavior is unchanged.
            </p>
        </app-docsectiontext>
    `
})
export class PanAndZoomStartWithAReadableDetailDoc {
    code = {
        html: `<p-diagram-viewport #view="pDiagramViewport" [initialFrame]="{ targetId: 'request', detailBelowWidth: 600, minZoom: 0.9, padding: 16 }" />
<button type="button" (click)="root.session().select(['request']); view.frame('request')">Inspect request</button>
<button type="button" pDiagramCommand="fit">Fit all</button>`
    };
}
