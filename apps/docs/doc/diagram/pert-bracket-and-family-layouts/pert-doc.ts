import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, layeredDiagramLayout } from '@openng/optimus-ui/diagram';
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

function model(buildDuration = 5): DiagramModel {
    const activities = [
        { id: 'Discover', duration: 2, predecessors: [] },
        { id: 'Design', duration: 4, predecessors: ['Discover'] },
        { id: 'Procure', duration: 3, predecessors: ['Discover'] },
        { id: 'Build', duration: buildDuration, predecessors: ['Design', 'Procure'] },
        { id: 'Verify', duration: 2, predecessors: ['Build'] },
        { id: 'Launch', duration: 0, predecessors: ['Verify'] }
    ];
    const finish = new Map<string, number>();
    const nodes = cards(activities.map((activity) => activity.id));
    const pairs: [string, string][] = [];

    activities.forEach((activity, i) => {
        const earliest = Math.max(
            0,
            ...activity.predecessors.map((id) => {
                const value = finish.get(id);

                if (value === undefined) throw Error('Activities must be in predecessor order.');

                return value;
            })
        );

        finish.set(activity.id, earliest + activity.duration);
        nodes[i].data = { title: activity.id, duration: activity.duration, detail: activity.duration + ' days · earliest ' + earliest };
        activity.predecessors.forEach((id) => pairs.push([id, activity.id]));
    });

    return graph(nodes, pairs);
}

function initialOptions(): DiagramLayoutOptions {
    return { direction: 'right' };
}

@Component({
    selector: 'diagram-pert-bracket-and-family-layouts-pert-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Activity-on-node dependencies include two inputs to Build and a zero-duration launch milestone. Toggle the Build duration to recalculate the schedule text.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="pertlayout-control-1"
                            ><span id="pertlayout-control-1-label">Direction</span
                            ><p-select
                                ariaLabelledBy="pertlayout-control-1-label"
                                inputId="pertlayout-control-1"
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

                    <section class="scenarios basis-full min-w-0" aria-label="Application schedule">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Application schedule</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleDuration()">Toggle Build 5 / 8 days</button>
                        </div>
                    </section>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Activity-on-node dependencies include two inputs to Build and a zero-duration launch milestone. Text shows this fictional application schedule; toggle Build duration to recalculate it. Layout ranks dependencies; it does not
                    calculate dates, slack or a critical path.
                </p>
                <div *pDiagramNodeDef="let node = node" class="node-copy p-2 grid gap-1 text-center">
                    <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong
                    ><small class="text-xs font-normal leading-[1.4]">{{ node.data?.['detail'] }}</small>
                </div>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="PertLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                This activity-on-node graph uses <i>layeredDiagramLayout</i>. Discover precedes Design and Procure, Build waits for both, and Launch is a zero-duration milestone. The application calculates earliest starts from predecessor finishes;
                its small finish-to-start example assumes zero lags and one numeric day unit. Toggle the duration of Build, then Run to arrange the same dependencies.
            </p>
            <p>
                There is <b>no pertDiagramLayout provider</b>. The layout reads the geometry and the edges of the graph, not task durations. Duration labels and schedule arithmetic belong to the example. The calculation leaves out calendars, resource
                leveling, probabilistic estimates and an execution engine, so any critical-path highlighting or schedule validation in your application must use your own domain calculation.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PertBracketAndFamilyLayoutsPertDoc {
    readonly store = signal(createStore());
    readonly provider = layeredDiagramLayout;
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

    private changes = 0;
    toggleDuration(): void {
        const store = this.store();
        const duration = store.getRecord('nodes', 'Build')?.data?.['duration'] === 5 ? 8 : 5;
        const next = model(duration);

        store.transact({ id: 'duration-' + ++this.changes, origin: { kind: 'api' }, commands: next.nodes.map((node) => ({ kind: 'update', collection: 'nodes', id: node.id, changes: { data: node.data } })) });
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
