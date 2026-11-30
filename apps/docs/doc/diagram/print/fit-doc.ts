import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { LABELLED_NODE_OUTPUT } from '@/doc/diagram/shared/labelled-node-output';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramIdentity, DiagramModule, DiagramPrint, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramPrintOptions } from '@openng/optimus-ui/types/diagram';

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
    selector: 'diagram-print-fit-doc',
    standalone: true,
    imports: [DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramPrint, FormsModule, ButtonDirective, Select, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Choose paper, orientation and margins, then <b>Prepare sheet</b>. Once ready, <b>Open browser print</b> calls the print request directly from a click. Check the final paper, margins, scale and destination in the browser.
                <b>Cancel and close</b> aborts local preparation and releases the isolated document; it does not revoke a physical job the user already submitted.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-print
                #printer="diagramPrint"
                [value]="snapshot"
                [options]="exportOptions"
                [printOptions]="settings()"
                (requested)="status.set('Browser print UI requested; final destination and save belong to the user.')"
                (rendering)="status.set('Browser beforeprint received. Physical completion remains unknown.')"
                (closed)="status.set('Print document released; print or save completion remains unknown.')"
            >
                <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Fit print settings">
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="fitprint-control-1"
                        ><span id="fitprint-control-1-label">Paper</span
                        ><p-select
                            ariaLabelledBy="fitprint-control-1-label"
                            inputId="fitprint-control-1"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="Print paper"
                            [options]="papers"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="paper()"
                            (ngModelChange)="paper.set($event)"
                            appendTo="body"
                    /></label>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="fitprint-control-2"
                        ><span id="fitprint-control-2-label">Orientation</span
                        ><p-select
                            ariaLabelledBy="fitprint-control-2-label"
                            inputId="fitprint-control-2"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="Print orientation"
                            [options]="orientations"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="orientation()"
                            (ngModelChange)="orientation.set($event)"
                            appendTo="body"
                    /></label>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="fitprint-control-3"
                        ><span id="fitprint-control-3-label">Margins</span
                        ><p-select
                            ariaLabelledBy="fitprint-control-3-label"
                            inputId="fitprint-control-3"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="Print margins in millimeters"
                            [options]="margins"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="margin()"
                            (ngModelChange)="margin.set($event)"
                            appendTo="body"
                    /></label>
                </diagram-demo-control-row>
                <div class="controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Prepare and request print">
                    <button pButton type="button" (click)="prepare(printer)" [disabled]="printer.state() === 'preparing'">Prepare sheet</button>
                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="printer.print()" [disabled]="printer.state() !== 'ready'">Open browser print</button>
                    <button pButton severity="secondary" type="button" [text]="true" (click)="close(printer)">Cancel and close</button>
                </div>

                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                    <ng-container *pDiagramNodeDef></ng-container
                    ><p-diagram-viewport style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)" class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Fit print source" [autoFit]="true"
                /></p-diagram-root>
                <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">{{ printer.state() }} · {{ status() }} {{ printer.error() }}</p>
                @if (printer.result()) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Prepared sheets and diagnostics</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    @if (printer.result(); as result) {
                                        @if (result.ok) {
                                            <p>{{ result.value.pages.length }} sheet(s) · {{ result.value.paperMm.widthMm }} × {{ result.value.paperMm.heightMm }} mm</p>
                                        }
                                    }
                                    <ul>
                                        @for (itemRow of printer.result()?.diagnostics ?? [] | diagramIdentity; track itemRow.key) {
                                            @let item = itemRow.value;
                                            <li>{{ item.code }} · {{ item.message }}</li>
                                        }
                                    </ul>
                                </div></p-accordion-content
                            ></p-accordion-panel
                        ></p-accordion
                    >
                }
            </p-diagram-print>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>state</i> is <i>idle</i>, <i>preparing</i>, <i>ready</i>, <i>requested</i>, <i>rendering</i>, <i>closed</i> or <i>error</i>. <i>requested</i> marks the attempt to request the dialog, <i>rendering</i> follows the
                <i>beforeprint</i> event of the browser and <i>closed</i> follows the release of the prepared document. No event and no return from <i>print()</i> proves a physical print or a user save; use <i>error</i> and the diagnostics of the
                result for failures.
            </p>
            <p>
                Detached connector outlines default to 2 output CSS pixels and keep that width at the page-fit scale. <i>connectorStrokeScaling</i> follows the export policy, <i>viewport</i> by default, and <i>world</i> scales the outlines with the
                graph. A detached call uses <i>options.styles[connectorId].strokeWidth</i> for a numeric width, while a source-backed call acquires the rendered widths and rejects <i>styles</i>.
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
export class PrintFitDoc {
    readonly store = this.create();
    readonly snapshot = this.store.getSnapshot();
    readonly exportOptions = { ...LABELLED_NODE_OUTPUT, pageIds: ['page'], padding: 16, background: '#ffffff', theme: { nodeFill: '#ffffff', nodeStroke: '#334155', text: '#172536' } };
    readonly papers = [
        { label: 'A4', value: 'a4' },
        { label: 'Letter', value: 'letter' },
        { label: 'Custom 160 × 240 mm', value: 'custom' }
    ];
    readonly orientations = [
        { label: 'Portrait', value: 'portrait' },
        { label: 'Landscape', value: 'landscape' }
    ];
    readonly margins = [
        { label: '10 mm', value: 10 },
        { label: '20 mm', value: 20 }
    ];
    readonly paper = signal<'a4' | 'letter' | 'custom'>('a4');
    readonly orientation = signal<'portrait' | 'landscape'>('portrait');
    readonly margin = signal(10);
    readonly status = signal('Prepare the isolated sheet, then request browser print from a separate click.');
    readonly settings = computed<DiagramPrintOptions>(() => ({
        paper: this.paper() === 'a4' ? { widthMm: 210, heightMm: 297 } : this.paper() === 'letter' ? { widthMm: 215.9, heightMm: 279.4 } : { widthMm: 160, heightMm: 240 },
        orientation: this.orientation(),
        marginsMm: { top: this.margin(), right: this.margin(), bottom: this.margin(), left: this.margin() },
        mode: 'fit'
    }));
    async prepare(printer: DiagramPrint) {
        this.status.set('Checking resources and preparing…');
        const result = await printer.prepare();

        if (printer.state() === 'ready') this.status.set(result.ok ? 'Sheet ready. Review browser settings before printing.' : 'Preparation failed.');
    }
    close(printer: DiagramPrint) {
        printer.cancel();
        this.status.set('Local preparation cancelled and isolated document closed.');
    }
    private create() {
        const made = createDiagramStore(model);

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }
}
