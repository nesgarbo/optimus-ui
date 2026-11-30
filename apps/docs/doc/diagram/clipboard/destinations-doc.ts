import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'accounts-example',
        pages: [
            { id: 'page', name: 'Accounts' },
            { id: 'destination', name: 'Destination' }
        ],
        layers: [
            { id: 'layer', pageId: 'page', name: 'Main' },
            { id: 'destination-layer', pageId: 'destination', name: 'Copies' }
        ],
        nodes: [
            { id: 'review', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 40, y: 60, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Review account' } },
            { id: 'approve', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 330, y: 160, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve account' } },
            { id: 'copy-container', pageId: 'destination', layerId: 'destination-layer', type: 'group', container: {}, bounds: { x: 40, y: 40, width: 560, height: 260 }, rotation: 0, ports: [], labels: [], data: { title: 'Destination container' } }
        ],
        connectors: [{ id: 'flow', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: 'review' }, target: { kind: 'node', nodeId: 'approve' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-clipboard-destinations-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Capture both cards, then paste on the source page or into the destination container. Two page sessions share one store, and the <b>destination session</b> performs its own paste, so its page geometry and policy apply. Paste again to
                allocate fresh IDs each time.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page" [connectionOptions]="options()">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Clipboard destinations controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Capture and paste">
                        <span class="control-heading basis-full font-semibold">Capture and paste</span><button pButton class="demo-action" type="button" (click)="capture(root)">Capture both cards</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!capturedText()" (click)="paste(root)">Paste on source page</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!capturedText()" (click)="paste(destination, true)">Paste into destination</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Dangling endpoint scenario">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Dangling endpoint scenario</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Dangling endpoint scenario">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="capture(root, true)">Capture dangling endpoint</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="allowDangling()" (click)="allowDangling.set(!allowDangling())">Toggle dangling policy</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    This is an explicit capture/pasteText example, with its own visible application buffer. It is not a fallback when system clipboard access fails. Repeat paste to allocate fresh IDs. For a dangling example, capture Review plus its
                    connector, then compare rejected and explicitly allowed pastes.
                </p>
                <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" *pDiagramNodeDef="let node = node" [class.container-title]="!!node.container" [class.node-title]="!node.container">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Clipboard destinations canvas" [autoFit]="true" />
            </p-diagram-root>
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #destination="pDiagramRoot" [store]="store" pageId="destination" [connectionOptions]="options()">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0"><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit destination</button></div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Destination page: pasted roots belong to the container; child positions are converted from page-world to parent-local coordinates.</p>
                <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" *pDiagramNodeDef="let node = node" [class.container-title]="!!node.container" [class.node-title]="!node.container">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Destination page canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The example exposes an application buffer on purpose, through <i>capture()</i> and <i>pasteText()</i>. It is an explicit semantic example, never a recovery path after the system clipboard is denied. The call below assumes a valid
                captured fragment and the session mounted on the destination page.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>DiagramPasteTarget</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pageId</i>, <i>layerId</i></td>
                            <td>Required existing IDs. The page matches the receiving session, and the layer belongs to that page and is editable.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>Optional destination container on that page and layer; it must be eligible for containment. Omitted means page-root ownership.</td>
                        </tr>
                        <tr>
                            <td><i>offset</i></td>
                            <td>
                                Optional translation in destination page-world units. The default is <i>{{ '{' }} x: 24, y: 24 {{ '}' }}</i
                                >.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Captured root geometry is source page-world geometry. Paste applies the offset and then converts the roots into the destination parent frame, while internal child coordinates stay local. Waypoints, Bézier controls and label frames
                follow the transformation, and runtime measurement and routing caches are not copied. Duplicate keeps the parent and the layer of each source root and applies its optional offset.
            </p>
            <p>
                New IDs are allocated for nodes, connectors, ports, labels and phases, and the parent, endpoint, lane and phase references are remapped together. Internal page links point to the remapped destination content, and external links become
                inert provenance. An active <i>extensions.primeuiData</i> binding identity becomes <i>primeuiClipboard</i> provenance: a paste never calls a binding writer and never claims an existing business identity. Other safe application payload
                and extension content survives. Bind the local copy explicitly if your application needs a new business record.
            </p>
        </app-docsectiontext>
    `
})
export class ClipboardDestinationsDoc {
    store = createStore();
    readonly tick = signal(0);
    readonly capturedText = signal('');
    readonly captureDescription = signal('No fragment captured.');
    readonly feedback = signal('Capture both cards first.');
    readonly allowDangling = signal(false);
    readonly options = computed(() => ({ allowDangling: this.allowDangling() }));
    private disposeOwned: () => void = () => {};

    code = {
        typescript: `session.clipboard.pasteText(captured.text, {
    pageId: 'destination',
    layerId: 'destination-layer',
    parentId: 'copy-container',
    offset: { x: 40, y: 40 }
});`
    };

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = this.store.subscribeTransactions(() => this.tick.update((n) => n + 1));

        this.disposeOwned = () => {
            remove();
            this.store.dispose();
        };
    }

    capture(root: DiagramRoot, dangling = false): void {
        const captured = root.session().clipboard.capture(dangling ? ['review', 'flow'] : ['review', 'approve']);

        if (captured.ok) {
            this.capturedText.set(captured.text);
            this.captureDescription.set(dangling ? 'Explicit fragment: Review and a connector with an external endpoint.' : 'Explicit fragment: both cards and their internal connection.');
        } else this.feedback.set(captured.diagnostics[0]?.message ?? 'Capture failed.');
    }

    paste(root: DiagramRoot, destination = false): void {
        const result = root
            .session()
            .clipboard.pasteText(this.capturedText(), destination ? { pageId: 'destination', layerId: 'destination-layer', parentId: 'copy-container', offset: { x: 40, y: 40 } } : { pageId: 'page', layerId: 'layer', offset: { x: 24, y: 24 } });

        this.feedback.set(result.diagnostics[0]?.message ?? result.status);
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();

        return this.feedback() + ' · ' + this.captureDescription() + ' · total nodes ' + this.store.getSnapshot().nodes.length + ' · dangling ' + (this.allowDangling() ? 'allowed explicitly' : 'rejected by default');
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.capturedText.set('');
        this.captureDescription.set('No fragment captured.');
        this.feedback.set('Capture both cards first.');
        this.allowDangling.set(false);
        this.start();
    }
}
