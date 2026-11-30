import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { LABELLED_NODE_OUTPUT } from '@/doc/diagram/shared/labelled-node-output';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramIdentity, DiagramModule, createDiagramExportScene, createDiagramStore, renderDiagramRaster } from '@openng/optimus-ui/diagram';
import type { DiagramExportDiagnostic, DiagramModel } from '@openng/optimus-ui/types/diagram';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'image-document',
    pages: [{ id: 'page', name: 'Review' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [
        {
            id: 'review',
            type: 'rectangle',
            pageId: 'page',
            layerId: 'layer',
            bounds: { x: 40, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'caption', text: 'Review order', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        }
    ],
    connectors: []
};

@Component({
    selector: 'diagram-export-tile-stream-doc',
    standalone: true,
    imports: [DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, FormsModule, ButtonDirective, ToggleSwitch, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The page is 640 x 360 world units and is rendered in 128-pixel tiles. The application awaits each consumer drain, releases the old object URL and keeps only the last preview; it deliberately saves no whole image. Turn on the 1 KiB
                memory budget to inspect an admission failure. Cancel discards the local preview and reports the partial output that was received.
            </p>
        </app-docsectiontext>
        <div class="card">
            <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Raster stream ownership">
                <button pButton type="button" (click)="stream()" [disabled]="busy()">Render tile stream</button>
                <button pButton severity="secondary" type="button" [outlined]="true" (click)="cancel()" [disabled]="!busy()">Cancel stream</button>
                <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="tile-budget" id="rastertilestream-control-1-label"
                    >Try 1 KiB memory budget<p-toggleswitch inputId="tile-budget" [ngModel]="smallBudget()" (ngModelChange)="smallBudget.set($event); cancel()"
                /></label>
            </diagram-demo-control-row>

            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                <ng-container *pDiagramNodeDef></ng-container
                ><p-diagram-viewport style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)" class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Bounded tile stream source" [autoFit]="true"
            /></p-diagram-root>
            <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">{{ status() }}</p>
            <p class="lesson px-4 pt-3 pb-4 m-0 wrap-anywhere">The consumer inspects each tile and retains only the last preview. It does not save a complete image.</p>
            @if (url()) {
                <div class="tile-preview p-4 overflow-auto"><img class="block max-w-full" [src]="url()" alt="Last tile received by the application consumer" /></div>
            }
            @if (diagnostics().length) {
                <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                    ><p-accordion-panel value="1"
                        ><p-accordion-header>Stream diagnostics</p-accordion-header
                        ><p-accordion-content
                            ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                <ul>
                                    @for (itemRow of diagnostics() | diagramIdentity; track itemRow.key) {
                                        @let item = itemRow.value;
                                        <li>{{ item.code }} · {{ item.message }}</li>
                                    }
                                </ul>
                            </div></p-accordion-content
                        ></p-accordion-panel
                    ></p-accordion
                >
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>createDiagramRasterPlan(scene, options)</i> produces the portable plan, <i>getDiagramRasterTile(page, index)</i> gives the exact <i>pixels</i> and <i>world</i> rectangles of a tile, and
                <i>renderDiagramRaster(scene, options, consumer, signal, document)</i> renders in a browser and awaits <i>consumer(&#123; tile, blob &#125;)</i> for backpressure. Place tiles at their destination rectangles without resizing, overlap
                or seams; edge tiles can be smaller. <i>mode</i> defaults to <i>single</i> and <i>tiles</i> uses <i>tileSize</i> (default 1,024 output pixels). Tiling is a stream of separate images, not an automatic stitcher.
            </p>
            <p>
                A cancellation, a consumer rejection, an encoding error or the deadline can come after earlier chunks were delivered, so commit persisted output only after <i>ok: true</i> and discard or mark partial output on failure. The ceilings
                are: 8,192 pixels per surface axis and 16,777,216 surface pixels, 1,000,000 per page axis, 1,000,000,000 total pixels, 4,096 tiles, 268,435,456 estimated live bytes (24 bytes per surface pixel plus resources), 64,000,000 encoded bytes
                and 30,000 ms. Options may lower them. Scene limits separately default to 100,000 records, 500,000 primitives, 8,000,000 text units, 16,000,000 resource bytes, 256 resources, 64,000,000 serialized bytes and 30,000 ms. These are
                admission bounds, not browser capacity guarantees. The Angular transports cancel on input changes or destruction and ignore stale completions; direct callers own the controller, the object URLs and the temporary storage.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            p-accordion.demo-disclosure:has(+ p-accordion.demo-disclosure),
            p-accordion.demo-disclosure > p-accordion-panel:has(+ p-accordion-panel) {
                --p-accordion-panel-border-width: 0 0 1px 0;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportTileStreamDoc {
    private readonly dom = inject(DOCUMENT);
    readonly store = this.create();
    readonly smallBudget = signal(false);
    readonly busy = signal(false);
    readonly url = signal('');
    readonly diagnostics = signal<readonly DiagramExportDiagnostic[]>([]);
    readonly status = signal('Render 128-pixel tiles from a fixed 640 × 360 world-unit page.');
    private abort?: AbortController;
    private ticket = 0;
    private received = 0;
    private create() {
        const made = createDiagramStore(model);

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.cancel();
            this.store.dispose();
        });
    }
    private release() {
        if (this.url()) URL.revokeObjectURL(this.url());

        this.url.set('');
    }
    cancel() {
        this.ticket++;
        this.abort?.abort();
        this.busy.set(false);
        this.release();
        this.status.set(`Cancelled locally; ${this.received} received tile(s) discarded. No complete output saved.`);
    }
    async stream() {
        this.cancel();
        this.received = 0;
        this.diagnostics.set([]);
        this.busy.set(true);
        this.status.set('Creating detached scene…');
        const ticket = this.ticket,
            abort = new AbortController();

        this.abort = abort;
        const snapshot = this.store.getSnapshot();
        const scene = await createDiagramExportScene(snapshot, {
            ...LABELLED_NODE_OUTPUT,
            pageIds: ['page'],
            bounds: 'page',
            pageBounds: { page: { x: 0, y: 0, width: 640, height: 360 } },
            padding: 0,
            background: '#ffffff',
            signal: abort.signal,
            theme: { nodeFill: '#ffffff', nodeStroke: '#334155', text: '#172536' }
        });

        if (ticket !== this.ticket) return;

        if (scene.ok === false) {
            this.busy.set(false);
            this.diagnostics.set(scene.diagnostics);
            this.status.set('Scene preparation failed.');

            return;
        }

        const result = await renderDiagramRaster(
            scene.value,
            { format: 'png', mode: 'tiles', tileSize: 128, ...(this.smallBudget() ? { limits: { liveBytes: 1024 } } : {}) },
            async (chunk) => {
                if (ticket !== this.ticket || abort.signal.aborted) throw Error('Consumer cancelled.');

                this.release();
                this.url.set(URL.createObjectURL(chunk.blob));
                this.received++;
                const p = chunk.tile.pixels;

                this.status.set(`Received tile ${chunk.tile.index + 1} at (${p.x}, ${p.y}), ${p.width} × ${p.height} pixels. Previous preview released.`);

                await new Promise<void>((resolve) => setTimeout(resolve, 0));
                if (ticket !== this.ticket || abort.signal.aborted) throw Error('Consumer cancelled.');
            },
            abort.signal,
            this.dom
        );

        if (ticket !== this.ticket) return;

        this.busy.set(false);
        this.diagnostics.set(result.diagnostics);

        if (result.ok) this.status.set(`Completed ${result.value.tiles} tiles, ${result.value.bytes} bytes. Only the last preview is retained.`);
        else {
            this.release();
            this.status.set(`Stream failed after ${this.received} received tile(s); partial output discarded.`);
        }
    }
}
