import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-virtualization-details-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Viewport member</th>
                            <th>Default and limits</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>overscan</i></td>
                            <td>160 CSS pixels, normalized to nonnegative</td>
                            <td>Expands the visible query bounds after the conversion through the zoom.</td>
                        </tr>
                        <tr>
                            <td><i>hysteresis</i></td>
                            <td>96 CSS pixels, normalized to nonnegative</td>
                            <td>Adds reusable query coverage so that the mounted set does not flicker.</td>
                        </tr>
                        <tr>
                            <td><i>maxNodes</i></td>
                            <td>160; finite values are floored and clamped to 4 to 1,000</td>
                            <td>Rich node budget.</td>
                        </tr>
                        <tr>
                            <td><i>maxConnectors</i></td>
                            <td>300; finite values are floored and clamped to 4 to 2,000</td>
                            <td>Rich connector budget.</td>
                        </tr>
                        <tr>
                            <td><i>overviewZoom</i></td>
                            <td>0.35</td>
                            <td>Rich detail yields to aggregate geometry below this zoom, except for pinned entities.</td>
                        </tr>
                        <tr>
                            <td><i>measureNodes</i></td>
                            <td>false</td>
                            <td>Measures the content of the mounted custom nodes when it is enabled.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Options that are not finite numbers fall back to their defaults. These budgets are implementation bounds and not a promise of a frame rate or of constant work. The aggregate path data still grows with the queried geometry. A visible
                parent or hub does not force all its children or neighbors to mount.
            </p>
            <p>
                The focus, a native editor and the active gesture can pin up to three entities, within the budgets. An offscreen focus can keep its rich view, while a bulk selection alone does not. <i>session.focus(id)</i> and
                <i>session.reveal(id)</i> are different calls: reveal changes the view, then <i>viewport.focus()</i> gives the canvas the native focus. Hidden and collapsed records still follow the visibility and ownership rules, and pinning never
                exposes a record that is hidden.
            </p>
            <p>
                A title saved through <i>pDiagramField</i> persists in the model and in the normal history, while a local draft can vanish when its rich view unmounts. A measurement changes the effective geometry, the visibility and the routes
                without replacing the authored bounds of the model, and explicitly supplied measurements take precedence. Use <i>measurements.invalidate(ids?)</i> of the root for changed external content, fonts or themes, and
                <i>geometry.invalidate(ids)</i> of the session to refresh the geometry.
            </p>
            <p>
                Reset disposes the owned store and remounts the viewport, which clears its resolver, the history, the focus and selection and the relevant options. Input devices, assistive technology and server rendering need qualification for your
                application and the platforms you support.
            </p>
        </app-docsectiontext>
    `
})
export class VirtualizationDetailsDoc {}
