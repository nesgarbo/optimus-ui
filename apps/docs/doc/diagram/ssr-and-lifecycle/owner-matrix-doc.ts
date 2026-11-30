import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ssr-and-lifecycle-owner-matrix-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Resource</th>
                            <th>Owner and release path</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Root-owned store from <i>[value]</i></td>
                            <td>Root. It releases the session and the consumers before it disposes the store, on reload and on destruction.</td>
                        </tr>
                        <tr>
                            <td>Helper-owned store</td>
                            <td>The injection owner of <i>injectDiagramStore</i>. <i>DestroyRef</i> disposes the exact instance.</td>
                        </tr>
                        <tr>
                            <td>Application store supplied through <i>[store]</i></td>
                            <td>Host. Call <i>dispose()</i> after the dependent views and controllers release it.</td>
                        </tr>
                        <tr>
                            <td>Root session</td>
                            <td>Root. It replaces and disposes the session when the store or the page changes, and on destroy.</td>
                        </tr>
                        <tr>
                            <td>Manually created session</td>
                            <td>Caller. Call <i>dispose()</i> before its store.</td>
                        </tr>
                        <tr>
                            <td>Store, session and controller observers</td>
                            <td>Caller. Keep the unsubscribe functions the subscriptions return.</td>
                        </tr>
                        <tr>
                            <td>Root measurement observers and node registrations</td>
                            <td>Mounted Angular owners, on teardown and on reconciliation of the records.</td>
                        </tr>
                        <tr>
                            <td>Layout controller and execution</td>
                            <td>The <i>diagramLayout</i> directive or your controller. Cancel stale work and dispose it at teardown.</td>
                        </tr>
                        <tr>
                            <td>Worker executor job</td>
                            <td>The executor. It terminates its dedicated worker and releases its listeners and timer on completion, cancellation and failure.</td>
                        </tr>
                        <tr>
                            <td>Persistence and import controllers</td>
                            <td>Host or wrapper. <i>cancel()</i> superseded operations and <i>dispose()</i> at teardown.</td>
                        </tr>
                        <tr>
                            <td>Object URLs of the SVG and raster output controls</td>
                            <td>The control. It releases the downloads and the timers it owns.</td>
                        </tr>
                        <tr>
                            <td>URLs you create from direct core output</td>
                            <td>Application. Call <i>URL.revokeObjectURL()</i> when they are no longer needed.</td>
                        </tr>
                        <tr>
                            <td>Prepared print document</td>
                            <td>Caller or control. <i>close()</i> releases the frame and its resources.</td>
                        </tr>
                        <tr>
                            <td>Symbol and command registrations</td>
                            <td>Caller or root. Keep the functions that remove a registration and release the registry with its owner.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>DiagramRoot</i> never disposes a supplied <i>[store]</i>. <i>injectDiagramStore(initialModel)</i> can own one store in a component or service that is a common owner. It reads the initial model once, and a call outside an injection
                context fails before any store is allocated. Keep its owner alive until all consumers detach. Several roots can share one store: each root has its own page-bound session and interaction state, so dispose the shared store only when its
                last owner releases it. Use instance-local wording, registries and overlays for independent roots.
            </p>
        </app-docsectiontext>
    `
})
export class SsrAndLifecycleOwnerMatrixDoc {}
