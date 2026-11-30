import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramDataController, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramDataMapping, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

function createStore() {
    const model: DiagramModel = { schemaVersion: 1, id: 'accounts-example', pages: [{ id: 'page', name: 'Accounts' }], layers: [{ id: 'layer', pageId: 'page', name: 'Main' }], nodes: [], connectors: [] };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

interface TeamRow {
    id: string;
    name: string;
    x: number;
    y: number;
    parent?: string;
    children?: TeamRow[];
}
interface LinkRow {
    id: string;
    from: string;
    to: string;
}
const treeMapping: DiagramDataMapping<TeamRow> = {
    namespace: 'teams',
    pageId: 'page',
    layerId: 'layer',
    id: (row) => row.id,
    children: (row) => row.children ?? [],
    hierarchy: 'containment',
    node: (row) => ({ type: 'card', ...(row.children ? { container: {} } : {}), bounds: { x: row.x, y: row.y, width: row.children ? 240 : 140, height: row.children ? 170 : 60 }, rotation: 0, ports: [], labels: [], data: { name: row.name } })
};
const graphMapping: DiagramDataMapping<TeamRow, LinkRow> = {
    namespace: 'relations',
    pageId: 'page',
    layerId: 'layer',
    id: (row) => row.id,
    parentId: (row) => row.parent ?? null,
    hierarchy: 'connectors',
    node: (row) => ({ type: 'card', bounds: { x: row.x, y: row.y, width: 140, height: 60 }, rotation: 0, ports: [], labels: [], data: { name: row.name } }),
    nodeFields: ['bounds'],
    edges: { id: (row) => row.id, source: (row) => row.from, target: (row) => row.to, connector: () => ({ type: 'straight', waypoints: [], labels: [] }) }
};

@Component({
    selector: 'diagram-data-binding-hierarchy-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Move Ada between the two containers. Her <b>local coordinates stay the same</b> and her place in the world follows the new parent. A source refresh therefore behaves differently from an editor reparent, which keeps the world
                placement. The lower graph uses flat parent IDs to create hierarchy connectors, plus an independent return relationship that comes from <i>source.edges</i>; the bounds of its nodes are owned by the source.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Hierarchy and relationships controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Hierarchy and relationships actions">
                        <button pButton class="demo-action" type="button" (click)="reparent()">Reparent Ada</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="localMove(root)">Move Ada locally</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="sourceMove()">Move source-owned Owner</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Nested children create real containers. Reparent Ada: her local coordinates stay the same and her world placement changes. The bottom graph uses flat parent IDs to create hierarchy edges plus an independent return relationship.
                    Owner bounds are source-owned.
                </p>
                <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" *pDiagramNodeDef="let node = node" [class.container-title]="!!node.container" [class.node-title]="!node.container">{{ title(node) }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Hierarchy and relationships canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataBindingHierarchyDoc {
    store = createStore();
    tree = new DiagramDataController(this.store, treeMapping);
    graph = new DiagramDataController(this.store, graphMapping);
    readonly tick = signal(0);
    readonly feedback = signal('');
    readonly moved = signal(false);
    private sequence = 0;
    private disposeOwned: () => void = () => {};

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = this.store.subscribeTransactions(() => this.tick.update((n) => n + 1));

        this.refresh();

        this.disposeOwned = () => {
            remove();
            this.tree.dispose();
            this.graph.dispose();
            this.store.dispose();
        };
    }

    refresh(): void {
        const child: TeamRow = { id: 'ada', name: 'Ada (local 20,50)', x: 20, y: 50 };
        const state = this.tree.refresh({
            nodes: [
                { id: 'east', name: 'East team', x: 30, y: 30, children: this.moved() ? [] : [child] },
                { id: 'west', name: 'West team', x: 310, y: 30, children: this.moved() ? [child] : [] }
            ]
        });

        this.graph.refresh({
            nodes: [
                { id: 'owner', name: 'Owner', x: 60, y: 250 },
                { id: 'reviewer', name: 'Reviewer', x: 340, y: 250, parent: 'owner' }
            ],
            edges: [{ id: 'reports-back', from: 'reviewer', to: 'owner' }]
        });
        this.feedback.set(state.message ?? state.status);
    }

    reparent(): void {
        this.moved.update((value) => !value);
        this.refresh();
    }

    localMove(root: DiagramRoot): void {
        const id = this.tree.recordId('ada');

        if (id) root.session().edit({ kind: 'move', delta: { x: 10, y: 0 } }, [id]);
    }

    sourceMove(): void {
        this.sequence++;

        const state = this.graph.refresh({
            nodes: [
                { id: 'owner', name: 'Owner', x: 60 + this.sequence * 10, y: 250 },
                { id: 'reviewer', name: 'Reviewer', x: 340, y: 250, parent: 'owner' }
            ],
            edges: [{ id: 'reports-back', from: 'reviewer', to: 'owner' }]
        });

        this.feedback.set(state.message ?? state.status);
    }

    title(node: DiagramReadonly<DiagramNodeRecord>): string {
        const value = node.data?.['teams'] ?? node.data?.['relations'];

        return value && typeof value === 'object' && 'name' in value ? String(value.name ?? '') : '';
    }

    summary(): string {
        this.tick();
        const id = this.tree.recordId('ada');
        const child = id ? this.store.getRecord('nodes', id) : undefined;

        return this.feedback() + ' · Ada local x ' + child?.bounds.x + ' · parent ' + child?.parentId + ' · ' + this.store.getSnapshot().connectors.length + ' relationship connectors';
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tree = new DiagramDataController(this.store, treeMapping);
        this.graph = new DiagramDataController(this.store, graphMapping);
        this.tick.set(0);
        this.moved.set(false);
        this.feedback.set('');
        this.sequence = 0;
        this.start();
    }
}
