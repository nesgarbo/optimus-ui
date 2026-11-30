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
    return names.map((title, i) => ({
        id: title,
        pageId: 'page',
        layerId: 'layer',
        type: 'rectangle',
        bounds: { x: 40 + (i % 3) * 180, y: 50 + Math.floor(i / 3) * 110, width: 140, height: 64 },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title: title.replaceAll('-', ' ') }
    }));
}

function createStore() {
    const result = createDiagramStore(model());

    if (result.ok === false) throw Error('Invalid layout fixture.');

    return result.value;
}

function model(): DiagramModel {
    return graph(cards(['Input-A', 'Input-B', 'Hidden-A', 'Hidden-B', 'Output']), [
        ['Input-A', 'Hidden-A'],
        ['Input-A', 'Hidden-B'],
        ['Input-B', 'Hidden-A'],
        ['Input-B', 'Hidden-B'],
        ['Hidden-A', 'Output'],
        ['Hidden-B', 'Output'],
        ['Input-A', 'Output'],
        ['Output', 'Hidden-A']
    ]);
}

function initialOptions(): DiagramLayoutOptions {
    return { direction: 'right', structured: { kind: 'neural', layers: [['Input-A', 'Input-B'], ['Hidden-A', 'Hidden-B'], ['Output']], recurrent: 'allow' } };
}

@Component({
    selector: 'diagram-grid-timeline-serpentine-and-neural-layouts-neural-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Explicit 2, 2 and 1 layers include several parents, a forward skip and one backward edge. Allow keeps that backward connection; Reject reports a diagnostic.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="neurallayout-control-1"
                            ><span id="neurallayout-control-1-label">Direction</span
                            ><p-select
                                ariaLabelledBy="neurallayout-control-1-label"
                                inputId="neurallayout-control-1"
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
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleRecurrent()">{{ recurrentLabel() }}</button>
                        </div>
                    </section>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Explicit 2 → 2 → 1 layers include multiple parents, a forward skip and one backward edge. Allow preserves that backward connection; Reject reports a diagnostic with no layout applied. This diagram does not train or execute a
                    network.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full" [class.container-title]="node.id === 'box'">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="NeuralLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Supply <i>kind: neural</i>, ordered <i>layers</i> of unit IDs and an explicit <i>recurrent</i> policy. The membership and order of the layers are authoritative. Empty layers reserve space, each ordered layer is centered across the
                other axis, and several inputs and forward skip edges are supported.
            </p>
            <p>
                The demo includes Output to Hidden-A. <i>recurrent: allow</i> keeps this backward edge without using it to rank nodes. Select <b>Reject recurrent edges</b> and run: <i>reject</i> reports backward, same-layer and self edges and leaves
                the existing layout intact. This is visual placement only, without weights, training, inference or network execution.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GridTimelineSerpentineAndNeuralLayoutsNeuralDoc {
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
    recurrentLabel(): string {
        const placement = this.options().structured;

        return placement?.kind === 'neural' && placement.recurrent === 'allow' ? 'Reject recurrent edges' : 'Allow recurrent edges';
    }
    toggleRecurrent(): void {
        this.options.update((options) => (options.structured?.kind === 'neural' ? { ...options, structured: { ...options.structured, recurrent: options.structured.recurrent === 'allow' ? 'reject' : 'allow' } } : options));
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
