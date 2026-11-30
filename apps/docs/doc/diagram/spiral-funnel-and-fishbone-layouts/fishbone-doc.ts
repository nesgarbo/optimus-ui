import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, specializedDiagramLayout } from '@openng/optimus-ui/diagram';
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
    const nodes = cards(['Tail', 'Delay', 'People', 'Process', 'Training', 'Approvals', 'spine-1', 'spine-2', 'joint-training', 'joint-approvals']);

    for (const node of nodes)
        if (node.id.startsWith('spine-') || node.id.startsWith('joint-')) {
            node.type = 'ellipse';
            node.bounds = { ...node.bounds, width: 12, height: 12 };
            node.data = { title: '' };
        }

    return graph(nodes, [
        ['Tail', 'spine-1'],
        ['spine-1', 'spine-2'],
        ['spine-2', 'Delay'],
        ['People', 'joint-training'],
        ['Training', 'joint-training'],
        ['joint-training', 'spine-1'],
        ['Process', 'joint-approvals'],
        ['Approvals', 'joint-approvals'],
        ['joint-approvals', 'spine-2']
    ]);
}

function initialOptions(): DiagramLayoutOptions {
    return {
        direction: 'right',
        specialized: {
            kind: 'fishbone',
            tailId: 'Tail',
            effectId: 'Delay',
            branches: [
                { junctionId: 'spine-1', categoryId: 'People', causes: [{ id: 'Training', junctionId: 'joint-training' }] },
                { junctionId: 'spine-2', categoryId: 'Process', causes: [{ id: 'Approvals', junctionId: 'joint-approvals' }] }
            ]
        }
    };
}

@Component({
    selector: 'diagram-spiral-funnel-and-fishbone-layouts-fishbone-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Two categories alternate sides of a directed spine that ends at Delay. Small circles are authored junctions and every bone is a saved connector.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="fishbonelayout-control-1"
                            ><span id="fishbonelayout-control-1-label">Direction</span
                            ><p-select
                                ariaLabelledBy="fishbonelayout-control-1-label"
                                inputId="fishbonelayout-control-1"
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
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Two categories alternate sides of a directed spine ending at Delay. Small circles are authored junctions and every bone is a saved connector. Causes are direct, with one category level; no causal semantics are inferred.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full" [class.container-title]="node.id === 'box'">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="FishboneLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Supply <i>kind: fishbone</i>, a <i>tailId</i>, an <i>effectId</i> and ordered <i>branches</i>. Each branch names a <i>junctionId</i>, a <i>categoryId</i> and direct <i>causes</i>, each with its own <i>id</i> and <i>junctionId</i>. All
                IDs must be distinct saved scope units.
            </p>
            <p>
                Author the directed spine Tail, spine-1, spine-2, Delay. People connects through joint-training to spine-1, and Training connects to that joint. Process and Approvals follow the same pattern on spine-2. These are real saved connectors
                and small junction nodes, not decorative bones that a template adds. Missing, extra, duplicate or reversed relationships fail.
            </p>
            <p>
                Categories alternate sides, and measured branch blocks reserve space around the collinear spine. The supported profile has one category level with direct causes; nested cause records and inferred causal meaning are not supported. The
                four directions rotate the placement, including growth of the effect to the left, and connector routing stays separate.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SpiralFunnelAndFishboneLayoutsFishboneDoc {
    readonly store = signal(createStore());
    readonly provider = specializedDiagramLayout;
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
