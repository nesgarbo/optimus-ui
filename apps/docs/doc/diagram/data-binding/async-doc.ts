import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramDataController, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramDataMapping, DiagramDataRequestContext, DiagramDataState, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

function createStore() {
    const model: DiagramModel = { schemaVersion: 1, id: 'accounts-example', pages: [{ id: 'page', name: 'Accounts' }], layers: [{ id: 'layer', pageId: 'page', name: 'Main' }], nodes: [], connectors: [] };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

interface Account {
    id: string | number;
    name: string;
    x: number;
    y: number;
}
const initial: Account[] = [
    { id: 1, name: 'Ada', x: 40, y: 60 },
    { id: '1', name: 'Lin', x: 330, y: 160 }
];
const mapping: DiagramDataMapping<Account> = {
    namespace: 'accounts',
    pageId: 'page',
    layerId: 'layer',
    id: (row) => row.id,
    node: (row) => ({ type: 'card', bounds: { x: row.x, y: row.y, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { name: row.name } })
};

function wait(context: DiagramDataRequestContext): Promise<void> {
    return new Promise((resolve, reject) => {
        const finish = () => {
            context.signal.removeEventListener('abort', abort);
            resolve();
        };

        const timer = setTimeout(finish, 1400);

        const abort = () => {
            clearTimeout(timer);
            context.signal.removeEventListener('abort', abort);
            reject(new Error('Local provider cancelled.'));
        };

        context.signal.addEventListener('abort', abort);
        if (context.signal.aborted) abort();
    });
}

@Component({
    selector: 'diagram-data-binding-async-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The loader of this demo is local and waits 1.4 seconds; there is no server. Open <b>Failure and stale scenarios</b> to make a load fail and retry it, or to start a load and then edit Ada or cancel while it waits. The status line names
                the outcome of each case.
            </p>
            <p>
                <i>load(loader)</i> calls your loader with <i>&#123; requestId, revision, signal &#125;</i> and expects a promise of <i>&#123; nodes, edges? &#125;</i>. <i>retryLoad()</i> calls the last loader again, and answers with an error when
                there is none. A newer request supersedes the previous one. A model commit, an editing preview or a host proposal invalidates a waiting result. <i>cancel()</i> settles the local work at once, even if the provider ignores the
                cancellation.
            </p>
            <p>
                The portable signal has <i>aborted</i>, <i>addEventListener('abort', listener)</i> and <i>removeEventListener</i>; it is not a DOM <i>AbortSignal</i>. The demo removes its listener and its timer when it settles. With a real transport,
                forward the abort to your own transport controller and remove the listener in <i>finally</i>. The provider owns the validation of responses, the authentication, the cancellation and the service errors.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Application loader controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Application load">
                        <span class="control-heading basis-full font-semibold">Application load</span>
                        <button pButton class="demo-action" type="button" (click)="load()">Load accounts</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="binding.cancel()">Cancel load</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Failure and stale scenarios">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Failure and stale scenarios</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Failure and stale scenarios">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="fail()">Fail next load</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="binding.retryLoad()">Retry load</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="edit(root)">Edit while loading</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Start a load, then cancel it or edit Ada while it waits. Cancelled and stale results cannot replace the newer model. Fail next load returns an error once; Retry load calls the same application loader again.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ title(node) }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Application loader canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataBindingAsyncDoc {
    store = createStore();
    binding = new DiagramDataController(this.store, mapping);
    readonly state = signal<DiagramDataState>(this.binding.state);
    readonly tick = signal(0);
    readonly failNext = signal(false);
    private generation = 0;
    private disposeOwned: () => void = () => {};

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = [this.binding.subscribe((state) => this.state.set(state)), this.store.subscribeTransactions(() => this.tick.update((n) => n + 1))];

        this.binding.refresh({ nodes: initial });

        this.disposeOwned = () => {
            remove.forEach((fn) => fn());
            this.binding.dispose();
            this.store.dispose();
        };
    }

    title(node: DiagramReadonly<DiagramNodeRecord>): string {
        const value = node.data?.['accounts'];

        return value && typeof value === 'object' && 'name' in value ? String(value.name ?? '') : String(node.data?.['title'] ?? 'Local note');
    }

    readonly loader = async (context: DiagramDataRequestContext) => {
        await wait(context);

        if (this.failNext()) {
            this.failNext.set(false);
            throw new Error('Local account load failed. Retry the load.');
        }

        return { nodes: initial.map((row) => ({ ...row, name: row.name + ' loaded ' + ++this.generation })) };
    };

    load(): void {
        void this.binding.load(this.loader);
    }

    fail(): void {
        this.failNext.set(true);
        this.load();
    }

    edit(root: DiagramRoot): void {
        const id = this.binding.recordId(1);

        if (id) root.session().edit({ kind: 'move', delta: { x: 15, y: 0 } }, [id]);
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();

        return this.state().status + ' · ' + (this.state().message ?? 'Local provider returns a full account snapshot after 1.4 seconds.') + ' · revision ' + this.store.revision;
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.binding = new DiagramDataController(this.store, mapping);
        this.state.set(this.binding.state);
        this.tick.set(0);
        this.failNext.set(false);
        this.generation = 0;
        this.start();
    }
}
