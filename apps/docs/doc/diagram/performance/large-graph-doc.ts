import { afterRenderEffect, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, queryDiagramSemanticPage, type DiagramRoot, type DiagramViewport } from '@openng/optimus-ui/diagram';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { DiagramModel, DiagramStore, DiagramVirtualizationOptions } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function fixture(): DiagramModel {
    let seed = 613;

    const random = () => {
        seed = (1664525 * seed + 1013904223) >>> 0;

        return seed / 4294967296;
    };

    const nodes: DiagramModel['nodes'] = Array.from({ length: 10000 }, (_, i) => ({
        id: `n${i}`,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x: (i % 100) * 220, y: Math.floor(i / 100) * 140, width: 96 + Math.round(random() * 80), height: 56 + Math.round(random() * 40) },
        rotation: i % 17 === 0 ? 8 : 0,
        ports: [],
        labels: [],
        data: { title: `Node ${i}` }
    }));

    nodes[0].bounds = { x: 0, y: 0, width: 500, height: 360 };
    nodes[0].rotation = 0;

    for (let i = 1; i <= 20; i++) {
        nodes[i].parentId = 'n0';
        nodes[i].bounds.x = 5000 + i * 220;
        nodes[i].bounds.y = 7000;
    }

    nodes[9998].bounds.x = -2000;
    nodes[9998].bounds.y = 200;
    nodes[9999].bounds.x = 4000;
    nodes[9999].bounds.y = 200;

    const connectors: DiagramModel['connectors'] = Array.from({ length: 20000 }, (_, i) => ({
        id: `e${i}`,
        type: 'straight',
        pageId: 'page',
        layerId: 'connections',
        source: { kind: 'node', nodeId: `n${i < 10000 ? i : 22}` },
        target: { kind: 'node', nodeId: `n${(i + 1) % 10000}` },
        waypoints: [],
        labels: []
    }));

    connectors[0].source = { kind: 'node', nodeId: 'n9998' };
    connectors[0].target = { kind: 'node', nodeId: 'n9999' };

    return {
        schemaVersion: 1,
        id: 'large-fixture-613',
        pages: [{ id: 'page', name: 'Large fixture' }],
        layers: [
            { id: 'connections', pageId: 'page', name: 'Connectors' },
            { id: 'layer', pageId: 'page', name: 'Nodes' }
        ],
        nodes,
        connectors
    };
}

