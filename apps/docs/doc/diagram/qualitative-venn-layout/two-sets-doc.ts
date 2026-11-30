import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, vennDiagramLayout } from '@openng/optimus-ui/diagram';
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

function createStore() {
    const result = createDiagramStore(model());

    if (result.ok === false) throw Error('Invalid layout fixture.');

    return result.value;
}

function model(): DiagramModel {
    const sets = ['Design', 'Code'];
    const colors = ['#2563eb', '#b45309', '#047857'];
    const nodes: DiagramNodeRecord[] = sets.map((id, i) => ({
        id,
        pageId: 'page',
        layerId: 'layer',
        type: 'ellipse',
        bounds: { x: 80 + i * 110, y: 80 + i * 80, width: 800, height: 800 },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title: id, circle: true, color: colors[i] }
    }));

    for (let mask = 0; mask < 1 << sets.length; mask++) {
        const included = sets.filter((_, i) => mask & (1 << i));

        nodes.push({
            id: 'region-' + mask,
            pageId: 'page',
            layerId: 'layer',
            type: 'rectangle',
            bounds: { x: 80 + (mask % 4) * 150, y: 1080 + Math.floor(mask / 4) * 90, width: 110, height: 68 },
            rotation: 0,
            ports: [],
            labels: [],
            data: { title: included.map((id) => id[0]).join('') || 'None', detail: mask === 0 ? 'Morgan' : mask === (1 << sets.length) - 1 ? 'Jordan' : '' }
        });
    }

    return graph(nodes, []);
}

function initialOptions(): DiagramLayoutOptions {
    return { direction: 'right', nodeGap: 8, venn: { sets: ['Design', 'Code'], members: Array.from({ length: 4 }, (_, mask) => ({ id: 'region-' + mask, sets: ['Design', 'Code'].filter((_, i) => mask & (1 << i)) })), padding: 10 } };
}

@Component({
    selector: 'diagram-qualitative-venn-layout-two-sets-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Two equal circles and one label for every exclusive region. Dragging can break the declared membership; Run restores the declared regions.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Layout execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="twosetvenn-control-1"
                            ><span id="twosetvenn-control-1-label">Direction</span
                            ><p-select
                                ariaLabelledBy="twosetvenn-control-1-label"
                                inputId="twosetvenn-control-1"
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
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="!!options().pinnedIds?.length" (click)="togglePin()">Pin Design</button>
                        </div>
                    </section>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    2 equal circles and one label for every exclusive region. Jordan belongs to all displayed sets; Morgan belongs to none. D = Design, C = Code, R = Research. Letter combinations label exact regions; areas are qualitative and carry
                    no counts. Dragging can break declared membership; Run restores the declared regions.
                </p>
                <ng-container *pDiagramNodeDef="let node = node">
                    @if (node.data?.['circle']) {
                        <div
                            style="border: 2px solid"
                            class="set-circle rounded-full pointer-events-none"
                            [style.width.px]="node.bounds.width"
                            [style.height.px]="node.bounds.height"
                            [style.border-color]="node.data['color']"
                            [style.background]="node.data['color'] + '18'"
                            [attr.aria-label]="node.data['title'] + ' set'"
                        ></div>
                    } @else {
                        <div
                            style="color: var(--p-text-color); background: var(--p-content-background); font-size: 2rem; line-height: 1.25"
                            class="region p-1 grid content-center justify-items-center gap-1 text-center"
                            [style.width.px]="node.bounds.width"
                            [style.height.px]="node.bounds.height"
                        >
                            <strong style="font-size: 2rem; line-height: 1.25" class="font-semibold wrap-anywhere">{{ node.data?.['title'] }}</strong
                            ><small class="text-xl font-normal leading-[1.4]">{{ node.data?.['detail'] }}</small>
                        </div>
                    }
                </ng-container>
                <p-diagram-viewport
                    style="height: 600px"
                    class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                    label="TwoSetVenn canvas"
                    [autoFit]="true"
                    [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }"
                />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>Design and Code have four exclusive regions, including the outside region. Jordan belongs to both sets and Morgan to neither. Run explicitly and inspect the labels after Fit. Undo restores all previous positions in one step.</p>
            <p>
                The source supplies <i>venn.sets: [Design, Code]</i> and a <i>members</i> entry for each region label. The <i>sets</i> of a label name exactly the circles that contain its <b>whole measured footprint</b>, and the label must lie
                outside every unlisted circle. An empty list means outside all displayed sets. Labels are saved rectangular nodes, not annotations on the set circles.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            :host {
                --p-diagram-node-background: transparent;
                --p-diagram-node-border-color: transparent;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class QualitativeVennLayoutTwoSetsDoc {
    readonly store = signal(createStore());
    readonly provider = vennDiagramLayout;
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

    togglePin(): void {
        this.options.update((options) => ({ ...options, pinnedIds: options.pinnedIds?.length ? [] : ['Design'] }));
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
