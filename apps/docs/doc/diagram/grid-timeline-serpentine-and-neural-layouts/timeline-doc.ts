import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, structuredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutDirection, DiagramLayoutOptions, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';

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

function cards(names: readonly string[]): DiagramNodeRecord[] {
    return names.map((title, i) => ({ id: title, pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x: 40 + (i % 3) * 180, y: 50 + Math.floor(i / 3) * 110, width: 140, height: 64 }, rotation: 0, ports: [], labels: [], data: { title } }));
}

function createStore() {
    const result = createDiagramStore(model());

    if (result.ok === false) throw Error('Invalid layout fixture.');

    return result.value;
}

function model(): DiagramModel {
    const nodes = cards(['Founded', 'Launch', 'Mobile', 'Research', 'Global']);
    const times = [2018, 2020, 2020, 2019, 2024];

    nodes.forEach((node, i) => {
        node.data = { title: node.id, detail: String(times[i]) };
    });

    return graph(nodes, []);
}

function initialOptions(): DiagramLayoutOptions {
    return {
        direction: 'right',
        structured: {
            kind: 'timeline',
            origin: 2018,
            scale: 140,
            events: [
                { id: 'Founded', time: 2018, lane: 0 },
                { id: 'Launch', time: 2020, lane: 0 },
                { id: 'Mobile', time: 2020, lane: 0 },
                { id: 'Research', time: 2019, lane: 1 },
                { id: 'Global', time: 2024, lane: 0 }
            ]
        }
    };
}

@Component({
    selector: 'diagram-grid-timeline-serpentine-and-neural-layouts-timeline-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Fictional project events use a numeric year axis. Launch and Mobile share the year 2020 and receive separate tracks.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="timelinelayout-control-1"
                            ><span id="timelinelayout-control-1-label">Direction</span
                            ><p-select
                                ariaLabelledBy="timelinelayout-control-1-label"
                                inputId="timelinelayout-control-1"
                                class="w-44 max-w-full"
                                ariaLabel="Layout direction"
                                [options]="directions"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="options().direction"
                                (ngModelChange)="setDirection($event)"
                                appendTo="body"
                        /></label>
                        <button pButton class="demo-action" type="button" (click)="run(layout, root)" [disabled]="layout.state().status === 'running'">Run layout</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="layout.cancel()" [disabled]="layout.state().status !== 'running'">Cancel</button>
                    </diagram-demo-control-row>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="redo">Redo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset(layout)">Restart example</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Placement scenarios">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Placement scenarios</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleScale()">Toggle 70 / 140 px per year</button>
                        </div>
                    </section>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Fictional project events use a numeric year axis. Launch and Mobile share time 2020 and receive separate tracks. The axis stays exact; reducing scale may require more tracks. Dates and captions are application data.
                </p>
                <div *pDiagramNodeDef="let node = node" class="node-copy p-2 grid gap-1 text-center">
                    <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong
                    ><small class="text-xs font-normal leading-[1.4]">{{ node.data?.['detail'] }}</small>
                </div>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="TimelineLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Supply <i>kind: timeline</i>, a finite <i>origin</i>, a positive <i>scale</i> and <i>events</i> with an <i>id</i>, a finite numeric <i>time</i> and an integer <i>lane</i>. The fictional project uses years with the origin 2018 and 140
                pixels per year. Your application converts dates, labels and calendars into this numeric input.
            </p>
            <p>
                The footprint centers lie at <i>(time - origin) * scale</i> on the main axis of the scope, negated for Up and Left. Launch and Mobile share 2020, so separate tracks keep that exact coordinate. Toggle the scale and compare the track
                use: the layout never stretches or shifts the time axis to avoid a collision.
            </p>
            <p>
                Within a lane, events are sorted by time and then by stable ID and use the first compatible track. Measured intervals plus the clearance of labels and units decide when a track is reused. This greedy policy can use more tracks than an
                optimal partition, and missing inner lanes reserve space. The scale is finite, greater than zero and at most 1,000,000, and the lanes are integers from 0 to 1,999. <i>rankGap</i> is rejected because the scale owns the main-axis
                spacing, and the containment must already include the mapped axis.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GridTimelineSerpentineAndNeuralLayoutsTimelineDoc {
    readonly store = signal(createStore());
    readonly provider = structuredDiagramLayout;
    readonly options = signal<DiagramLayoutOptions>(initialOptions());

    readonly directions: { label: string; value: DiagramLayoutDirection }[] = [
        { label: 'Down', value: 'down' },
        { label: 'Right', value: 'right' },
        { label: 'Up', value: 'up' },
        { label: 'Left', value: 'left' }
    ];
    setDirection(value: DiagramLayoutDirection): void {
        this.options.update((options) => ({ ...options, direction: value }));
    }
    toggleScale(): void {
        this.options.update((options) => (options.structured?.kind === 'timeline' ? { ...options, structured: { ...options.structured, scale: options.structured.scale === 140 ? 70 : 140 } } : options));
    }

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
