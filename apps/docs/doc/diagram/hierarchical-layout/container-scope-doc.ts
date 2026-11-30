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

function model(): DiagramModel {
    const nodes = cards(['box', 'Intake', 'Review', 'Done', 'Outside']);

    nodes[0] = { ...nodes[0], bounds: { x: 40, y: 40, width: 760, height: 400 }, container: { padding: 32, containment: 'inside', sizing: 'fixed' }, data: { title: 'Delivery container' } };

    for (let i = 1; i <= 3; i++) {
        nodes[i].parentId = 'box';
        nodes[i].bounds = { x: 60 + (i - 1) * 200, y: 120, width: 140, height: 64 };
    }

    nodes[4].bounds = { x: 870, y: 170, width: 140, height: 64 };

    return graph(nodes, [
        ['Intake', 'Review'],
        ['Review', 'Done'],
        ['Done', 'Outside']
    ]);
}

function initialOptions(): DiagramLayoutOptions {
    return { direction: 'right', parentId: 'box', nodeGap: 32 };
}

@Component({
    selector: 'diagram-hierarchical-layout-container-scope-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Arrange the direct children of one container in its local frame while the card outside it stays where it is.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="scopedlayout-control-1"
                            ><span id="scopedlayout-control-1-label">Direction</span
                            ><p-select
                                ariaLabelledBy="scopedlayout-control-1-label"
                                inputId="scopedlayout-control-1"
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
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleScope()">{{ options().parentId ? 'Use page scope' : 'Use Delivery scope' }}</button>
                        </div>
                    </section>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Run inside Delivery: only its direct children move in local coordinates. Outside stays where it is. Page scope moves Delivery as one rigid unit and preserves child coordinates.</p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full" [class.container-title]="node.id === 'box'">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="ScopedLayout canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The Delivery scope arranges Intake, Review and Done in the local frame of the container. Outside stays unchanged and its crossing edge does not become a child in that scope. <b>Use page scope</b> instead treats Delivery as one rigid
                unit and keeps every child coordinate. A later run inside the container is a separate Undo unit.
            </p>
            <p>
                <i>parentId</i> needs a visible expanded container on the active page. Fixed inside containment subtracts the padding of the container and validates the final footprints. To return to the page scope, omit the optional
                <i>parentId</i> key; the demo removes it instead of capturing an explicit undefined value. A collapsed or missing container fails, and so does a pool or lane child scope, because swimlane layout owns those positions. A layout does not
                recursively reflow all containers, resize them to fit or arrange an arbitrary selection.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class HierarchicalLayoutContainerScopeDoc {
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
    toggleScope(): void {
        this.options.update((options) => {
            if (!options.parentId) return { ...options, parentId: 'box' };

            const { parentId: _parentId, ...pageOptions } = options;

            return pageOptions;
        });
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
