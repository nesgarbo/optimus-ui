import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-troubleshooting-async-and-output-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Symptom</th>
                            <th>Recovery</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A candidate preview is visible but the current store is unchanged</td>
                            <td>The preview is detached: accept it explicitly and resolve any approval and controlled-store proposal.</td>
                        </tr>
                        <tr>
                            <td>An import replaced the page set</td>
                            <td>Keep the page ID of the root valid and recreate the controllers that are bound to the page or the session after the ownership changes.</td>
                        </tr>
                        <tr>
                            <td>A late file or provider completion arrives</td>
                            <td>Observe the abort signal and the ticket ownership, ignore superseded results and release the callbacks.</td>
                        </tr>
                        <tr>
                            <td>A save resolved but the model is still dirty</td>
                            <td>The acknowledgement covers the checkpoint that was captured. Later edits remain unsaved.</td>
                        </tr>
                        <tr>
                            <td>The output misses custom HTML</td>
                            <td>Select the rendered viewport with <i>source</i>: detached calls need portable adapters.</td>
                        </tr>
                        <tr>
                            <td>A rooted output control has no unique source</td>
                            <td>Mount one viewport that the root owns directly, or bind <i>source</i> explicitly.</td>
                        </tr>
                        <tr>
                            <td>The export color scheme fails</td>
                            <td>Check the required CSS and provider conditions and the resources. Application bindings keep their captured values.</td>
                        </tr>
                        <tr>
                            <td>A transparent JPEG fails</td>
                            <td>Supply an opaque background or use PNG.</td>
                        </tr>
                        <tr>
                            <td>A large raster plan is rejected</td>
                            <td>Review the dimension, pixel, memory and tile limits, and use bounded tile consumption where it fits.</td>
                        </tr>
                        <tr>
                            <td>Print is prepared but no print dialog opens</td>
                            <td>Invoke the browser print action after readiness: the preparation is separate from printing.</td>
                        </tr>
                        <tr>
                            <td>A worker falls back or fails</td>
                            <td>Check the deployed worker URL and the content security policy, that the factory returns a fresh dedicated worker, and the transport version, the timeout and the fallback result.</td>
                        </tr>
                        <tr>
                            <td>The export includes fidelity warnings</td>
                            <td>Review the approximation or loss before you share it: a success is not universal format fidelity.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Use the <i>cancel()</i> and <i>dispose()</i> of the operation and the owned unsubscribe functions when you replace or tear down an owner. Revoke the object URLs of direct output and close the prepared print models. See
                <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a>.
            </p>
            <p>
                For problems of timing, mounting and resources, record the model, the browser, the viewport and the steps that reproduce the issue, and use <a routerLink="/diagram" fragment="performance-usage" class="doc-link">Performance</a> to
                choose the workload and the view settings to investigate.
            </p>
        </app-docsectiontext>
    `
})
export class TroubleshootingAsyncAndOutputDoc {}
