import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, DiagramPersistenceController } from '@openng/optimus-ui/diagram';
import type { DiagramDataRequestContext, DiagramModel, DiagramPersistenceState } from '@openng/optimus-ui/types/diagram';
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
        connectors: []
    };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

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
    selector: 'diagram-save-and-load-checkpoint-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Edit, start Save, then edit again during the delay. The saved checkpoint revision stays visible and the newer edits stay dirty. Use the <i>Failure and retry scenario</i>: fail a save, edit, then retry to see the original checkpoint
                saved again.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Application save and load controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Local storage">
                        <span class="control-heading basis-full font-semibold">Local storage</span><button pButton class="demo-action" type="button" (click)="save()">Save checkpoint</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="load()">Load saved checkpoint</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="persistence.cancel()">Cancel operation</button>
                    </div>
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Model edit">
                        <span class="control-heading basis-full font-semibold">Model edit</span><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="edit()">Edit title</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Failure and retry scenario">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Failure and retry scenario</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Failure and retry scenario">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="fail()">Fail next save</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="persistence.retry()">Retry original operation</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Edit, start Save, then edit again while it waits. Storage receives the original bytes; newer edits stay dirty. Fail a save, edit again, then Retry: it still saves the failed checkpoint. Start Load and edit or Cancel to prevent the
                    old result replacing newer work.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Application save and load canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>The example uses explicit local in-memory storage with a delay of 1.4 seconds in the provider. This abbreviated integration assumes your <i>store</i> and your <i>applicationStorage</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The saver receives the immutable serialized checkpoint bytes. Resolve its Promise only when your application has durably stored those <b>exact bytes</b>. Success lets the controller call <i>store.acknowledgeSave(checkpoint)</i>.
                <i>remoteAcknowledged</i> reports the provider success separately from whether the local acknowledgement was still eligible.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Store member</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>createSaveCheckpoint()</i></td>
                            <td>
                                An immutable <i>{{ '{' }} revision, model {{ '}' }}</i> tied to this store.
                            </td>
                        </tr>
                        <tr>
                            <td><i>acknowledgeSave(checkpoint)</i></td>
                            <td>Returns whether this store accepts the checkpoint. It rejects a foreign or older checkpoint and an unavailable store.</td>
                        </tr>
                        <tr>
                            <td><i>acknowledgedSaveRevision</i></td>
                            <td>The revision of the last accepted save checkpoint, which is not necessarily the current revision.</td>
                        </tr>
                        <tr>
                            <td><i>isDirty</i></td>
                            <td>Whether the current model content differs from the acknowledged saved content.</td>
                        </tr>
                        <tr>
                            <td><i>revision</i></td>
                            <td>The current committed revision, independent of the checkpoint revision.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Edits made during a Save can commit normally, and saving the earlier checkpoint does not mark the newer content clean. <i>retry()</i> repeats the last operation explicitly: a save retry reuses its
                <b>original bytes and checkpoint</b> and gets a new request ID. To save the newer edits, call <i>save()</i> again. A failed save never acknowledges newer content, even if remote storage changed before its Promise rejected.
            </p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadCheckpointDoc {
    store = createStore();
    persistence = new DiagramPersistenceController(this.store);
    readonly state = signal<DiagramPersistenceState>(this.persistence.state);
    readonly tick = signal(0);
    readonly feedback = signal('');
    readonly savedText = signal('');
    readonly storedRevision = signal<number | undefined>(undefined);
    readonly failNext = signal(false);
    private sequence = 0;
    private disposeOwned: () => void = () => {};

    code = {
        typescript: `import { DiagramPersistenceController } from '@openng/optimus-ui/diagram';

const persistence = new DiagramPersistenceController(store);
await persistence.save(async (text, { revision, requestId, signal }) => {
    await applicationStorage.save({ text, revision, requestId, signal });
});`
    };

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = [this.persistence.subscribe((state) => this.state.set(state)), this.store.subscribeTransactions(() => this.tick.update((n) => n + 1))];

        this.disposeOwned = () => {
            remove.forEach((fn) => fn());
            this.persistence.dispose();
            this.store.dispose();
        };
    }

    edit(): void {
        this.store.transact({ id: 'title-' + ++this.sequence, origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'review', changes: { data: { title: 'Account edit ' + this.sequence } } }] });
    }

    readonly saver = async (text: string, context: DiagramDataRequestContext): Promise<void> => {
        await wait(context);

        if (this.failNext()) {
            this.failNext.set(false);
            throw new Error('Local storage failed before writing.');
        }

        this.savedText.set(text);
        this.storedRevision.set(context.revision);
    };

    readonly loader = async (context: DiagramDataRequestContext): Promise<string> => {
        const text = this.savedText();

        await wait(context);
        if (!text) throw new Error('Save a checkpoint first.');

        return text;
    };

    save(): void {
        void this.persistence.save(this.saver);
    }

    fail(): void {
        this.failNext.set(true);
        this.save();
    }

    load(): void {
        void this.persistence.load(this.loader);
    }

    summary(): string {
        this.tick();
        const state = this.state();

        return (
            state.status +
            ' · current revision ' +
            this.store.revision +
            ' · checkpoint ' +
            (state.checkpointRevision ?? 'none') +
            ' · stored revision ' +
            (this.storedRevision() ?? 'none') +
            ' · ' +
            (this.store.isDirty ? 'newer edits remain dirty' : 'clean') +
            ' · ' +
            (state.diagnostics[0]?.message ?? 'Local storage responds after 1.4 seconds.')
        );
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.persistence = new DiagramPersistenceController(this.store);
        this.state.set(this.persistence.state);
        this.tick.set(0);
        this.savedText.set('');
        this.storedRevision.set(undefined);
        this.failNext.set(false);
        this.feedback.set('');
        this.sequence = 0;
        this.start();
    }
}
