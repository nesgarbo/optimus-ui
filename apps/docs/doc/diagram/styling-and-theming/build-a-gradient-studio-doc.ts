import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectorRecord, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, x: number, y: number, title: string, detail: string, icon: string, format: string, tone: string, featured = false): DiagramNodeRecord => ({
        id,
        type: 'signal',
        pageId: 'page',
        layerId: 'pipeline',
        bounds: { x, y, width: 224, height: featured ? 180 : 146 },
        rotation: 0,
        ports: [
            ...(id === 'events' || id === 'knowledge' ? [] : [{ id: id + '-in', mode: 'dynamic' as const, position: { x: 0, y: 0.5 }, direction: 'input' as const }]),
            ...(id === 'review' || id === 'delivery' ? [] : [{ id: id + '-out', mode: 'dynamic' as const, position: { x: 1, y: 0.5 }, direction: 'output' as const }])
        ],
        labels: [],
        data: { title, detail, icon, format, tone, featured }
    });
    const flow = (id: string, source: string, target: string): DiagramConnectorRecord => ({
        id,
        type: 'bezier',
        pageId: 'page',
        layerId: 'pipeline',
        source: { kind: 'node', nodeId: source, portId: source + '-out' },
        target: { kind: 'node', nodeId: target, portId: target + '-in' },
        waypoints: [],
        labels: [],
        targetDecorator: { kind: 'arrow', size: 7 }
    });
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'signal-studio',
        pages: [{ id: 'page', name: 'Response pipeline' }],
        layers: [{ id: 'pipeline', pageId: 'page', name: 'Pipeline' }],
        nodes: [
            node('events', 24, 32, 'Event stream', 'Bring in the conversation', 'bolt', 'JSON events', 'cool'),
            node('knowledge', 24, 272, 'Knowledge base', 'Give every answer context', 'database', 'Indexed documents', 'warm'),
            node('compose', 344, 135, 'Compose response', 'Connect context to intent', 'sparkles', 'Response pipeline', 'blend', true),
            node('review', 664, 32, 'Review queue', 'Keep a person in the loop', 'shield', 'Human approval', 'warm'),
            node('delivery', 664, 272, 'Delivery', 'Meet users where they are', 'send', 'Application endpoint', 'cool')
        ],
        connectors: [flow('event-context', 'events', 'compose'), flow('document-context', 'knowledge', 'compose'), flow('review-response', 'compose', 'review'), flow('deliver-response', 'compose', 'delivery')]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Signal studio fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-styling-and-theming-build-a-gradient-studio-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    template: `
        <app-docsectiontext>
            <p>
                Signal studio gives the same headless canvas a more expressive visual language: gradient-edged HTML nodes, tinted surfaces, curved connections and a floating Optimus UI toolbar. The five-node response pipeline is sample content; it
                does not connect to a model, run a workflow or call external services.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="signal-studio" [attr.data-palette]="palette()" [attr.data-gradients]="gradients()">
                <header class="signal-heading flex flex-wrap items-center justify-between gap-4 px-5 py-5 max-[600px]:px-4">
                    <div class="flex items-center gap-3">
                        <span class="signal-brand" aria-hidden="true"><i class="pi pi-share-alt diagram-demo-icon" aria-hidden="true"></i></span>
                        <div>
                            <h3>Signal studio</h3>
                            <p>A response pipeline. Your visual language.</p>
                        </div>
                    </div>
                    <div class="signal-palette flex flex-wrap gap-1" role="group" aria-label="Signal studio palette">
                        <button pButton type="button" severity="secondary" [text]="true" [attr.aria-pressed]="palette() === 'spectrum'" (click)="palette.set('spectrum')">Spectrum</button>
                        <button pButton type="button" severity="secondary" [text]="true" [attr.aria-pressed]="palette() === 'theme'" (click)="palette.set('theme')">Theme accent</button>
                    </div>
                </header>
                @for (current of [store()]; track current) {
                    <p-diagram-root
                        #root="pDiagramRoot"
                        [store]="current"
                        pageId="page"
                        [navigationOptions]="{ fitMaxZoom: 1 }"
                        [editingOptions]="editingOptions"
                        [aidOptions]="{ grid: false, snap: true, gridSize: 16 }"
                        (commit)="revision.set($event.revision)"
                    >
                        <article *pDiagramNodeDef="'signal'; let node = node" class="signal-card flex flex-col" [attr.data-tone]="node.data?.['tone']" [attr.data-featured]="node.data?.['featured']">
                            <div class="flex items-center gap-3 px-4 pt-4">
                                <span class="signal-node-icon" aria-hidden="true">
                                    @switch (node.data?.['icon']) {
                                        @case ('bolt') {
                                            <i class="pi pi-bolt diagram-demo-icon" aria-hidden="true"></i>
                                        }
                                        @case ('database') {
                                            <i class="pi pi-database diagram-demo-icon" aria-hidden="true"></i>
                                        }
                                        @case ('sparkles') {
                                            <i class="pi pi-sparkles diagram-demo-icon" aria-hidden="true"></i>
                                        }
                                        @case ('shield') {
                                            <i class="pi pi-shield diagram-demo-icon" aria-hidden="true"></i>
                                        }
                                        @case ('send') {
                                            <i class="pi pi-send diagram-demo-icon" aria-hidden="true"></i>
                                        }
                                    }
                                </span>
                                <strong>{{ node.data?.['title'] }}</strong>
                            </div>
                            <p class="signal-node-detail px-4 pt-3">{{ node.data?.['detail'] }}</p>
                            @if (node.data?.['featured']) {
                                <div class="signal-recipe flex gap-2 px-4 pt-3"><span>Prompt</span><span>Context</span><span>Model</span></div>
                            }
                            <div class="signal-node-footer flex items-center justify-between gap-2 px-4 py-3 mt-auto">
                                <span>{{ node.data?.['format'] }}</span
                                ><i class="pi pi-arrow-up-right diagram-demo-icon" aria-hidden="true"></i>
                            </div>
                        </article>
                        <div class="signal-workspace relative">
                            <div class="signal-canvas-actions flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
                                <span class="signal-instruction">Drag nodes to arrange your pipeline</span>
                                <button pButton type="button" severity="secondary" [text]="true" [attr.aria-pressed]="gradients()" (click)="gradients.set(!gradients())">
                                    <i class="pi pi-palette diagram-demo-icon" aria-hidden="true"></i> Gradients
                                </button>
                            </div>
                            <p-diagram-viewport #viewport="pDiagramViewport" label="Signal studio response pipeline" [autoFit]="true" [virtualization]="{ overviewZoom: 0 }" />
                            <div class="signal-dock-row flex flex-wrap items-center justify-center gap-3 px-3 pb-4">
                                <div class="signal-dock flex items-center gap-1 p-1.5" role="group" aria-label="Signal studio canvas tools">
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="select" [attr.aria-pressed]="root.interaction().activeTool === 'select'" aria-label="Select and move" title="Select and move">
                                        <i class="pi pi-arrow-up-left diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" [attr.aria-pressed]="root.interaction().activeTool === 'pan'" aria-label="Pan canvas" title="Pan canvas">
                                        <i class="pi pi-arrows-alt diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                    <span class="signal-divider" aria-hidden="true"></span>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out" title="Zoom out"><i class="pi pi-minus diagram-demo-icon" aria-hidden="true"></i></button>
                                    <output class="signal-zoom" aria-label="Zoom level">{{ zoom(root) }}%</output>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in" title="Zoom in"><i class="pi pi-plus diagram-demo-icon" aria-hidden="true"></i></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="fit" aria-label="Fit pipeline" title="Fit pipeline">
                                        <i class="pi pi-expand diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                    <span class="signal-divider" aria-hidden="true"></span>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="undo" aria-label="Undo" title="Undo"><i class="pi pi-undo diagram-demo-icon" aria-hidden="true"></i></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="redo" aria-label="Redo" title="Redo"><i class="pi pi-refresh diagram-demo-icon" aria-hidden="true"></i></button>
                                </div>
                                <button pButton type="button" class="signal-next" severity="secondary" [outlined]="true" [disabled]="!snapshot().nodes.length" (click)="next(root); viewport.focus()">
                                    Next node <i class="pi pi-arrow-right diagram-demo-icon" aria-hidden="true"></i>
                                </button>
                            </div>
                        </div>
                        <footer class="signal-footer flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                            <p role="status" aria-live="polite">{{ status(root) }}</p>
                            <button pButton type="button" severity="secondary" [text]="true" (click)="reset()">Reset graph</button>
                        </footer>
                    </p-diagram-root>
                }
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Switch <strong>Spectrum</strong> to <strong>Theme accent</strong>, then change the showcase primary or surface palette. Both designs follow the surrounding light/dark mode. Toggle <strong>Gradients</strong> to compare the treatment
                with plain surfaces. Styling choices keep the same store, selection and edit history. Drag a node, switch the palette, then <strong>Undo</strong> to verify the separation. <strong>Reset graph</strong> restores the fixture and clears
                history while retaining the palette and gradient choice.
            </p>
            <p>
                The demo maps two local accent roles into Diagram selection, guides and connector colors. Gradient borders and card faces belong to its HTML node definition; they do not alter the saved rectangular geometry. The floating controls use
                Optimus UI buttons with the public command directive. All CSS is scoped to <i>.signal-studio</i>, including the separately mapped Optimus UI button roles.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                On narrow canvases, the initial view keeps the central node readable. <strong>Next node</strong> selects and reveals each node at 100%; <strong>Fit pipeline</strong> shows the whole graph. Pan and zoom remain available. These sample
                cards have fixed sizes and do not resize or rotate. Their HTML, gradients and CSS palettes need explicit content adapters and resolved paints for portable export; see Carry a design into export.
            </p>
        </app-docsectiontext>
    `,
    styles: `
        .signal-studio .diagram-demo-icon {
            width: 1em;
            height: 1em;
            flex-shrink: 0;
            display: inline-block;
            vertical-align: middle;
        }
        .signal-studio {
            --signal-surface: var(--p-content-background);
            --signal-canvas: light-dark(var(--p-surface-50), var(--p-surface-950));
            --signal-text: var(--p-text-color);
            --signal-muted: light-dark(var(--p-surface-600), var(--p-surface-400));
            --signal-border: var(--p-content-border-color);
            --signal-a: light-dark(#087e96, #67e8f9);
            --signal-b: light-dark(#7c3aed, #c4b5fd);
            --signal-b-ink: var(--signal-b);
            --signal-tint: color-mix(in srgb, var(--signal-a) 10%, var(--signal-surface));
            --signal-focus: light-dark(#126d85, #a5f3fc);
            --signal-face: linear-gradient(135deg, color-mix(in srgb, var(--signal-a) 6%, var(--signal-surface)), var(--signal-surface) 65%);
            --signal-rim: linear-gradient(130deg, var(--signal-a), var(--signal-b));
            --p-diagram-canvas-background: transparent;
            --p-diagram-node-color: var(--signal-text);
            --p-diagram-node-background: var(--signal-surface);
            --p-diagram-node-border-color: var(--signal-a);
            --p-diagram-connector-color: color-mix(in srgb, var(--signal-a) 65%, var(--signal-muted));
            --p-diagram-selection-color: var(--signal-focus);
            --p-diagram-guide-color: var(--signal-focus);
            --p-diagram-connector-adornment-background: var(--signal-surface);
            --p-diagram-overlay-background: var(--signal-surface);
            --p-button-text-secondary-color: var(--signal-muted);
            --p-button-text-secondary-hover-background: var(--signal-tint);
            --p-button-text-secondary-active-background: var(--signal-tint);
            --p-button-outlined-secondary-color: var(--signal-text);
            --p-button-outlined-secondary-border-color: var(--signal-border);
            --p-button-outlined-secondary-hover-background: var(--signal-tint);
            --p-button-outlined-secondary-active-background: var(--signal-tint);
            --p-button-secondary-focus-ring-color: var(--signal-focus);
            color: var(--signal-text);
            background: var(--signal-surface);
            min-width: 0;
            isolation: isolate;
            border-radius: 14px;
            overflow: hidden;
            container-type: inline-size;
        }
        .signal-studio[data-palette='theme'] {
            --signal-a: light-dark(var(--p-primary-700), var(--p-primary-300));
            --signal-b: light-dark(var(--p-primary-400), var(--p-primary-700));
            --signal-b-ink: light-dark(var(--p-primary-700), var(--p-primary-200));
            --signal-focus: light-dark(var(--p-primary-700), var(--p-primary-200));
        }
        .signal-studio *,
        .signal-studio *::before,
        .signal-studio *::after {
            box-sizing: border-box;
        }
        .signal-studio ::selection {
            background: var(--signal-tint);
            color: var(--signal-text);
        }
        .signal-studio :focus-visible {
            outline: 2px solid var(--signal-focus);
            outline-offset: 4px;
        }
        .signal-studio h3,
        .signal-studio p {
            margin: 0;
        }
        .signal-studio .signal-heading {
            border-bottom: 1px solid var(--signal-border);
        }
        .signal-studio h3 {
            font-size: 18px;
            line-height: 1.3;
            font-weight: 650;
            letter-spacing: -0.025em;
        }
        .signal-studio .signal-heading p {
            margin-top: 5px;
            font-size: 12px;
            color: var(--signal-muted);
        }
        .signal-studio .signal-brand {
            width: 42px;
            height: 42px;
            display: grid;
            place-items: center;
            border-radius: 13px;
            flex-shrink: 0;
            background:
                var(--signal-face) padding-box,
                var(--signal-rim) border-box;
            border: 1px solid transparent;
            color: var(--signal-a);
        }
        .signal-studio .signal-brand .diagram-demo-icon {
            font-size: 20px;
        }
        .signal-studio .signal-palette {
            padding: 4px;
            border: 1px solid var(--signal-border);
            border-radius: 10px;
        }
        .signal-studio .signal-palette button {
            font-size: 12px;
            min-height: 32px;
            padding: 6px 12px;
        }
        .signal-studio button[aria-pressed='true'] {
            color: var(--signal-focus);
            background: var(--signal-tint);
        }
        .signal-studio .signal-workspace {
            background:
                radial-gradient(ellipse at 12% 12%, color-mix(in srgb, var(--signal-a) 7%, transparent), transparent 55%), radial-gradient(ellipse at 90% 90%, color-mix(in srgb, var(--signal-b) 8%, transparent), transparent 55%), var(--signal-canvas);
        }
        .signal-studio .signal-instruction {
            font-size: 12px;
            color: var(--signal-muted);
        }
        .signal-studio .signal-canvas-actions button {
            font-size: 12px;
        }
        .signal-studio p-diagram-viewport {
            height: 440px;
            min-height: 0;
            background: transparent;
        }
        .signal-studio .p-diagram-transform-handle {
            display: none;
        }
        .signal-studio p-diagram-node {
            --p-diagram-node-border-radius: 16px;
        }
        .signal-studio p-diagram-node > .p-diagram-shape > rect {
            fill: transparent;
            stroke: transparent;
        }
        .signal-studio .signal-card {
            width: 100%;
            height: 100%;
            border: 1px solid transparent;
            border-radius: var(--p-diagram-node-border-radius, 8px);
            background:
                var(--signal-face) padding-box,
                var(--signal-rim) border-box;
            overflow: hidden;
        }
        .signal-studio .signal-card[data-tone='warm'] {
            --signal-rim: linear-gradient(130deg, var(--signal-b), color-mix(in srgb, var(--signal-b) 25%, var(--signal-surface)));
        }
        .signal-studio .signal-card[data-tone='cool'] {
            --signal-rim: linear-gradient(130deg, var(--signal-a), color-mix(in srgb, var(--signal-a) 25%, var(--signal-surface)));
        }
        .signal-studio .signal-card[data-featured='true'] {
            --signal-face: linear-gradient(135deg, color-mix(in srgb, var(--signal-a) 15%, var(--signal-surface)), color-mix(in srgb, var(--signal-b) 14%, var(--signal-surface)));
            border-width: 2px;
        }
        .signal-studio .signal-card strong {
            font-size: 16px;
            line-height: 1.3;
            font-weight: 650;
            letter-spacing: -0.02em;
        }
        .signal-studio .signal-node-icon {
            width: 34px;
            height: 34px;
            flex-shrink: 0;
            display: grid;
            place-items: center;
            color: var(--signal-a);
            background: var(--signal-tint);
            border-radius: 10px;
        }
        .signal-studio .signal-card[data-tone='warm'] .signal-node-icon {
            color: var(--signal-b-ink);
            background: color-mix(in srgb, var(--signal-b) 10%, var(--signal-surface));
        }
        .signal-studio .signal-node-detail {
            font-size: 13px;
            line-height: 1.5;
            color: var(--signal-muted);
        }
        .signal-studio .signal-node-footer {
            border-top: 1px solid color-mix(in srgb, var(--signal-a) 12%, var(--signal-border));
            font-size: 11px;
            line-height: 1.4;
            color: var(--signal-muted);
        }
        .signal-studio .signal-node-footer .diagram-demo-icon {
            font-size: 11px;
        }
        .signal-studio .signal-recipe span {
            font-size: 10px;
            padding: 3px 6px;
            border: 1px solid var(--signal-border);
            border-radius: 4px;
            color: var(--signal-text);
            background: var(--signal-surface);
        }
        .signal-studio [data-connector-id='document-context'],
        .signal-studio [data-connector-id='review-response'] {
            --p-diagram-connector-color: color-mix(in srgb, var(--signal-b-ink) 65%, var(--signal-muted));
        }
        .signal-studio .signal-dock {
            background: var(--signal-surface);
            border-radius: 12px;
            box-shadow: 0 8px 26px color-mix(in srgb, var(--p-surface-950) 16%, transparent);
        }
        .signal-studio .signal-dock button {
            width: 32px;
            height: 34px;
            padding: 7px;
        }
        .signal-studio .signal-dock .diagram-demo-icon {
            font-size: 13px;
        }
        .signal-studio .signal-divider {
            height: 18px;
            width: 1px;
            background: var(--signal-border);
            margin-inline: 2px;
        }
        .signal-studio .signal-zoom {
            min-width: 40px;
            text-align: center;
            font-size: 11px;
            font-variant-numeric: tabular-nums;
        }
        .signal-studio .signal-next {
            font-size: 12px;
        }
        .signal-studio .signal-footer {
            border-top: 1px solid var(--signal-border);
            color: var(--signal-muted);
            font-size: 12px;
        }
        .signal-studio .signal-footer button {
            font-size: 12px;
        }
        .signal-studio[data-gradients='false'] .signal-workspace {
            background: var(--signal-canvas);
        }
        .signal-studio[data-gradients='false'] :is(.signal-brand, .signal-card) {
            background: var(--signal-surface);
            border-color: var(--signal-border);
        }
        @container (max-width: 600px) {
            .signal-studio .signal-instruction {
                max-width: 160px;
            }
            .signal-studio p-diagram-viewport {
                height: 360px;
            }
            .signal-studio .signal-dock-row {
                gap: 12px;
                padding-inline: 6px;
            }
            .signal-studio .signal-dock {
                gap: 0;
                padding: 4px;
            }
            .signal-studio .signal-dock button {
                width: 29px;
                height: 34px;
            }
            .signal-studio .signal-divider {
                margin-inline: 1px;
            }
            .signal-studio .signal-zoom {
                min-width: 34px;
            }
        }
        @media (forced-colors: active) {
            .signal-studio .signal-card,
            .signal-studio .signal-brand {
                background: Canvas;
                border-color: CanvasText;
            }
            .signal-studio .signal-dock {
                border: 1px solid CanvasText;
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class StylingAndThemingBuildAGradientStudioDoc {
    code1 = {
        scss: `.signal-studio {
    --signal-a: light-dark(#087e96, #67e8f9);
    --signal-b: light-dark(#7c3aed, #c4b5fd);
    --signal-surface: var(--p-content-background);
    --signal-face: linear-gradient(135deg, color-mix(in srgb, var(--signal-a) 6%, var(--signal-surface)), var(--signal-surface) 65%);
    --signal-rim: linear-gradient(130deg, var(--signal-a), var(--signal-b));
    --p-diagram-node-border-radius: 16px;
}

.signal-studio .signal-card {
    border: 1px solid transparent;
    border-radius: var(--p-diagram-node-border-radius, 8px);
    background:
        var(--signal-face) padding-box,
        var(--signal-rim) border-box;
}`
    };

    readonly store = signal(createStore());
    readonly root = viewChild(DiagramRoot);
    readonly palette = signal<'spectrum' | 'theme'>('spectrum');
    readonly gradients = signal(true);
    readonly revision = signal(0);
    readonly editingOptions = { constraints: new Map(['events', 'knowledge', 'compose', 'review', 'delivery'].map((id) => [id, { resize: false, rotate: false }])) };
    private framed: { root: DiagramRoot; compact: boolean } | undefined;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
        effect(() => {
            const root = this.root();

            if (!root) return;

            const size = root.interaction().size;

            if (!size.width || !size.height) return;

            const compact = size.width < 600;

            if (this.framed?.root === root && this.framed.compact === compact) return;

            this.framed = { root, compact };
            untracked(() => {
                if (compact) {
                    root.session().zoomAt(1);
                    root.session().reveal('compose');
                } else root.session().fit();
            });
        });
    }
    zoom(root: DiagramRoot): number {
        return Math.round(root.interaction().viewport.zoom * 100);
    }
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    next(root: DiagramRoot): void {
        const ids = this.snapshot().nodes.map((node) => node.id);

        if (!ids.length) return;

        const index = ids.indexOf(root.interaction().selectedIds[0] ?? '');
        const id = ids[(index + 1) % ids.length];

        root.session().setTool('select');
        root.session().select([id]);
        root.session().focus(id);
        root.session().zoomAt(1);
        root.session().reveal(id);
    }
    status(root: DiagramRoot): string {
        const snapshot = this.snapshot();
        const selected = snapshot.nodes.find((node) => node.id === root.interaction().selectedIds[0]);

        if (!snapshot.nodes.length) return 'Empty sample graph · Reset graph to restore the pipeline.';

        return selected ? selected.data?.['title'] + ' selected · Alt + Arrow to move.' : 'Sample graph · ' + snapshot.nodes.length + ' nodes, ' + snapshot.connectors.length + ' connections · No services connected.';
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
    }
}
