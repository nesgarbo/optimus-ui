import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramModule, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'rendered-template-review',
    pages: [{ id: 'page', name: 'Design review' }],
    layers: [{ id: 'cards', pageId: 'page', name: 'Review cards' }],
    nodes: [
        { id: 'review', type: 'review-card', pageId: 'page', layerId: 'cards', bounds: { x: 30, y: 40, width: 250, height: 180 }, rotation: 0, ports: [], labels: [], data: { name: 'Mira Patel', role: 'Design lead' } },
        { id: 'progress', type: 'metrics-card', pageId: 'page', layerId: 'cards', bounds: { x: 350, y: 40, width: 250, height: 180 }, rotation: 0, ports: [], labels: [] }
    ],
    connectors: [{ id: 'handoff', pageId: 'page', layerId: 'cards', source: { kind: 'node', nodeId: 'review' }, target: { kind: 'node', nodeId: 'progress' }, type: 'straight', waypoints: [], labels: [] }]
};

@Component({
    selector: 'diagram-export-rendered-templates-doc',
    standalone: true,
    imports: [DiagramModule, DiagramExampleExport, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Angular Diagram exports SVG and raster images (PNG and JPEG), and prepares sheets for browser print. The controls capture what the selected viewport renders: the templates, their HTML, nested SVG, generated content, CSS, fonts and
                images. The export includes eligible read-only templates and leaves out the editor chrome. A screenshot or a portable redraw of each template is not needed.
            </p>
            <p>
                Choose SVG or PNG and an export color scheme to try the rendered cards below. <i>Create SVG</i> prepares the output and <i>Download SVG</i> saves it. <i>Download PNG</i> creates and saves the image in one action. The avatar is a
                bundled same-origin PNG.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [store]="store" pageId="page" [editingOptions]="{ readOnly: true }" [navigationOptions]="{ fitMaxZoom: 1 }">
                <diagram-example-export filename="design-review" />
                <article *pDiagramNodeDef="'review-card'; let node = node" class="review-card">
                    <span class="eyebrow">Design review</span>
                    <div class="reviewer">
                        <img src="/diagram/export/reviewer.png" width="44" height="44" alt="Illustrated reviewer avatar" />
                        <div>
                            <strong>{{ node.data?.['name'] }}</strong
                            ><span>{{ node.data?.['role'] }}</span>
                        </div>
                    </div>
                    <p>The card's HTML, CSS and image travel with the export.</p>
                    <span class="approval"
                        ><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                            <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5" />
                            <path d="M4.8 8.2l2.2 2.2 4.2-4.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg
                        >Ready for handoff</span
                    >
                </article>
                <article *pDiagramNodeDef="'metrics-card'" class="review-card metrics-card">
                    <span class="eyebrow">Weekly progress</span>
                    <strong class="metric">24 reviews</strong>
                    <svg class="review-chart" viewBox="0 0 210 65" role="img" aria-label="Reviews increase across four weeks" data-export-art="review-trend">
                        <path d="M0 58H210 M0 30H210" stroke="currentColor" opacity=".15" />
                        <svg x="5" y="3" width="200" height="55" viewBox="0 0 200 55">
                            <path d="M0 48L60 32L125 38L195 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
                            <circle cx="195" cy="6" r="5" fill="currentColor" />
                        </svg>
                    </svg>
                    <span class="trend-label">Nested SVG chart</span>
                </article>
                <p-diagram-viewport label="Custom HTML review cards with an image, PrimeIcons icon and nested SVG" [autoFit]="true" class="rendered-export-canvas" />
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                A rooted output control selects the unique viewport its root owns directly. Nested roots do not contribute candidates, and zero or several viewports fail when the output starts. The root supplies the current model, page and selection.
                The supplied model must equal the current model of the selected root, so a historical or different model fails. Capture freezes the committed geometry, templates, CSS, theme and options of one source revision; a change during
                preparation fails the job.
            </p>
            <p>
                Pass the handle of a viewport with <i>source</i> to choose among several views or to connect an independent transport. <i>DiagramViewport.exportSource()</i> returns a stable <i>DiagramRenderedExportSource</i> bound to that viewport.
                Reading the handle starts no capture, and it expires when the viewport is destroyed. The same <i>source</i> input exists on <i>DiagramSvgExport</i>, <i>DiagramRasterExport</i>, <i>DiagramPrint</i> and <i>DiagramOutputHost</i>.
                <i>exportDiagramSvg(snapshot, options, source)</i> is the function form; without <i>source</i> it exports a detached scene.
            </p>
            <p>
                Omit <i>colorScheme</i> to follow the rendered theme of the source. <i>light</i> or <i>dark</i> evaluates the CSS for that mode in isolation: the viewport is read once under the requested scheme and restored in the same task, so the
                live page never paints it. A portable <i>theme</i> object, even an empty one, fails with <i>render-unsupported-theme</i> next to a source, and an explicit mode without a source fails with <i>render-source-required</i>. Application
                bindings keep their captured values; use CSS tokens for colors that must follow the scheme.
            </p>
            <p>
                Templates are cloned as mounted, with their computed styles inlined, and images, CSS images and used web fonts embedded as data. Source-backed calls reject <i>geometry</i>, <i>measureText</i>, <i>styles</i> and <i>symbols</i> with
                <i>render-unsupported-option</i>. Missing fonts or images, failed decoding, cancellation and exceeded limits fail the output with a diagnostic instead of producing a partial file. Closed shadow roots, canvas, video and native widgets
                have no fidelity guarantee. Nodes that are not mounted in the source viewport export their native shape and labels with a <i>render-template-unmounted</i> warning.
            </p>
        </app-docsectiontext>
    `,
    styles: `
        :host {
            display: block;
            min-width: 0;
        }
        .rendered-export-canvas {
            display: block;
            height: 360px;
            background: var(--p-diagram-editor-canvas);
            color: var(--p-diagram-text);
        }
        .review-card {
            box-sizing: border-box;
            width: 100%;
            height: 100%;
            padding: 18px;
            border: 1px solid light-dark(#cbd5e1, #475569);
            border-radius: 14px;
            background: light-dark(#ffffff, #172033);
            color: light-dark(#1e293b, #e2e8f0);
            font-family: inherit;
            font-size: 12px;
            line-height: 1.4;
            box-shadow: 0 3px 10px #0000000d;
        }
        .eyebrow {
            display: block;
            margin-bottom: 12px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: light-dark(#475569, #94a3b8);
        }
        .reviewer {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .reviewer img {
            display: block;
            border-radius: 50%;
        }
        .reviewer strong,
        .reviewer span {
            display: block;
        }
        .reviewer strong {
            font-size: 15px;
        }
        .reviewer span {
            color: light-dark(#475569, #94a3b8);
        }
        .review-card p {
            margin: 10px 0;
        }
        .approval {
            display: flex;
            align-items: center;
            gap: 6px;
            font-weight: 600;
            color: light-dark(#047857, #6ee7b7);
        }
        .metrics-card {
            color: light-dark(#4338ca, #c4b5fd);
        }
        .metric {
            display: block;
            font-size: 23px;
            line-height: 1.2;
        }
        .review-chart {
            display: block;
            width: 100%;
            height: 65px;
            margin: 5px 0 0;
        }
        .trend-label {
            font-size: 11px;
            color: light-dark(#475569, #94a3b8);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportRenderedTemplatesDoc {
    readonly store = (() => {
        const made = createDiagramStore(model);

        if (made.ok === false) throw new Error('Invalid rendered-template example.');

        return made.value;
    })();
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }
}
