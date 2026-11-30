import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramLayoutSettingsUI, DiagramModule, type DiagramRoot, layeredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutDirection, DiagramLayoutOptions, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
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

function cards(names: readonly string[]): DiagramNodeRecord[] {
    return names.map((title, i) => ({ id: title, pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x: 40 + (i % 3) * 180, y: 50 + Math.floor(i / 3) * 110, width: 140, height: 64 }, rotation: 0, ports: [], labels: [], data: { title } }));
}

function createStore() {
    const result = createDiagramStore(model());

    if (result.ok === false) throw Error('Invalid layout fixture.');

    return result.value;
}

function model(): DiagramModel {
    const nodes = cards(['Intake', 'Design', 'Build', 'Review', 'Launch', 'Audit']);

    nodes[1].ports = [{ id: 'out', position: { x: 140, y: 32 } }];
    nodes[2].rotation = 8;
    const result = graph(nodes, [
        ['Intake', 'Design'],
        ['Intake', 'Build'],
        ['Design', 'Review'],
        ['Build', 'Review'],
        ['Review', 'Launch']
    ]);

    result.connectors[2].source = { kind: 'node', nodeId: 'Design', portId: 'out' };
    result.connectors[2].labels = [{ id: 'handoff', text: 'Ready', position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -12 } }];

    return result;
}

function initialOptions(): DiagramLayoutOptions {
    return { direction: 'right', rankGap: 64, nodeGap: 32, componentGap: 96 };
}

@Component({
    selector: 'diagram-hierarchical-layout-directed-graph-doc',
    imports: [Accordion, AccordionPanel, AccordionHeader, AccordionContent, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, DiagramLayoutSettingsUI, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Run a directed graph that has a merge and a disconnected Audit card. The spacing includes the rotated Build body, a fixed port of Design and the Ready annotation. Use the scenarios to compare cycle handling and incompatible pins.</p>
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
                    <section class="scenarios basis-full min-w-0" aria-label="Placement scenarios">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Placement scenarios</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="addCycle()">Add return edge</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="conflictPins()">Pin coincident Intake / Audit</button>
                        </div>
                    </section>
                    <p-accordion class="demo-disclosure m-0 block min-w-0 basis-full [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Layout settings</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                    <p-diagram-layout-settings-ui
                                        pinId="Intake"
                                        pinLabel="Intake"
                                        [directions]="directions"
                                        [layout]="layout"
                                        [options]="options()"
                                        (optionsChange)="options.set($event)"
                                        [delegateRun]="true"
                                        (runRequested)="run(layout, root)"
                                    /></div></p-accordion-content></p-accordion-panel
                    ></p-accordion>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Run a directed graph with a merge and a disconnected Audit card. Spacing includes the rotated Build body, a fixed Design port and the Ready annotation. Use Placement scenarios to compare cycle handling and incompatible pins.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full" [class.container-title]="node.id === 'box'">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="LayeredLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Select <b>Run layout</b>, then Undo once. Design and Build both feed Review, and Audit is disconnected. The rotated Build card, the fixed port of Design and the Ready annotation all add to the measured clearance. Open
                <b>Layout settings</b> to change the direction, the rank gap, the order or the Intake pin, and run again.
            </p>
            <p>
                The source imports <i>DiagramLayout</i> and <i>layeredDiagramLayout</i> from the diagram entry point. Its options signal is bound to <i>[diagramLayout]</i>. <i>DiagramLayoutSettingsUI</i> is an optional part outside the base UI
                module. The same <i>options()</i> value feeds the directive and the settings, and <i>optionsChange</i> updates that signal. <i>delegateRun</i> emits <i>runRequested</i>, which lets the demo Fit after a successful result; without
                delegation the settings call the <i>run()</i> of the directive themselves.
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
export class HierarchicalLayoutDirectedGraphDoc {
    readonly store = signal(createStore());
    readonly provider = layeredDiagramLayout;
    readonly options = signal<DiagramLayoutOptions>(initialOptions());

    readonly directions: { label: string; value: DiagramLayoutDirection }[] = [
        { label: 'Down', value: 'down' },
        { label: 'Right', value: 'right' },
        { label: 'Up', value: 'up' },
        { label: 'Left', value: 'left' }
    ];
    private changes = 0;
    addCycle(): void {
        if (this.store().getRecord('connectors', 'return')) return;

        this.store().transact({
            id: 'cycle-' + ++this.changes,
            origin: { kind: 'api' },
            commands: [
                { kind: 'add', collection: 'connectors', record: { id: 'return', pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: 'Launch' }, target: { kind: 'node', nodeId: 'Intake' }, waypoints: [], labels: [] } }
            ]
        });
    }
    conflictPins(): void {
        const anchor = this.store().getRecord('nodes', 'Intake');

        if (!anchor) return;

        this.store().transact({ id: 'coincident-' + ++this.changes, origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'Audit', changes: { bounds: { ...anchor.bounds } } }] });
        this.options.update((options) => ({ ...options, pinnedIds: ['Intake', 'Audit'] }));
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
