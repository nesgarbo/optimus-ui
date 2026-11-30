import { ChangeDetectionStrategy, Component, ErrorHandler, inject, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DiagramCommit, DiagramEditingOptions, DiagramModel, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { createDiagramBasicLibrary } from './core/libraries';
import { createDiagramStore } from './core/store';
import { createDiagramSymbolNode, createDiagramSymbolRegistry } from './core/symbols';
import { DIAGRAM_NODE_CONTEXT } from './context';
import { DiagramModule } from './diagram-module';
import { DiagramRoot } from './diagram-root';
import { DiagramViewport } from './diagram-viewport';

const model = (id = 'first-workflow'): DiagramModel => ({
    schemaVersion: 1,
    id,
    pages: [{ id: 'page', name: 'Workflow' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Steps' }],
    nodes: [
        { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Request' } },
        { id: 'review', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 300, y: 0, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Review' } }
    ],
    connectors: [{ id: 'request-review', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'review' }, waypoints: [], labels: [] }]
});

@Component({
    standalone: true,
    imports: [DiagramModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-root #root="pDiagramRoot" [navigationOptions]="{ fitMaxZoom: 1.15 }" [value]="value()" pageId="page" [editingOptions]="editing()" (commit)="commits.push($event)">
        <strong *pDiagramNodeDef="'task'; let node = node" class="node-content">{{ node.data?.['title'] }}</strong>
        <p-diagram-viewport label="First workflow" [autoFit]="true" style="display: block; width: 800px; height: 500px" />
    </p-diagram-root>`
})
class FirstDiagram {
    readonly root = viewChild.required(DiagramRoot);
    readonly viewport = viewChild.required(DiagramViewport);
    readonly value = signal<DiagramModel>(model());
    readonly editing = signal<DiagramEditingOptions>({});
    commits: DiagramCommit[] = [];
}

@Component({
    selector: 'test-card',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<em class="card">{{ context.node().data?.['title'] }} / {{ context.geometry().localBounds.width }}</em>`
})
class TestCard {
    readonly context = inject(DIAGRAM_NODE_CONTEXT);
}

@Component({
    standalone: true,
    imports: [DiagramModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-root [store]="store()" pageId="page">
        <ng-container nodeType="comp" [pDiagramNodeComponent]="card" />
        <ng-container *pDiagramNodeDef="let node = node">
            <span class="fallback">{{ node.type }}:{{ node.data?.['title'] }}</span>
        </ng-container>
        <ng-container *pDiagramNodeDef="'special'; let node = node">
            <span class="special">special {{ node.data?.['title'] }}</span>
        </ng-container>
        <p-diagram-viewport style="display: block; width: 600px; height: 400px" />
    </p-diagram-root>`
})
class Borrowing {
    readonly card = TestCard;
    readonly root = viewChild.required(DiagramRoot);
    readonly store = signal<DiagramStore>(storeOf(special()));
}

function storeOf(m: DiagramModel): DiagramStore {
    const result = createDiagramStore(m);

    if (!result.ok) throw new Error('invalid fixture');

    return result.value;
}

function special(): DiagramModel {
    const m = model('special');

    m.nodes[1] = { ...m.nodes[1], type: 'special' };
    m.nodes.push({ id: 'third', type: 'comp', pageId: 'page', layerId: 'layer', bounds: { x: 600, y: 0, width: 140, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Component' } });

    return m;
}

@Component({
    standalone: true,
    imports: [DiagramModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-root [value]="value()" pageId="page">
        <ng-container *pDiagramNodeDef="let node = node">
            <label class="title-field">Title <input pDiagramField="title" aria-label="Title" /></label>
        </ng-container>
        <ng-container *pDiagramNodePortsDef="let ports = ports">
            @for (port of ports; track port.id) {
                <button type="button" class="custom-port" [pDiagramPort]="port.id" [style.left.px]="port.position.x" [style.top.px]="port.position.y" [attr.aria-label]="'Connect ' + port.id"></button>
            }
        </ng-container>
        <p-diagram-viewport label="Fields" [autoFit]="true" style="display: block; width: 700px; height: 400px">
            <p-diagram-context-menu />
            <p-diagram-user-handle commandId="duplicate">
                <button *pDiagramUserHandleDef="let handle" type="button" class="duplicate" [disabled]="!handle.command.available" (click)="handle.execute()">Duplicate</button>
            </p-diagram-user-handle>
            <p-diagram-tooltip />
        </p-diagram-viewport>
        <button type="button" class="help" pDiagramTooltip="Duplicate the selected step">Help</button>
        <p-diagram-inspector>
            <ng-container *pDiagramInspectorDef="let inspector">
                <output class="selection-summary">{{ inspector.selectedIds.length }} selected</output>
            </ng-container>
        </p-diagram-inspector>
        <button pDiagramCommand="undo" class="undo">Undo</button>
        <button pDiagramCommand="fit" class="fit">Fit</button>
    </p-diagram-root>`
})
class Fields {
    readonly root = viewChild.required(DiagramRoot);
    readonly value = signal<DiagramModel>(withLabelAndPort());
}

function withLabelAndPort(): DiagramModel {
    const m = model('fields');

    m.nodes[0] = { ...m.nodes[0], ports: [{ id: 'out', position: { x: 180, y: 50 } }], labels: [{ id: 'name', text: 'Starts here', position: { x: 90, y: 50 }, align: 'center', verticalAlign: 'middle' }] };

    return m;
}

@Component({
    standalone: true,
    imports: [DiagramModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-root [value]="value()" pageId="page">
        <p-diagram-viewport label="Connecting" style="display: block; width: 800px; height: 500px" />
    </p-diagram-root>`
})
class Connecting {
    readonly root = viewChild.required(DiagramRoot);
    readonly value = signal(connectable());
}

function connectable(): DiagramModel {
    const m = model('connecting');

    m.connectors = [];
    m.nodes[0] = { ...m.nodes[0], ports: [{ id: 'out', position: { x: 180, y: 50 } }] };
    m.nodes[1] = { ...m.nodes[1], ports: [{ id: 'in', position: { x: 0, y: 50 } }] };

    return m;
}

@Component({
    standalone: true,
    imports: [DiagramModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-diagram-root [value]="value" pageId="page" [symbols]="symbols" [aidOptions]="{ grid: true }">
        <p-diagram-viewport label="Symbols" [autoFit]="true" [virtualization]="{ maxNodes: 10 }" style="display: block; width: 800px; height: 500px" />
    </p-diagram-root>`
})
class Symbolic {
    readonly root = viewChild.required(DiagramRoot);
    readonly symbols = createDiagramSymbolRegistry();
    readonly value: DiagramModel;

    constructor() {
        for (const symbol of createDiagramBasicLibrary().symbols) this.symbols.register(symbol);

        const m = model('symbols');
        const diamond = this.symbols.get('basic.diamond')!;

        m.connectors = [];
        m.nodes = [createDiagramSymbolNode(diamond, { id: 'decision', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 120, height: 80 } })];

        for (let i = 0; i < 60; i++)
            m.nodes.push({ id: `bulk-${i}`, type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 200 + (i % 10) * 150, y: Math.floor(i / 10) * 120, width: 100, height: 60 }, rotation: 0, ports: [], labels: [], data: { title: `Bulk ${i}` } });

        this.value = m;
    }
}

describe('Diagram runtime', () => {
    let fixture: ComponentFixture<any>;
    let errors: unknown[];

    const el = () => fixture.nativeElement as HTMLElement;
    const viewportEl = () => el().querySelector<HTMLElement>('p-diagram-viewport')!;
    const settle = async (ms = 60) => {
        for (let i = 0; i < 3; i++) {
            fixture.detectChanges();
            await fixture.whenStable();
            await new Promise((r) => setTimeout(r, ms));
        }
    };
    const clientOf = (root: DiagramRoot, world: { x: number; y: number }) => {
        const screen = root.session().worldToScreen(world);
        const rect = viewportEl().getBoundingClientRect();
        const v = viewportEl();

        return { clientX: rect.left + v.clientLeft + screen.x, clientY: rect.top + v.clientTop + screen.y };
    };
    const pointer = (type: string, at: { clientX: number; clientY: number }, init: PointerEventInit = {}) =>
        viewportEl().dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true, ...at, ...init }));
    const click = async (root: DiagramRoot, world: { x: number; y: number }) => {
        const at = clientOf(root, world);

        pointer('pointerdown', at);
        pointer('pointerup', at);
        await settle(0);
    };
    const drag = async (root: DiagramRoot, from: { x: number; y: number }, dx: number, dy: number) => {
        const a = clientOf(root, from);

        pointer('pointerdown', a);

        for (let i = 1; i <= 5; i++) pointer('pointermove', { clientX: a.clientX + (dx * i) / 5, clientY: a.clientY + (dy * i) / 5 });

        pointer('pointerup', { clientX: a.clientX + dx, clientY: a.clientY + dy });
        await settle(0);
    };

    beforeEach(async () => {
        errors = [];
        await TestBed.configureTestingModule({
            imports: [FirstDiagram, Borrowing, Fields, Symbolic, Connecting, TestCard],
            providers: [provideZonelessChangeDetection(), { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } }]
        }).compileComponents();
    });

    afterEach(() => {
        fixture?.destroy();
    });

    describe('first diagram', () => {
        let host: FirstDiagram;

        beforeEach(async () => {
            fixture = TestBed.createComponent(FirstDiagram);
            host = fixture.componentInstance;
            document.body.appendChild(fixture.nativeElement);
            await settle();
        });

        it('renders two nodes and a connector with the template content', () => {
            const nodes = el().querySelectorAll('p-diagram-node');

            expect(nodes.length).toBe(2);
            expect(el().querySelectorAll('p-diagram-connector').length).toBe(1);
            expect(el().querySelector('p-diagram-node[data-node-id="request"] .node-content')?.textContent).toBe('Request');
            expect(el().querySelector('p-diagram-node[data-node-id="review"] .node-content')?.textContent).toBe('Review');
            expect(el().querySelector('p-diagram-connector path')?.getAttribute('d')).toMatch(/^M/);
            expect(viewportEl().getAttribute('role')).toBe('region');
            expect(viewportEl().getAttribute('aria-label')).toBe('First workflow');
            expect(errors).toEqual([]);
        });

        it('places a node element at its scene geometry in the viewport', () => {
            const root = host.root();
            const node = el().querySelector<HTMLElement>('p-diagram-node[data-node-id="review"]')!;
            const rect = node.getBoundingClientRect();
            const expected = clientOf(root, { x: 300, y: 0 });
            const zoom = root.session().getSnapshot().viewport.zoom;

            expect(rect.left).toBeCloseTo(expected.clientX, 0);
            expect(rect.top).toBeCloseTo(expected.clientY, 0);
            expect(rect.width).toBeCloseTo(180 * zoom, 0);
            expect(rect.height).toBeCloseTo(100 * zoom, 0);
        });

        it('fits the diagram once after the first measurement', () => {
            const view = host.root().session().getSnapshot().viewport;

            expect(view.zoom).toBeGreaterThan(1);
            expect(view.zoom).toBeLessThanOrEqual(1.15);
        });

        it('selects a node by click and clears the selection on empty space', async () => {
            const root = host.root();

            await click(root, { x: 90, y: 50 });

            expect(root.interaction().selectedIds).toEqual(['request']);
            expect(el().querySelector('p-diagram-node[data-node-id="request"]')?.getAttribute('data-selected')).toBe('true');
            expect(el().querySelector('p-diagram-node[data-node-id="review"]')?.getAttribute('data-selected')).toBe('false');
            expect(el().querySelectorAll('[data-diagram-handle]').length).toBeGreaterThan(0);

            await click(root, { x: 240, y: 400 });

            expect(root.interaction().selectedIds).toEqual([]);
        });

        it('selects with a marquee dragged over empty space', async () => {
            const root = host.root();

            await drag(root, { x: -60, y: -40 }, 600, 220);

            expect(root.interaction().selectedIds.slice().sort()).toEqual(['request', 'request-review', 'review']);
            expect(host.commits.length).toBe(0);
        });

        it('resizes with a handle as one transaction', async () => {
            const root = host.root();

            await click(root, { x: 90, y: 50 });

            const handle = el().querySelector<HTMLElement>('[data-diagram-handle="resize-se"]')!;
            const rect = handle.getBoundingClientRect();
            const start = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };

            handle.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2, pointerType: 'mouse', button: 0, buttons: 1, bubbles: true, cancelable: true, ...start }));

            for (let i = 1; i <= 4; i++) viewportEl().dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, pointerType: 'mouse', buttons: 1, bubbles: true, ...{ clientX: start.clientX + i * 20, clientY: start.clientY + i * 10 } }));

            viewportEl().dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, pointerType: 'mouse', button: 0, bubbles: true, clientX: start.clientX + 80, clientY: start.clientY + 40 }));
            await settle(0);

            const bounds = root.store().getRecord('nodes', 'request')!.bounds;

            expect(bounds.width).toBeGreaterThan(180);
            expect(bounds.height).toBeGreaterThan(100);
            expect(host.commits.length).toBe(1);
        });

        it('moves the graph focus with the keyboard and names it for assistive technology', async () => {
            const root = host.root();

            viewportEl().focus();
            viewportEl().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            await settle(0);

            const first = root.interaction().focusedId;

            expect(first).not.toBeNull();
            expect(viewportEl().getAttribute('aria-activedescendant')).toContain(first!);

            viewportEl().dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
            await settle(0);

            expect(root.interaction().selectedIds).toEqual([first]);
        });

        it('commits one undoable transaction for a node drag', async () => {
            const root = host.root();
            const store = root.store();
            const before = store.getRecord('nodes', 'request')!.bounds.x;

            await drag(root, { x: 90, y: 50 }, 100, 0);

            const moved = store.getRecord('nodes', 'request')!.bounds.x;

            expect(moved).toBeGreaterThan(before + 20);
            expect(host.commits.length).toBe(1);
            expect(store.canUndo).toBe(true);

            expect(root.session().undo().status).toBe('committed');
            expect(store.getRecord('nodes', 'request')!.bounds.x).toBe(before);
        });

        it('blocks edits when the editor is read-only but keeps selection', async () => {
            host.editing.set({ readOnly: true });
            await settle();

            const root = host.root();

            await drag(root, { x: 90, y: 50 }, 100, 0);

            expect(host.commits.length).toBe(0);
            expect(root.store().getRecord('nodes', 'request')!.bounds.x).toBe(0);
            expect(root.interaction().selectedIds).toEqual(['request']);
            expect(el().querySelectorAll('[data-diagram-handle]').length).toBe(0);
        });

        it('keeps edits for the same value reference, reloads for a new one and ignores an invalid one', async () => {
            const root = host.root();
            const first = root.store();

            await drag(root, { x: 90, y: 50 }, 100, 0);

            const moved = first.getRecord('nodes', 'request')!.bounds.x;

            // Same reference: nothing happens.
            host.value.set(host.value());
            await settle();

            expect(root.store()).toBe(first);
            expect(root.store().getRecord('nodes', 'request')!.bounds.x).toBe(moved);

            // Invalid: reported, and the last valid diagram stays.
            host.value.set({ nope: true } as unknown as DiagramModel);
            await settle();

            expect(errors.length).toBe(1);
            expect(root.store()).toBe(first);
            expect(root.store().getRecord('nodes', 'request')!.bounds.x).toBe(moved);

            // A new reference loads a fresh store and does not emit a commit.
            const commits = host.commits.length;

            host.value.set(model());
            await settle();

            expect(root.store()).not.toBe(first);
            expect(root.store().getRecord('nodes', 'request')!.bounds.x).toBe(0);
            expect(host.commits.length).toBe(commits);
            expect(root.store().canUndo).toBe(false);
        });

        it('disposes the store it created when it is destroyed', () => {
            const store = host.root().store();

            fixture.destroy();

            const result = store.transact({ id: 'late', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'request', changes: { rotation: 10 } }] });

            expect(result.status).toBe('rejected');
        });

        it('zooms around the pointer with ctrl and the wheel, and pans with the plain wheel', async () => {
            const root = host.root();
            const before = root.session().getSnapshot().viewport;
            const at = clientOf(root, { x: 90, y: 50 });

            viewportEl().dispatchEvent(new WheelEvent('wheel', { deltaY: -200, ctrlKey: true, bubbles: true, cancelable: true, ...at }));
            await settle(0);

            const zoomed = root.session().getSnapshot().viewport;

            expect(zoomed.zoom).toBeGreaterThan(before.zoom);

            viewportEl().dispatchEvent(new WheelEvent('wheel', { deltaY: 50, bubbles: true, cancelable: true, ...at }));
            await settle(0);

            const panned = root.session().getSnapshot().viewport;

            expect(panned.zoom).toBe(zoomed.zoom);
            expect(panned.y).toBeLessThan(zoomed.y);
        });

        it('deletes the selection with the Delete key', async () => {
            const root = host.root();

            await click(root, { x: 90, y: 50 });
            viewportEl().focus();
            viewportEl().dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
            await settle(0);

            expect(root.store().getRecord('nodes', 'request')).toBeUndefined();
            expect(root.store().getRecord('connectors', 'request-review')).toBeUndefined();
            expect(el().querySelectorAll('p-diagram-node').length).toBe(1);

            viewportEl().dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
            await settle(0);

            expect(root.store().getRecord('nodes', 'request')).toBeDefined();
        });

        it('fits again with Home', async () => {
            const root = host.root();
            const fitted = { ...root.session().getSnapshot().viewport };

            root.session().panBy(120, 40);
            await settle(0);

            expect(root.session().getSnapshot().viewport.x).not.toBe(fitted.x);

            viewportEl().focus();
            viewportEl().dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
            await settle(0);

            const after = root.session().getSnapshot().viewport;

            expect(after.x).toBeCloseTo(fitted.x, 3);
            expect(after.zoom).toBeCloseTo(fitted.zoom, 6);
        });

        it('announces and names what it draws', () => {
            expect(el().querySelector('p-diagram-node[data-node-id="request"]')?.getAttribute('aria-label')).toBe('Request');
            expect(el().querySelector('p-diagram-connector svg')?.getAttribute('aria-label')).toBe('Connection from Request to Review');
            expect(viewportEl().getAttribute('aria-describedby')).toBeTruthy();
            expect(el().querySelector('[aria-live="polite"]')).not.toBeNull();
        });

        it('hands the export source back as an opaque stable handle', () => {
            const viewport = host.viewport();

            expect(viewport.exportSource()).toBe(viewport.exportSource());
            expect(Object.keys(viewport.exportSource())).toEqual([]);
        });
    });

    describe('borrowed store and template definitions', () => {
        let host: Borrowing;

        beforeEach(async () => {
            fixture = TestBed.createComponent(Borrowing);
            host = fixture.componentInstance;
            document.body.appendChild(fixture.nativeElement);
            await settle();
        });

        it('uses a type-specific definition over the fallback', () => {
            expect(el().querySelector('p-diagram-node[data-node-id="request"] .fallback')?.textContent).toBe('task:Request');
            expect(el().querySelector('p-diagram-node[data-node-id="review"] .special')?.textContent).toBe('special Review');
            expect(el().querySelector('p-diagram-node[data-node-id="review"] .fallback')).toBeNull();
        });

        it('creates a registered component in the node injector', () => {
            expect(el().querySelector('p-diagram-node[data-node-id="third"] .card')?.textContent).toBe('Component / 140');
        });

        it('does not dispose a borrowed store', () => {
            const store = host.store();

            expect(host.root().store()).toBe(store);

            fixture.destroy();

            const result = store.transact({ id: 'still-alive', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'request', changes: { rotation: 10 } }] });

            expect(result.status).toBe('committed');
            store.dispose();
        });

        it('swaps between borrowed stores and keeps both alive', async () => {
            const first = host.store();
            const next = storeOf(model('other'));

            host.store.set(next);
            await settle();

            expect(host.root().store()).toBe(next);
            expect(first.transact({ id: 'alive', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'request', changes: { rotation: 5 } }] }).status).toBe('committed');

            fixture.destroy();
            first.dispose();
            next.dispose();
        });
    });

    describe('native fields, labels and ports', () => {
        let host: Fields;

        beforeEach(async () => {
            fixture = TestBed.createComponent(Fields);
            host = fixture.componentInstance;
            document.body.appendChild(fixture.nativeElement);
            await settle();
        });

        it('edits a saved field as one undoable edit and cancels a draft with Escape', async () => {
            const root = host.root();
            const input = el().querySelector<HTMLInputElement>('p-diagram-node[data-node-id="request"] input')!;

            expect(input.value).toBe('Request');

            input.focus();
            input.value = 'Renamed';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            await settle(0);

            expect(root.store().getRecord('nodes', 'request')!.data?.['title']).toBe('Renamed');

            input.value = 'Discarded';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            await settle(0);

            expect(input.value).toBe('Renamed');
            expect(root.store().getRecord('nodes', 'request')!.data?.['title']).toBe('Renamed');

            root.session().undo();
            await settle(0);

            expect(input.value).toBe('Request');
        });

        it('draws the saved labels and edits one inline', async () => {
            const root = host.root();
            const label = () => el().querySelector<HTMLElement>('p-diagram-label[data-label-id="name"]')!;

            expect(label().textContent).toContain('Starts here');

            root.session().selectLabel('request', 'name');
            label().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            await settle(10);

            const editor = label().querySelector<HTMLTextAreaElement>('textarea')!;

            expect(editor).not.toBeNull();

            editor.value = 'Begins here';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            await settle(10);

            expect(root.store().getRecord('nodes', 'request')!.labels[0].text).toBe('Begins here');
            expect(label().querySelector('textarea')).toBeNull();
        });

        it('replaces the built-in port with a custom control that is measured', async () => {
            const port = el().querySelector<HTMLElement>('p-diagram-node[data-node-id="request"] .custom-port')!;

            expect(port.getAttribute('data-diagram-port')).toBe('out');
            expect(port.getAttribute('data-connection-port')).toBe('out');
            expect(el().querySelector('p-diagram-node[data-node-id="request"] button.p-diagram-port')).toBeNull();
            expect(el().querySelector('p-diagram-node[data-node-id="review"] button.p-diagram-port')).toBeNull();
        });

        it('runs a command from a button and reports why it is unavailable', async () => {
            const undo = el().querySelector<HTMLButtonElement>('button.undo')!;

            expect(undo.disabled).toBe(true);
            expect(undo.getAttribute('aria-disabled')).toBe('true');

            host.root()
                .session()
                .edit({ kind: 'move', delta: { x: 10, y: 0 } }, ['request']);
            await settle(0);

            expect(undo.disabled).toBe(false);

            undo.click();
            await settle(0);

            expect(host.root().store().getRecord('nodes', 'request')!.bounds.x).toBe(0);

            host.root().session().panBy(200, 100);

            const before = host.root().session().getSnapshot().viewport;

            el().querySelector<HTMLButtonElement>('button.fit')!.click();
            await settle(0);

            expect(host.root().session().getSnapshot().viewport).not.toEqual(before);
        });

        it('shows the tooltip of a trigger on hover and describes the trigger while it is open', async () => {
            const help = el().querySelector<HTMLElement>('button.help')!;

            help.dispatchEvent(new MouseEvent('mouseenter'));
            await settle(0);

            const tip = document.querySelector<HTMLElement>('[role="tooltip"]');

            expect(tip?.textContent?.trim()).toBe('Duplicate the selected step');
            expect(help.getAttribute('aria-describedby')).toBe(tip?.id);

            help.dispatchEvent(new MouseEvent('mouseleave'));
            await settle(0);

            expect(el().querySelector('[role="tooltip"]')).toBeNull();
            expect(help.getAttribute('aria-describedby')).toBeNull();
        });

        it('shows a user handle over the selected node and the selection in the inspector', async () => {
            const root = host.root();

            expect(el().querySelector('button.duplicate')).toBeNull();
            expect(el().querySelector('.selection-summary')?.textContent).toBe('0 selected');

            await click(root, { x: 90, y: 20 });

            const handle = el().querySelector<HTMLButtonElement>('button.duplicate')!;

            expect(handle).not.toBeNull();
            expect(el().querySelector('.selection-summary')?.textContent).toBe('1 selected');

            handle.click();
            await settle(0);

            expect(root.store().getSnapshot().nodes.length).toBe(3);
        });

        it('opens the context menu with a right click and runs a command', async () => {
            const root = host.root();
            const at = clientOf(root, { x: 90, y: 50 });

            viewportEl().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, ...at }));
            await settle(0);

            const items = el().querySelectorAll<HTMLElement>('[role="menuitem"]');

            expect(root.interaction().selectedIds).toEqual(['request']);
            expect(items.length).toBeGreaterThan(3);

            [...items].find((i) => i.textContent?.trim() === 'Delete')!.click();
            await settle(0);

            expect(root.store().getRecord('nodes', 'request')).toBeUndefined();
            expect(el().querySelector('[role="menu"]')).toBeNull();
        });
    });

    describe('symbols and large graphs', () => {
        let host: Symbolic;

        beforeEach(async () => {
            fixture = TestBed.createComponent(Symbolic);
            host = fixture.componentInstance;
            document.body.appendChild(fixture.nativeElement);
            await settle();
        });

        it('paints a symbol node with its artwork and the grid behind', () => {
            const node = el().querySelector<HTMLElement>('p-diagram-node[data-node-id="decision"]')!;

            expect(node.querySelectorAll('.p-diagram-node-symbol path').length).toBe(1);
            expect(node.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 120 80');
            expect(el().querySelector('.p-diagram-aids pattern')).not.toBeNull();
        });

        it('mounts only the rich views within the budget and draws the rest as aggregate geometry', async () => {
            const viewport = el().querySelector('p-diagram-viewport') as HTMLElement;

            expect(host.root().scene()!.nodes.length).toBe(61);
            expect(el().querySelectorAll('p-diagram-node').length).toBeLessThanOrEqual(10);
            expect(el().querySelectorAll('.p-diagram-aggregate-node').length).toBeGreaterThan(0);
            expect(viewport).not.toBeNull();

            // Zooming in far enough shows the node in detail again.
            host.root().session().select(['bulk-0']);
            host.root().session().focus('bulk-0');
            await settle(0);

            expect(el().querySelector('p-diagram-node[data-node-id="bulk-0"]')).not.toBeNull();
        });
    });

    describe('connecting', () => {
        let host: Connecting;

        beforeEach(async () => {
            fixture = TestBed.createComponent(Connecting);
            host = fixture.componentInstance;
            document.body.appendChild(fixture.nativeElement);
            await settle();
        });

        it('drags from a port to another node and creates one connector', async () => {
            const root = host.root();

            await click(root, { x: 90, y: 50 });

            const port = el().querySelector<HTMLElement>('p-diagram-node[data-node-id="request"] button.p-diagram-port')!;

            expect(port.getAttribute('data-connection-port')).toBe('out');

            const rect = port.getBoundingClientRect();
            const start = { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
            const end = clientOf(root, { x: 390, y: 50 });
            const init = { pointerId: 3, pointerType: 'mouse', buttons: 1, bubbles: true, cancelable: true };

            port.dispatchEvent(new PointerEvent('pointerdown', { ...init, button: 0, ...start }));

            for (let i = 1; i <= 5; i++) viewportEl().dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: start.clientX + ((end.clientX - start.clientX) * i) / 5, clientY: start.clientY + ((end.clientY - start.clientY) * i) / 5 }));

            await settle(0);

            expect(el().querySelector('[data-connection-preview]')).not.toBeNull();

            viewportEl().dispatchEvent(new PointerEvent('pointerup', { ...init, buttons: 0, button: 0, ...end }));
            await settle(0);

            const connectors = root.store().getSnapshot().connectors;

            expect(connectors.length).toBe(1);
            expect(connectors[0].source).toMatchObject({ nodeId: 'request', portId: 'out' });
            expect(connectors[0].target).toMatchObject({ nodeId: 'review' });
            expect(el().querySelector('[data-connection-preview]')).toBeNull();
        });
    });
});
