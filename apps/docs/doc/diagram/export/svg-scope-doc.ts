import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { outputResultStatus } from '@/doc/diagram/shared/output-result-status';
import { LABELLED_NODE_OUTPUT } from '@/doc/diagram/shared/labelled-node-output';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramIdentity, DiagramModule, DiagramSvgExport, injectDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramExportOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';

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
    selector: 'diagram-export-svg-scope-doc',
    standalone: true,
    imports: [DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramSvgExport, FormsModule, ButtonDirective, Select, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The remaining demos export detached portable scenes. Their transports sit outside the Diagram root and omit <i>source</i>, their rectangle adapters match empty node templates, and the native captions export separately. Detached
                functions need no viewport DOM and work in SSR workflows.
            </p>
            <p>
                Create <b>Page content</b> output to include the shape at x=1,000, even while the viewport shows Review and Approve. The hidden layer is omitted. <b>Review + approve</b> includes those two shapes and the connector between them.
                <b>Fixed page bounds</b> clips the output to an explicit 640 x 360 frame plus padding. <b>All pages</b> produces two independent vector documents; choose a page and download one SVG per action, because no combined multipage file is
                implied.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-svg-export #writer="diagramSvgExport" [value]="snapshot" [options]="options()" [filename]="downloadPage() + '.svg'" (downloaded)="status.set('Browser download requested: ' + $event.filename)">
                <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="SVG export scope">
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="svgscope-control-1"
                        ><span id="svgscope-control-1-label">Scope</span
                        ><p-select
                            ariaLabelledBy="svgscope-control-1-label"
                            inputId="svgscope-control-1"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="SVG scope"
                            [options]="scopes"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="scope()"
                            (ngModelChange)="scope.set($event)"
                            appendTo="body"
                    /></label>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="svgscope-control-2"
                        ><span id="svgscope-control-2-label">Download page</span
                        ><p-select
                            ariaLabelledBy="svgscope-control-2-label"
                            inputId="svgscope-control-2"
                            class="w-44 max-w-full max-[600px]:w-full"
                            ariaLabel="SVG download page"
                            [options]="pages()"
                            optionLabel="name"
                            optionValue="id"
                            [ngModel]="downloadPage()"
                            (ngModelChange)="chosenPage.set($event)"
                            appendTo="body"
                    /></label>
                    <button pButton type="button" (click)="writer.export()" [disabled]="writer.busy()">Create SVG pages</button>
                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="writer.download(downloadPage())" [disabled]="writer.busy()">Download one SVG</button>
                    <button pButton severity="secondary" type="button" [text]="true" (click)="writer.cancel()">Cancel</button>
                </diagram-demo-control-row>

                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                    <ng-container *pDiagramNodeDef></ng-container>
                    <div class="controls p-4 flex flex-wrap gap-3 items-end min-w-0">
                        <button pButton severity="secondary" type="button" [text]="true" (click)="root.session().fit(['review', 'approve'])">View review and approve</button
                        ><button pButton severity="secondary" type="button" [text]="true" (click)="root.session().reveal('remote')">Visit offscreen shape</button>
                    </div>
                    <p-diagram-viewport style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)" class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Viewport independent of SVG scope" />
                </p-diagram-root>
                <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">
                    {{ writer.busy() ? 'Creating detached output…' : outputStatus(writer.result(), 'SVG pages ready; review dimensions below.', status()) }} {{ writer.downloadError() }}
                </p>
                @if (writer.result()) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Export dimensions and diagnostics</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    @if (writer.result(); as result) {
                                        @if (result.ok) {
                                            <ul>
                                                @for (page of result.value; track page.pageId) {
                                                    <li>{{ page.pageId }} · {{ page.width }} × {{ page.height }} · {{ page.bytes }} bytes</li>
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
            </p-diagram-svg-export>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>createDiagramExportScene(model, options)</i> returns <i>&#123; ok: true, value: scene, diagnostics &#125;</i> or <i>&#123; ok: false, diagnostics &#125;</i>. <i>serializeDiagramSvg(scene, limits)</i> writes each scene page as a
                <i>DiagramSvgDocument</i> with <i>pageId</i>, <i>svg</i>, <i>bytes</i>, <i>width</i> and <i>height</i>, and <i>exportDiagramSvg(model, options)</i> does both. <i>DiagramSvgExport</i> takes a snapshot in <i>value</i>, stable
                <i>options</i> and a <i>filename</i>; <i>download(pageId?)</i> exports again and saves one page, and an unknown page sets <i>downloadError</i>. File names lose path and control characters and are bounded. The <i>downloaded</i> event
                follows the browser download request and does not confirm that the user saved the file.
            </p>
            <p>
                <b>Membership and bounds.</b> <i>pageIds</i> and <i>layerIds</i> filter eligible pages and layers independently of viewport visibility; unknown IDs fail. <i>selection.ids</i> lists explicit saved IDs, <i>selection.descendants</i> adds
                container descendants and <i>selection.edges</i> is <i>selected</i> or <i>between-selected</i>. <i>bounds</i> is <i>content</i> by default and <i>page</i> needs <i>pageBounds</i> for each selected page and sets an explicit crop.
                <i>padding</i> defaults to 8 and <i>scale</i> to 1 (finite 0.001 to 1,000); <i>background</i> defaults to <i>#ffffff</i> for detached output and accepts <i>transparent</i>; <i>ports</i> are off by default. Hidden layers and owners,
                and children of collapsed structure, are excluded, and container clips and centered-inside label clips are preserved as world polygons.
            </p>
            <p>
                <i>DiagramExportPage.bounds</i> describes the output frame and <i>clipBounds</i> the intentional crop; a frame alone does not imply a crop. For detached export <i>DiagramExportGeometry</i> can supply <i>measurements</i>,
                <i>portMeasurements</i>, <i>labelMeasurements</i>, <i>rotationOrigins</i>, <i>shapes</i>, <i>connectorKinds</i>, resolved <i>routes</i> and <i>routing</i>, captured against the same model snapshot with its <i>modelId</i>. Do not pass
                an active drag or connection preview as saved output.
            </p>
            <p>
                <b>Connector widths.</b> <i>connectorStrokeScaling</i> defaults to <i>viewport</i>: connector paths, terminal decorations and midpoint outlines keep a 2 px width in output CSS pixels, and <i>styles[id].strokeWidth</i> overrides it.
                Use <i>world</i> when widths must scale with the output geometry. Detached export does not read live CSS such as <i>--p-diagram-connector-width</i>; a rendered source captures the widths it paints. Raster resolution changes pixel
                density, not the CSS width, and print uses the same policy.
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
export class ExportSvgScopeDoc {
    readonly outputStatus = outputResultStatus;
    readonly store = injectDiagramStore(model);
    readonly snapshot = this.store.getSnapshot();
    readonly scopes = [
        { label: 'Page content', value: 'content' },
        { label: 'Review + approve', value: 'selection' },
        { label: 'Fixed page bounds', value: 'page' },
        { label: 'All pages', value: 'all' }
    ];
    readonly scope = signal<'content' | 'selection' | 'page' | 'all'>('content');
    readonly chosenPage = signal('page');
    readonly pages = computed(() => this.snapshot.pages.filter((p) => this.scope() === 'all' || p.id === 'page'));
    readonly downloadPage = computed(() => (this.pages().some((p) => p.id === this.chosenPage()) ? this.chosenPage() : 'page'));
    readonly status = signal('Content includes the offscreen shape; hidden-layer content is omitted.');
    readonly options = computed<DiagramExportOptions>(() => ({
        ...LABELLED_NODE_OUTPUT,
        pageIds: this.scope() === 'all' ? ['page', 'detail'] : ['page'],
        padding: 16,
        scale: 1,
        background: '#ffffff',
        theme: { nodeFill: '#ffffff', nodeStroke: '#334155', text: '#172536', connector: '#334155' },
        ...(this.scope() === 'selection' ? { selection: { ids: ['review', 'approve'], edges: 'between-selected' as const } } : {}),
        ...(this.scope() === 'page' ? { bounds: 'page' as const, pageBounds: { page: { x: 0, y: 0, width: 640, height: 360 } } } : {})
    }));
}
