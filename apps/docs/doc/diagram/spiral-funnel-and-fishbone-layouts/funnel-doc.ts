import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { createDiagramFunnelGeometry, createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, specializedDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function graph(nodes: DiagramNodeRecord[], pairs: readonly (readonly [string, string])[]): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'layout-example',
        pages: [{ id: 'page', name: 'Layout example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Graph' }],
        nodes,
        connectors: pairs.map(([source, target], i) => ({
            id: 'edge-' + i,
            pageId: 'page',
            layerId: 'layer',
            type: 'straight',
            source: { kind: 'node', nodeId: source },
            target: { kind: 'node', nodeId: target },
            waypoints: [],
            labels: [],
            targetDecorator: { kind: 'arrow', size: 8 }
        }))
    };
}

function createStore() {
    const result = createDiagramStore(model());

    if (result.ok === false) throw Error('Invalid layout fixture.');

    return result.value;
}

function model(): DiagramModel {
    const stages = [
        { id: 'Visits', value: 1000 },
        { id: 'Leads', value: 600 },
        { id: 'Sales', value: 240 },
        { id: 'Retained', value: 80 }
    ];
    const geometry = createDiagramFunnelGeometry({ stages, maxWidth: 400, minWidth: 140, stageHeight: 100, gap: 64, padding: 12, direction: 'down' });

    if (geometry.ok === false) throw Error(geometry.message);

    const nodes: DiagramNodeRecord[] = geometry.stages.map((stage, i) => ({
        id: stage.id,
        pageId: 'page',
        layerId: 'layer',
        type: 'funnel-stage',
        bounds: { ...stage.bounds, x: 40 + i * 440, y: 60 },
        rotation: 0,
        ports: [
            { id: stage.id + '-entry', position: stage.entry },
            { id: stage.id + '-exit', position: stage.exit }
        ],
        labels: [],
        data: {
            title: stage.id,
            value: stage.value,
            polygon: stage.polygon.map((point) => point.x + ',' + point.y).join(' '),
            labelX: stage.labelBounds.x,
            labelY: stage.labelBounds.y,
            labelWidth: stage.labelBounds.width,
            labelHeight: stage.labelBounds.height
        }
    }));

    return graph(nodes, []);
}

function initialOptions(): DiagramLayoutOptions {
    return { direction: 'down', specialized: { kind: 'funnel', order: ['Visits', 'Leads', 'Sales', 'Retained'] } };
}

