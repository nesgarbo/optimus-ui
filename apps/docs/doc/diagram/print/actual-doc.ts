import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { LABELLED_NODE_OUTPUT } from '@/doc/diagram/shared/labelled-node-output';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramIdentity, DiagramModule, createDiagramExportScene, createDiagramPrintPlan, createDiagramStore, prepareDiagramPrintDocument } from '@openng/optimus-ui/diagram';
import type { DiagramExportResult, DiagramModel, DiagramPreparedPrint, DiagramPrintOptions, DiagramPrintPlan } from '@openng/optimus-ui/types/diagram';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'output-document',
    pages: [
        { id: 'page', name: 'Review' },
        { id: 'detail', name: 'Follow-up' }
    ],
    layers: [
        { id: 'main', pageId: 'page', name: 'Steps' },
        { id: 'hidden', pageId: 'page', name: 'Hidden', visible: false },
        { id: 'detail-layer', pageId: 'detail', name: 'Steps' }
    ],
    nodes: [
        {
            id: 'review',
            type: 'rectangle',
            pageId: 'page',
            layerId: 'main',
            bounds: { x: 40, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'review-label', text: 'Review', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        },
        {
            id: 'approve',
            type: 'rectangle',
            pageId: 'page',
            layerId: 'main',
            bounds: { x: 300, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'approve-label', text: 'Approve', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        },
        {
            id: 'remote',
            type: 'rectangle',
            pageId: 'page',
            layerId: 'main',
            bounds: { x: 1000, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'remote-label', text: 'Offscreen\nfollow-up', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        },
        { id: 'hidden-card', type: 'rectangle', pageId: 'page', layerId: 'hidden', bounds: { x: 40, y: 250, width: 160, height: 80 }, rotation: 0, ports: [], labels: [] },
        {
            id: 'detail-card',
            type: 'rectangle',
            pageId: 'detail',
            layerId: 'detail-layer',
            bounds: { x: 40, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'detail-label', text: 'Follow-up', position: { x: 0, y: 0 }, layout: 'centered-inside' }]
        }
    ],
    connectors: [{ id: 'review-approve', type: 'straight', pageId: 'page', layerId: 'main', source: { kind: 'node', nodeId: 'review' }, target: { kind: 'node', nodeId: 'approve' }, waypoints: [], labels: [] }]
};

@Component({
    selector: 'diagram-print-actual-doc',
    standalone: true,
    imports: [DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, FormsModule, ButtonDirective, Select, ToggleSwitch, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The second example uses the public functions directly and selects a fixed 1,200 x 800 world-unit page. <i>mode: 'actual'</i> paginates it at 1 or 2 <b>CSS pixels per world unit</b>. Sheets are ordered by source page, then row and
                column, in row-major order. Turn on the one-sheet limit to see the rejection without a prepared document. Repeated preparation or a settings change closes the previous handle.
            </p>
        </app-docsectiontext>
        <div class="card">
            <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Actual-scale pagination">
                <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="actualscaleprint-control-1"
                    ><span id="actualscaleprint-control-1-label">Print scale</span
                    ><p-select
                        ariaLabelledBy="actualscaleprint-control-1-label"
                        inputId="actualscaleprint-control-1"
                        class="w-44 max-w-full max-[600px]:w-full"
                        ariaLabel="CSS pixels per world unit"
                        [options]="scales"
                        optionLabel="label"
                        optionValue="value"
                        [ngModel]="scale()"
                        (ngModelChange)="scale.set($event); close()"
                        appendTo="body"
                /></label>
                <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="actual-print-limit" id="actualscaleprint-control-2-label"
                    >Try one-sheet limit<p-toggleswitch inputId="actual-print-limit" [ngModel]="smallBudget()" (ngModelChange)="smallBudget.set($event); close()"
                /></label>
                <button pButton type="button" (click)="prepare()" [disabled]="state() === 'preparing'">Prepare tiled sheets</button>
                <button pButton severity="secondary" type="button" [outlined]="true" (click)="open()" [disabled]="state() !== 'ready'">Open browser print</button>
                <button pButton severity="secondary" type="button" [text]="true" (click)="close()">Cancel and close</button>
            </diagram-demo-control-row>

            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                <ng-container *pDiagramNodeDef></ng-container
                ><p-diagram-viewport
                    style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                    class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                    label="Actual-scale multipage source"
                    [autoFit]="true"
            /></p-diagram-root>
            <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">{{ state() }} · {{ status() }}</p>
            @if (result()) {
                <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                    ><p-accordion-panel value="1"
                        ><p-accordion-header>Row-major sheet plan</p-accordion-header
                        ><p-accordion-content
                            ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                @if (result(); as plan) {
                                    @if (plan.ok) {
                                        <ol>
                                            @for (sheet of plan.value.pages; track sheet.index) {
                                                <li>{{ sheet.sourcePageName }} · row {{ sheet.row }}, column {{ sheet.column }} · world ({{ sheet.world.x }}, {{ sheet.world.y }}) · scale {{ sheet.scale }}</li>
                                            }
                                        </ol>
                                    }
                                }
                                <ul>
                                    @for (itemRow of result()?.diagnostics ?? [] | diagramIdentity; track itemRow.key) {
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
                The enum is <i>'fit' | 'actual'</i>; <i>tiled</i> is not an option value, and tiled sheets describe actual-mode output. The actual print scale is independent of raster pixels, <i>devicePixelRatio</i> and the scene export scale. Fit
                chooses the scale that puts each selected source page on one physical sheet. An explicit <i>scale</i> is valid only in actual mode and is rejected in fit mode.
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
export class PrintActualDoc {
    private readonly dom = inject(DOCUMENT);
    readonly store = this.create();
    readonly scale = signal(1);
    readonly scales = [
        { label: '1 CSS px / world unit', value: 1 },
        { label: '2 CSS px / world unit', value: 2 }
    ];
    readonly smallBudget = signal(false);
    readonly settings = computed<DiagramPrintOptions>(() => ({
        paper: { widthMm: 210, heightMm: 297 },
        orientation: 'portrait',
        marginsMm: { top: 10, right: 10, bottom: 10, left: 10 },
        mode: 'actual',
        scale: this.scale(),
        limits: { pages: this.smallBudget() ? 1 : 16, timeoutMs: 10000 }
    }));
    readonly state = signal<'idle' | 'preparing' | 'ready' | 'requested' | 'rendering' | 'closed' | 'error'>('idle');
    readonly status = signal('Actual mode paginates the selected 1,200 × 800 world-unit page at an explicit print scale.');
    readonly result = signal<DiagramExportResult<DiagramPrintPlan> | null>(null);
    private handle?: DiagramPreparedPrint;
    private abort?: AbortController;
    private ticket = 0;
    private create() {
        const made = createDiagramStore(model);

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.close();
            this.store.dispose();
        });
    }
    close() {
        this.ticket++;
        this.abort?.abort();
        this.abort = undefined;
        this.handle?.close();
        this.handle = undefined;
        this.result.set(null);
        this.state.set('idle');
        this.status.set('Local preparation cancelled; isolated print document released.');
    }
    async prepare() {
        this.close();
        const ticket = this.ticket,
            abort = new AbortController();

        this.abort = abort;
        const started = Date.now(),
            remaining = () => 10000 - (Date.now() - started);
        const settings = this.settings(),
            snapshot = this.store.getSnapshot();

        this.state.set('preparing');
        this.status.set('Preparing scene, physical sheets and embedded resources…');

        try {
            const scene = await createDiagramExportScene(snapshot, {
                ...LABELLED_NODE_OUTPUT,
                pageIds: ['page'],
                bounds: 'page',
                pageBounds: { page: { x: 0, y: 0, width: 1200, height: 800 } },
                padding: 0,
                background: '#ffffff',
                theme: { nodeFill: '#ffffff', nodeStroke: '#334155', text: '#172536' },
                limits: { timeoutMs: 10000 },
                signal: abort.signal
            });

            if (ticket !== this.ticket) return;

            if (scene.ok === false) {
                this.result.set(scene);
                this.state.set('error');
                this.status.set('Scene preparation failed.');

                return;
            }

            if (remaining() < 1) throw Error('Preparation deadline exceeded.');

            const plan = createDiagramPrintPlan(scene.value, { ...settings, limits: { ...settings.limits, timeoutMs: remaining() } });

            this.result.set(plan);

            if (plan.ok === false) {
                this.state.set('error');
                this.status.set('Pagination rejected. Lower scale or allow more sheets.');

                return;
            }

            if (remaining() < 1) throw Error('Preparation deadline exceeded.');

            const prepared = await prepareDiagramPrintDocument(
                { ...plan.value, limits: { ...plan.value.limits, timeoutMs: remaining() } },
                scene.value,
                this.dom,
                abort.signal,
                () => {
                    if (ticket === this.ticket) {
                        this.handle = undefined;
                        this.state.set('closed');
                        this.status.set('Print document released. Printer or Save completion remains unknown.');
                    }
                },
                () => {
                    if (ticket === this.ticket) {
                        this.state.set('rendering');
                        this.status.set('Browser beforeprint received; no completion confirmation.');
                    }
                }
            );

            if (ticket !== this.ticket) {
                prepared.close();

                return;
            }

            this.handle = prepared;
            this.state.set('ready');
            this.status.set(`${prepared.pageCount} sheets ready. Open print from the button.`);
        } catch (error) {
            if (ticket !== this.ticket) return;

            this.abort?.abort();
            this.handle?.close();
            this.handle = undefined;
            this.state.set('error');
            this.status.set(error instanceof Error ? error.message : 'Print preparation failed.');
        }
    }
    open() {
        if (!this.handle || this.state() !== 'ready') return;

        this.state.set('requested');
        this.status.set('Browser print UI requested. Return from print() does not confirm a print or save.');

        try {
            this.handle.print();
        } catch (error) {
            this.close();
            this.state.set('error');
            this.status.set(error instanceof Error ? error.message : 'Browser print request failed.');
        }
    }
}
