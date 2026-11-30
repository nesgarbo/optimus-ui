import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramDataController, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramDataMapping, DiagramDataState, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'accounts-example',
        pages: [{ id: 'page', name: 'Accounts' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
        nodes: [{ id: 'local-note', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 40, y: 230, width: 180, height: 70 }, rotation: 0, ports: [], labels: [], data: { title: 'Local note' } }],
        connectors: []
    };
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

@Component({
    selector: 'diagram-data-binding-flat-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Select Ada, drag her card, then refresh the names. Her Diagram ID, her local position and the selection stay as they were, because the refresh updates the same record. The local note is not part of the binding, so it is never touched.
            </p>
            <p>
                The <i>id</i> callback of the mapping returns a business ID, not a Diagram record ID. Numeric <i>1</i> and string <i>'1'</i> are different identities, as the demo shows. Use a stable key from your application, never an array index or
                a display name.
            </p>
            <p>
                Read the allocated ID with <i>binding.recordId(1)</i>; it returns <i>undefined</i> before the first allocation. The optional second argument is <i>node</i> (default), <i>edge</i> or <i>hierarchy</i>. An ID stays reserved when its
                record is removed and added again during the life of the controller. The tag at <i>extensions.primeuiData</i> seeds a new controller, while the reservations of deleted records do not survive disposal. Read a tag with
                <i>diagramDataIdentity(record)</i> and never guess it from the generated ID.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Flat binding controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Flat binding actions">
                        <button pButton class="demo-action" type="button" (click)="refresh()">Refresh names</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="select(root)">Select Ada</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Drag Ada, then refresh names. Her generated ID, local position and surviving selection stay stable. Numeric 1 and string 1 are separate business identities. The local note is outside the binding.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ title(node) }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Flat binding canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataBindingFlatDoc {
    store = createStore();
    binding = new DiagramDataController(this.store, mapping);
    readonly state = signal<DiagramDataState>(this.binding.state);
    readonly tick = signal(0);
    private disposeOwned: () => void = () => {};
    private generation = 0;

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

    refresh(): void {
        this.generation++;
        this.binding.refresh({ nodes: initial.map((row) => ({ ...row, name: row.name + ' ' + this.generation })) });
    }

    select(root: DiagramRoot): void {
        const id = this.binding.recordId(1);

        if (id) {
            root.session().select([id]);
            root.session().focus(id);
        }
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();

        return this.state().status + ' · numeric 1: ' + this.binding.recordId(1) + ' · string 1: ' + this.binding.recordId('1') + ' · revision ' + this.store.revision + ' · selection ' + root.interaction().selectedIds.length;
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.binding = new DiagramDataController(this.store, mapping);
        this.state.set(this.binding.state);
        this.tick.set(0);
        this.generation = 0;
        this.start();
    }
}
