import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import { Textarea } from '@openng/optimus-ui/textarea';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'accounts-example',
        pages: [{ id: 'page', name: 'Accounts' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
        nodes: [
            { id: 'review', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 40, y: 60, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Review account' } },
            { id: 'approve', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 330, y: 160, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve account' } }
        ],
        connectors: [{ id: 'flow', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: 'review' }, target: { kind: 'node', nodeId: 'approve' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-clipboard-transport-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, Textarea, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select both cards. Focus the canvas to use the native Ctrl/Cmd+C, X or V keys, or press the Copy, Cut and Paste buttons. Use <i>Try denied cut</i> to see a transport error that deletes nothing, and compare with the native text field,
                which keeps its own clipboard and IME ownership.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Clipboard transport controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Clipboard transfer">
                        <span class="control-heading basis-full font-semibold">Clipboard transfer</span><button pButton class="demo-action" type="button" (click)="select(root)">Select both cards</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="run(root, 'copy')">Copy</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="run(root, 'cut')">Cut</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="run(root, 'paste')">Paste</button>
                    </div>
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Local copy">
                        <span class="control-heading basis-full font-semibold">Local copy</span><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="duplicate(root)">Duplicate</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Transport failure scenario">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Transport failure scenario</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Transport failure scenario">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="deny(root)">Try denied cut</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Focus the canvas for native Copy/Cut/Paste, or use the buttons for the browser Clipboard API. Permission errors appear below. Try denied cut keeps the selected graph. Duplicate remaps locally without clipboard transport. The
                    textarea keeps native clipboard and IME ownership.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Clipboard transport canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                <label class="field px-4 pt-3 pb-4 grid gap-1 min-w-0 max-w-full text-sm leading-normal"
                    >Native text field<textarea class="w-full min-h-24 resize-y" pTextarea aria-label="Native clipboard text">Copy and paste this text without changing the diagram.</textarea>
                </label>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Native browser clipboard events use the focused viewport. Inputs, textareas, contenteditable regions, selected text and composing input keep clipboard ownership. The C, X and V keys do not also run an editor command: the native
                clipboard event is the only path.
            </p>
            <p>
                The viewport wires the toolbar and context-menu actions to <i>navigator.clipboard</i> when it exists. <i>session.clipboard.run('copy' | 'cut' | 'paste', transport?, target?)</i> returns a Promise of the clipboard state. An explicit
                application transport implements the asynchronous <i>write(text, context)</i> and <i>read(context)</i>, where the context holds the request ID, the revision and a portable advisory cancellation signal. Without an argument,
                <i>run</i> uses the configured transport.
            </p>
            <p>An unsupported transport and a permission denial are both visible diagnostics: <b>there is no silent internal clipboard fallback</b>. Duplicate is a separate local operation and never claims to have written the system clipboard.</p>
            <p>
                Cut deletes only after a successful write, and it checks again that the selection is still current. The toolbar cut waits for the write Promise. A native event counts <i>setData</i> as acceptance, because browsers report no later
                acknowledgement for it. A failed or stale write cannot delete the selected graph, and a committed cut removes the owned and incident content as one Undo unit.
            </p>
            <p>
                A write can reach external storage before it is cancelled: <i>cancel()</i> stops the local work but cannot undo that write. A stale read cannot paste over newer work. Show <i>state.diagnostics</i> next to the action instead of
                claiming that a failed transport populated the clipboard.
            </p>
        </app-docsectiontext>
    `
})
export class ClipboardTransportDoc {
    store = createStore();
    readonly tick = signal(0);
    readonly feedback = signal('Select both cards, then Copy.');
    private disposeOwned: () => void = () => {};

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

    select(root: DiagramRoot): void {
        root.session().select(['review', 'approve']);
    }

    async run(root: DiagramRoot, kind: 'copy' | 'cut' | 'paste'): Promise<void> {
        const state = await root.session().clipboard.run(kind);

        this.feedback.set(state.diagnostics[0]?.message ?? state.status);
    }

    async deny(root: DiagramRoot): Promise<void> {
        this.select(root);
        const state = await root.session().clipboard.run('cut', {
            write: async () => {
                throw new Error('Application transport permission denied.');
            },
            read: async () => {
                throw new Error('Application transport permission denied.');
            }
        });

        this.feedback.set(state.diagnostics[0]?.message ?? state.status);
    }

    duplicate(root: DiagramRoot): void {
        const state = root.session().clipboard.duplicate(root.interaction().selectedIds);

        this.feedback.set(state.diagnostics[0]?.message ?? state.status);
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();
        const state = root.session().clipboard.getSnapshot();

        return state.status + ' · ' + this.store.getSnapshot().nodes.length + ' committed nodes · ' + (state.diagnostics[0]?.message ?? this.feedback());
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.feedback.set('Select both cards, then Copy.');
        this.start();
    }
}
