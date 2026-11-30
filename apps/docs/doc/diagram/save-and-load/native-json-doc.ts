import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, DiagramPersistenceController, serializeDiagramModel } from '@openng/optimus-ui/diagram';
import { Textarea } from '@openng/optimus-ui/textarea';
import type { DiagramModel, DiagramPersistenceState } from '@openng/optimus-ui/types/diagram';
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

@Component({
    selector: 'diagram-save-and-load-native-json-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Textarea, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Export the current model, edit its title, then import the captured text. Try the invalid import: the existing model and its history stay unchanged.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Native JSON controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Native JSON actions">
                        <button pButton class="demo-action" type="button" (click)="export()">Export native JSON</button><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="edit()">Edit title</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="import()">Import text</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="invalid()">Try invalid import</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Export the current schema-1 model, edit the title, then import the captured text. Invalid import leaves the model and history unchanged. The textarea is an application-owned interchange field.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Native JSON canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
                <label class="field px-4 pt-3 pb-4 grid gap-1 min-w-0 max-w-full text-sm leading-normal"
                    >Serialized model JSON<textarea class="w-full min-h-24 resize-y" pTextarea [ngModel]="text()" (ngModelChange)="text.set($event)" aria-label="Serialized model JSON"></textarea>
                </label>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>serializeDiagramModel(model)</i> returns a validated JSON result and <i>deserializeDiagramModel(text)</i> returns a validated model result without committing it. Check <i>ok</i> before you read <i>value</i>, because a failure
                carries <i>diagnostics</i>. Call <i>persistence.import(text)</i> on your existing controller to validate the text and submit the whole replacement as one transaction with the import origin. Undo can reverse a committed import, and on
                a controlled store the import waits for host acceptance instead. Native JSON never serializes sessions, renderer code or history stacks.
            </p>
            <p>
                The native <b>schemaVersion remains 1</b>. Unsupported native versions, malformed JSON, invalid references and invalid geometry fail atomically. Native data and extensions must be inert JSON: they never run stored markup or callbacks.
                Exporting text alone does not acknowledge a durable save.
            </p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadNativeJsonDoc {
    store = createStore();
    persistence = new DiagramPersistenceController(this.store);
    readonly state = signal<DiagramPersistenceState>(this.persistence.state);
    readonly tick = signal(0);
    readonly feedback = signal('');
    readonly text = signal('');
    private sequence = 0;
    private disposeOwned: () => void = () => {};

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

    export(): void {
        const result = serializeDiagramModel(this.store.getSnapshot());

        if (result.ok === false) this.feedback.set(result.diagnostics[0]?.message ?? 'Export failed.');
        else {
            this.text.set(result.value);
            this.feedback.set('Native JSON exported. Export alone does not acknowledge a durable save.');
        }
    }

    import(): void {
        this.persistence.import(this.text());
        this.feedback.set('');
    }

    invalid(): void {
        this.text.set('{"schemaVersion":99}');
        this.import();
    }

    summary(): string {
        this.tick();

        return (
            this.state().status + ' · revision ' + this.store.revision + ' · ' + (this.store.isDirty ? 'dirty' : 'clean') + ' · ' + (this.state().diagnostics[0]?.message ?? (this.feedback() || 'Export, edit, then import the captured native JSON.'))
        );
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.persistence = new DiagramPersistenceController(this.store);
        this.state.set(this.persistence.state);
        this.tick.set(0);
        this.text.set('');
        this.feedback.set('');
        this.sequence = 0;
        this.start();
    }
}
