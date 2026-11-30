import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { outputResultStatus } from '@/doc/diagram/shared/output-result-status';
import { LABELLED_NODE_OUTPUT } from '@/doc/diagram/shared/labelled-node-output';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramIdentity, DiagramModule, DiagramRasterExport, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramExportOptions, DiagramModel, DiagramRasterOptions } from '@openng/optimus-ui/types/diagram';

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
    selector: 'diagram-export-opaque-jpeg-doc',
    standalone: true,
    imports: [DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramRasterExport, FormsModule, ButtonDirective, Select, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                JPEG has no transparency. It needs an explicit opaque hexadecimal background in the raster options even when the scene has one. Quality is 0 to 1 with a default of 0.92 and changes compression only; the scene scale changes the pixel
                size. The example uses white and two quality choices.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-raster-export
                #writer="diagramRasterExport"
                [value]="snapshot"
                [options]="options()"
                [raster]="raster()"
                filename="review"
                (downloaded)="status.set('Browser download requested: ' + $event.filename + ' · ' + $event.bytes + ' bytes')"
            >
                <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="JPEG image output">
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="opaquejpeg-control-1"
                        ><span id="opaquejpeg-control-1-label">Scale</span
                        ><p-select
                            ariaLabelledBy="opaquejpeg-control-1-label"
                            inputId="opaquejpeg-control-1"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="JPEG image scale"
                            [options]="scales"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="scale()"
                            (ngModelChange)="scale.set($event)"
                            appendTo="body"
                    /></label>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="opaquejpeg-control-2"
                        ><span id="opaquejpeg-control-2-label">JPEG quality</span
                        ><p-select
                            ariaLabelledBy="opaquejpeg-control-2-label"
                            inputId="opaquejpeg-control-2"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="JPEG encoder quality"
                            [options]="qualities"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="quality()"
                            (ngModelChange)="quality.set($event)"
                            appendTo="body"
                    /></label>
                    <button pButton type="button" (click)="writer.download()" [disabled]="writer.busy()">Download JPEG</button>
                    <button pButton severity="secondary" type="button" [text]="true" (click)="writer.cancel()">Cancel</button>
                </diagram-demo-control-row>

                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                    <ng-container *pDiagramNodeDef></ng-container
                    ><p-diagram-viewport style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)" class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="JPEG image source" [autoFit]="true"
                /></p-diagram-root>
                <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">
                    {{ writer.busy() ? 'Rendering image…' : outputStatus(writer.result(), 'Image created.', status()) }} {{ writer.downloadError() }}
                </p>
                @if (writer.result()) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Image result and diagnostics</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    @if (writer.result(); as result) {
                                        @if (result.ok) {
                                            <ul>
                                                @for (page of result.value.widthByPage; track page.pageId) {
                                                    <li>{{ page.width }} × {{ page.height }} pixels · {{ result.value.bytes }} bytes</li>
                                                }
                                            </ul>
                                        }
                                    }
                                    <ul>
                                        @for (itemRow of writer.result()?.diagnostics ?? [] | diagramIdentity; track itemRow.key) {
                                            @let item = itemRow.value;
                                            <li>{{ item.code }} · {{ item.message }}</li>
                                        }
                                    </ul>
                                </div></p-accordion-content
                            ></p-accordion-panel
                        ></p-accordion
                    >
                }
            </p-diagram-raster-export>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The browser renderer decodes embedded resources, draws the scene and encodes chunks with Canvas 2D, so fonts, glyph coverage, shaping and platform encoders can change the result. A scene that projects does not guarantee that a
                resource decodes or that a canvas context stays available: show diagnostics and errors before you report success.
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
export class ExportOpaqueJpegDoc {
    readonly outputStatus = outputResultStatus;
    readonly store = this.create();
    readonly snapshot = this.store.getSnapshot();
    readonly scale = signal(1);
    readonly scales = [
        { label: '1×', value: 1 },
        { label: '2×', value: 2 }
    ];
    readonly quality = signal(0.92);
    readonly qualities = [
        { label: '92%', value: 0.92 },
        { label: '50%', value: 0.5 }
    ];
    readonly status = signal('JPEG uses an explicit opaque white background.');
    readonly options = computed<DiagramExportOptions>(() => ({ ...LABELLED_NODE_OUTPUT, pageIds: ['page'], padding: 16, scale: this.scale(), background: '#ffffff', theme: { nodeFill: '#ffffff', nodeStroke: '#334155', text: '#172536' } }));
    readonly raster = computed<DiagramRasterOptions>(() => ({ format: 'jpeg', quality: this.quality(), background: '#ffffff', mode: 'single' }));
    private create() {
        const made = createDiagramStore(model);

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }
}