@Component({
    selector: 'diagram-spiral-funnel-and-fishbone-layouts-funnel-doc',
    imports: [DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Synthetic conversion counts build the saved trapezoid geometry first, and Run only arranges those measured stages.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <button pButton class="demo-action" type="button" (click)="run(layout, root)" [disabled]="layout.state().status === 'running'">Run layout</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="layout.cancel()" [disabled]="layout.state().status !== 'running'">Cancel</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="redo">Redo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset(layout)">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Synthetic conversion counts construct the saved trapezoid geometry first. Run only arranges those measured stages. Widths have a positive label floor; they do not encode area. Direction is fixed here so shape geometry and
                    placement use the same Down direction.
                </p>
                <div *pDiagramNodeDef="let node = node" class="funnel-stage relative" [style.width.px]="node.bounds.width" [style.height.px]="node.bounds.height">
                    <svg [attr.width]="node.bounds.width" [attr.height]="node.bounds.height" aria-hidden="true"><polygon [attr.points]="node.data?.['polygon']" /></svg>
                    <div
                        style="color: var(--p-text-color)"
                        class="funnel-label absolute grid content-center justify-items-center gap-1 text-center"
                        [style.left.px]="node.data?.['labelX']"
                        [style.top.px]="node.data?.['labelY']"
                        [style.width.px]="node.data?.['labelWidth']"
                        [style.height.px]="node.data?.['labelHeight']"
                    >
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong
                        ><span>{{ node.data?.['value'] }}</span>
                    </div>
                </div>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="FunnelLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The source calls <i>createDiagramFunnelGeometry</i> to build saved trapezoid nodes from synthetic nonincreasing counts. It renders the returned polygon and uses the interior label box and the entry and exit ports. A separate Run uses
                <i>specialized: &#123; kind: funnel, order &#125;</i> to position those measured stages. The layout never infers counts from sizes.
            </p>
            <p>
                The pure helper returns <i>&#123; ok: true, stages &#125;</i> or <i>&#123; ok: false, message &#125;</i>. Each stage has an <i>id</i>, a <i>value</i>, page-independent <i>bounds</i>, a local <i>polygon</i>, a local
                <i>labelBounds</i> and local <i>entry</i> and <i>exit</i> points. Build or update your node records from these descriptors before you run the placement. Custom funnel hit bounds stay conservative rectangles in the current editor.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Geometry input</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>stages</i></td>
                            <td>1 to 200 unique IDs; finite nonnegative nonincreasing values; the first value is positive.</td>
                        </tr>
                        <tr>
                            <td><i>maxWidth</i>, <i>minWidth</i>, <i>stageHeight</i></td>
                            <td>Required positive dimensions; maxWidth at least minWidth; bounded to 10,000.</td>
                        </tr>
                        <tr>
                            <td><i>gap</i></td>
                            <td>Default 24; finite, 0 to 10,000.</td>
                        </tr>
                        <tr>
                            <td><i>padding</i></td>
                            <td>Default 8; nonnegative and leaves a positive interior in minWidth and stageHeight.</td>
                        </tr>
                        <tr>
                            <td><i>direction</i></td>
                            <td>Default Down; all four directions reshape or reflect the descriptors. Use the same direction for the geometry and the layout.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The top widths are <i>minWidth + (maxWidth - minWidth) * value / firstValue</i>. The bottom of a stage matches the next top width, and the final bottom uses minWidth. Equal values make rectangular stages, and trailing zero values keep
                the label floor. The width is linear with a positive floor, so <b>the area is not proportional to the counts</b>. Conversion percentages and cumulative arithmetic belong to your application.
            </p>
            <p>
                The demo keeps Down fixed so that the geometry and the placement agree. Changing the direction on the layout alone would not reshape existing polygons or ports. A data or shape update is its own transaction, and arranging the
                resulting graph is a separate position-only Undo action.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            :host {
                --p-diagram-node-background: transparent;
                --p-diagram-node-border-color: transparent;
            }
            .funnel-stage polygon {
                fill: color-mix(in srgb, var(--p-primary-color) 18%, var(--p-content-background));
                stroke: var(--p-primary-color);
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpiralFunnelAndFishboneLayoutsFunnelDoc {
    readonly store = signal(createStore());
    readonly provider = specializedDiagramLayout;
    readonly options = signal<DiagramLayoutOptions>(initialOptions());

    private epoch = 0;
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.epoch++;
            this.store().dispose();
        });
    }
    async run(layout: DiagramLayout, root: DiagramRoot): Promise<void> {
        const epoch = ++this.epoch;
        const state = await layout.run();

        if (epoch !== this.epoch) return;

        if (state?.status === 'committed' || state?.status === 'noop') root.session().fit();
    }
    summary(layout: DiagramLayout, root: DiagramRoot): string {
        root.interaction();
        const state = layout.state();
        const progress = state.progress ? ' · ' + state.progress.phase + ' ' + state.progress.completed + '/' + state.progress.total : '';

        return state.status + progress + ' · revision ' + this.store().revision + ' · Undo entries ' + this.store().historySize + ' · ' + (state.diagnostics[0]?.message ?? 'Run changes positions only.');
    }
    reset(layout: DiagramLayout): void {
        this.epoch++;
        layout.cancel();
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.options.set(initialOptions());
    }
}
