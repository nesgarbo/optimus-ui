import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { outputResultStatus } from '@/doc/diagram/shared/output-result-status';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramIdentity, DiagramModule, DiagramSvgExport, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramExportOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'html-adapter-document',
    pages: [{ id: 'page', name: 'Order' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [{ id: 'order', type: 'order-card', pageId: 'page', layerId: 'layer', bounds: { x: 40, y: 40, width: 200, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Order 1042', amount: '$120' } }],
    connectors: []
};
const adapters: NonNullable<DiagramExportOptions['adapters']> = {
    'order-card': ({ node, geometry, theme, signal }) => {
        if (signal.aborted) throw Error('Adapter cancelled.');

        return [
            { kind: 'rect', bounds: { ...geometry.localBounds }, fill: theme.nodeFill, stroke: theme.nodeStroke },
            { kind: 'text', text: String(node.data?.['title'] ?? ''), x: 16, y: 30, fontFamily: theme.fontFamily, fontSize: 16, fontWeight: 600, fill: theme.text },
            { kind: 'text', text: String(node.data?.['amount'] ?? ''), x: 16, y: 64, fontFamily: theme.fontFamily, fontSize: 14, fill: theme.text }
        ];
    }
};

@Component({
    selector: 'diagram-export-html-adapter-doc',
    standalone: true,
    imports: [DiagramIdentity, DiagramDemoControlRow, Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramSvgExport, FormsModule, ButtonDirective, ToggleSwitch, Textarea, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The order card is an Angular HTML template. Its adapter supplies a rectangle and two text primitives from the same application data. Disable <b>Supply adapter</b> to see the error of a missing adapter. This detached call reads no HTML
                and no consumer CSS; use a rendered source to capture the template automatically.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-svg-export #writer="diagramSvgExport" [value]="snapshot" [options]="options()" filename="order.svg">
                <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Portable custom content">
                    <button pButton type="button" (click)="writer.export()" [disabled]="writer.busy()">Create portable SVG</button>
                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="writer.download()" [disabled]="writer.busy()">Download SVG</button>
                    <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="html-export-adapter" id="htmlexportadapter-control-1-label"
                        >Supply adapter<p-toggleswitch inputId="html-export-adapter" [ngModel]="includeAdapter()" (ngModelChange)="includeAdapter.set($event)"
                    /></label>
                </diagram-demo-control-row>

                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page" [editingOptions]="{ readOnly: true }">
                    <div *pDiagramNodeDef="'order-card'; let node = node" class="order-card p-4 flex flex-col gap-3 h-full">
                        <strong class="text-base font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong
                        ><span>{{ node.data?.['amount'] }}</span>
                    </div>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        label="HTML order card with explicit SVG representation"
                        [autoFit]="true"
                    />
                </p-diagram-root>
                <p class="feedback px-4 py-3 m-0 overflow-auto wrap-anywhere max-h-24 text-sm leading-normal" role="status" aria-live="polite">
                    {{ writer.busy() ? 'Projecting portable content…' : outputStatus(writer.result(), 'Portable SVG ready.', 'Disable the adapter to compare its required representation.', 'Enable Supply adapter and create the SVG again.') }}
                    {{ writer.downloadError() }}
                </p>
                @if (writer.result()?.diagnostics?.length) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Adapter diagnostics</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    <ul>
                                        @for (itemRow of writer.result()?.diagnostics ?? [] | diagramIdentity; track itemRow.key) {
                                            @let item = itemRow.value;
                                            <li>{{ item.code }} · {{ item.elementId }} · {{ item.message }}</li>
                                        }
                                    </ul>
                                </div></p-accordion-content
                            ></p-accordion-panel
                        ></p-accordion
                    >
                }
                @if (writer.result()?.ok) {
                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="2"
                            ><p-accordion-header>Portable SVG source</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    @if (writer.result(); as result) {
                                        @if (result.ok) {
                                            <textarea style="min-height: 140px" class="block w-full" pTextarea pSize="small" aria-label="Adapter SVG source" readonly [value]="result.value.at(0)?.svg ?? ''"></textarea>
                                        }
                                    }</div></p-accordion-content></p-accordion-panel
                    ></p-accordion>
                }
            </p-diagram-svg-export>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Declare every custom template or component type in <i>customTypes</i>, even when its name matches a builtin, and give <i>adapters</i> a keyed function that returns 1 to 4,096 inert vector, text or image graphics for the node body. An
                adapter receives the immutable <i>model</i>, the <i>node</i>, the projected <i>geometry</i>, the export <i>theme</i> and a cancellation <i>signal</i>; coordinates are local to the body and the scene applies transforms and clips.
                Authored labels still follow the owner. Adapters may be asynchronous and must cooperate with cancellation. A missing adapter, an invalid graphic or an exhausted budget fails scene creation instead of dropping content.
            </p>
            <p>
                <b>Theme, resources, fonts and links.</b> Detached <i>theme</i> overrides <i>nodeFill</i>, <i>nodeStroke</i>, <i>connector</i>, <i>text</i>, <i>surface</i>, <i>muted</i>, <i>fontFamily</i> and <i>fontSize</i>; paint accepts
                hexadecimal colors, <i>none</i> or <i>transparent</i>, not CSS variables. The default detached family is <i>sans-serif</i>, and the Geist font of the editor is a browser style that is never embedded by detached output. Only
                <i>resourceProvider(&#123; key, kind, signal, maxBytes &#125;)</i> acquires image and font resources, returning approved PNG or WOFF2 data; the core never fetches a URL. <i>fonts</i> maps literal family, weight and italic faces to
                resource keys, and a family without a face reports <i>font-fallback</i>. A broken resource fails the output and never falls back. <i>links</i> defaults to <i>omit</i>; <i>safe</i> keeps plain HTTP(S) and mailto destinations as inert
                SVG anchors, and raster output cannot keep them.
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
export class ExportHtmlAdapterDoc {
    readonly outputStatus = outputResultStatus;
    readonly store = this.create();
    readonly snapshot = this.store.getSnapshot();
    readonly includeAdapter = signal(true);
    readonly options = computed<DiagramExportOptions>(() => ({
        pageIds: ['page'],
        padding: 16,
        customTypes: ['order-card'],
        adapters: this.includeAdapter() ? adapters : {},
        theme: { nodeFill: '#ffffff', nodeStroke: '#334155', text: '#172536', fontFamily: 'Arial' }
    }));
    private create() {
        const made = createDiagramStore(model);

        if (made.ok === false) throw Error('Invalid example model.');

        return made.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }
}