@Component({
    selector: 'diagram-performance-large-graph-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, FormsModule, ButtonDirective, InputText, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Pan through the graph, switch between <b>Fit all</b> and <b>Local detail</b>, or jump to <b>Node 9000</b>. <b>Reveal hub</b> opens Node 22, which connects across the whole model. Search by name or ID to find any node, including
                content outside the current viewport. At detail zoom, use <b>Select</b> to move nodes and drag the resize and rotation handles, then try <b>Undo</b> and <b>Redo</b>.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [navigationOptions]="navigation">
                <div class="flex flex-col gap-4 p-4">
                    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <strong class="text-sm font-semibold">10,000 nodes · 20,000 connectors</strong>
                        <span class="text-xs text-muted-color">One model · Seed 613 · Store created in {{ buildMs }} ms</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Large graph destinations">
                        <button pButton type="button" (click)="fit(root)">Fit all</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="reveal(root, viewport, 'n100')">Local detail</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="reveal(root, viewport, 'n22')">Reveal hub</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="reveal(root, viewport, 'n9000')">Node 9000</button>
                    </div>
                    <form class="flex flex-wrap items-end gap-2" role="search" aria-label="Search the large graph" (submit)="$event.preventDefault(); find(root, viewport)">
                        <label class="grid min-w-0 flex-1 gap-1.5 text-xs font-medium" for="large-graph-node-search">
                            Find a node by name or ID
                            <input pInputText id="large-graph-node-search" name="query" class="w-full" [ngModel]="query()" (ngModelChange)="query.set($event); clearResults()" placeholder="For example, Node 9000 or n9000" />
                        </label>
                        <button pButton type="submit" severity="secondary" [outlined]="true" [disabled]="!query().trim()">Find node</button>
                    </form>
                    @if (searched()) {
                        <div class="flex flex-wrap items-center gap-2" aria-label="Node search results">
                            @for (id of matches(); track id) {
                                <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="reveal(root, viewport, id)">{{ title(id) }}</button>
                            }
                            <span class="text-xs text-muted-color" role="status">{{ searchMessage() }}</span>
                        </div>
                    }
                </div>
                <div class="relative">
                    <article *pDiagramNodeDef="let node = node" class="flex h-full min-w-0 flex-col justify-center gap-1 px-3 py-2 text-xs leading-tight">
                        <strong class="truncate font-semibold">{{ node.data?.['title'] }}</strong>
                        <span class="text-muted-color">{{ node.id }}</span>
                    </article>
                    <p-diagram-viewport #viewport="pDiagramViewport" class="min-h-[560px]! max-[600px]:min-h-[420px]!" label="10,000-node and 20,000-connector diagram" [virtualization]="options"></p-diagram-viewport>
                    <div class="absolute bottom-4 start-4 flex max-w-[calc(100%-2rem)] flex-wrap items-center gap-1 rounded-xl border border-surface bg-surface-0 p-1.5 dark:bg-surface-900" role="group" aria-label="Large graph canvas tools">
                        <button pButton type="button" size="small" severity="secondary" [text]="true" [attr.aria-pressed]="root.interaction().activeTool === 'pan'" (click)="root.session().setTool('pan')">Pan</button>
                        <button pButton type="button" size="small" severity="secondary" [text]="true" [attr.aria-pressed]="root.interaction().activeTool === 'select'" (click)="root.session().setTool('select')">Select</button>
                        <span class="mx-1 h-4 w-px bg-surface-200 dark:bg-surface-700" aria-hidden="true"></span>
                        <button pButton type="button" size="small" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out">−</button>
                        <span class="min-w-10 text-center text-xs tabular-nums" aria-label="Zoom level">{{ zoom(root) }}%</span>
                        <button pButton type="button" size="small" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in">+</button>
                        <span class="mx-1 h-4 w-px bg-surface-200 dark:bg-surface-700" aria-hidden="true"></span>
                        <button pButton type="button" size="small" severity="secondary" [text]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton type="button" size="small" severity="secondary" [text]="true" pDiagramCommand="redo">Redo</button>
                    </div>
                </div>
                <div class="flex flex-col gap-2 px-4 py-3 text-xs leading-relaxed">
                    <div class="flex flex-wrap gap-x-5 gap-y-1 tabular-nums" data-large-graph-counts>
                        <span
                            ><strong class="font-semibold">{{ mounted().nodes }}</strong> / 160 rich node views</span
                        >
                        <span
                            ><strong class="font-semibold">{{ mounted().connectors }}</strong> / 300 connector views</span
                        >
                        <span>{{ viewport.visible().overview ? 'Overview' : 'Detail' }} · {{ viewport.visible().totalNodes }} queried nodes</span>
                    </div>
                    <p class="m-0" role="status">{{ feedback() }}</p>
                </div>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The demo uses a seed-613 navigation fixture: 10,000 variable-size nodes, 20,000 straight connectors, a high-degree hub, crossing edges and twenty remote children. The complete model stays in the store. The counters show the node and
                connector components that are actually mounted, bounded at 160 and 300; aggregate SVG paths draw the remaining queried geometry. At overview zoom the rich node content gives way to the silhouettes and connections of the graph. The
                demo has simple node content and does not establish a maximum supported model size.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceLargeGraphDoc {
    readonly buildMs: number;
    readonly store: DiagramStore;
    readonly query = signal('');
    readonly matches = signal<readonly string[]>([]);
    readonly searched = signal(false);
    readonly searchMessage = signal('');
    readonly feedback = signal('Explore the whole graph or jump straight to a node.');
    readonly mounted = signal({ nodes: 0, connectors: 0 });
    readonly navigation = { minZoom: 0.01, maxZoom: 4, fitMaxZoom: 1 };
    readonly options = { maxNodes: 160, maxConnectors: 300, overviewZoom: 0.35, measureNodes: false } satisfies DiagramVirtualizationOptions;
    private readonly root = viewChild<DiagramRoot>('root');
    private readonly viewport = viewChild<DiagramViewport>('viewport');
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private initialized = false;

    private readonly prepareView = afterRenderEffect(() => {
        const root = this.root();

        if (!root || !root.interaction().size.width || !root.interaction().size.height || this.initialized) return;

        this.initialized = true;
        root.session().setTool('pan');
        root.session().fit();
    });
    private readonly countMounts = afterRenderEffect(() => {
        const viewport = this.viewport();

        if (!viewport) return;

        viewport.visible();
        const element = this.host.nativeElement;

        this.mounted.set({
            nodes: element.querySelectorAll('p-diagram-viewport p-diagram-node').length,
            connectors: element.querySelectorAll('p-diagram-viewport p-diagram-connector').length
        });
    });

    constructor() {
        const started = performance.now();
        const result = createDiagramStore(fixture());

        if (result.ok === false) throw new Error('Invalid fixture');

        this.store = result.value;
        this.buildMs = Math.round(performance.now() - started);
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }

    zoom(root: DiagramRoot): string {
        const percent = root.interaction().viewport.zoom * 100;

        return percent < 10 ? percent.toFixed(1) : percent.toFixed(0);
    }

    fit(root: DiagramRoot): void {
        root.session().focus(null);
        root.session().select([]);
        root.session().fit();
        this.feedback.set('Showing the whole graph. Zoom in or choose Local detail to inspect nodes.');
    }

    reveal(root: DiagramRoot, viewport: DiagramViewport, id: string): void {
        root.session().setTool('select');
        root.session().select([id]);
        root.session().zoomAt(1);
        root.session().focus(id);
        root.session().reveal(id);
        viewport.focus();
        this.feedback.set(id === 'n22' ? 'Node 22 is the hub, connected across the model.' : 'Showing ' + this.title(id) + ' at detail zoom.');
    }

    title(id: string): string {
        return String(this.store.getSnapshot().nodes.find((node) => node.id === id)?.data?.['title'] ?? id);
    }

    clearResults(): void {
        this.searched.set(false);
        this.matches.set([]);
    }

    find(root: DiagramRoot, viewport: DiagramViewport): void {
        const text = this.query().trim();

        if (!text) return;

        const exactId = /^n?\d+$/i.test(text) ? 'n' + Number(text.replace(/^n/i, '')) : '';
        const exactName = /^node\s+(\d+)$/i.exec(text);
        const id = exactId || (exactName ? 'n' + Number(exactName[1]) : '');
        const found = queryDiagramSemanticPage(this.store.getSnapshot(), 'page', { search: text, limit: 8 });
        const matches = id && root.session().geometry.nodes.has(id) ? [id] : found.entries.filter((entry) => entry.kind === 'node').map((entry) => entry.id);

        this.matches.set(matches);
        this.searched.set(true);
        this.searchMessage.set(matches.length ? (matches.length === 1 ? '1 matching node.' : 'Showing up to 8 matching nodes.') : 'No matching nodes. Try a name or an ID from n0 to n9999.');
        if (matches.length === 1) this.reveal(root, viewport, matches[0]);
    }
}
