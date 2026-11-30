import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, forceDiagramLayout } from '@openng/optimus-ui/diagram';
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

function cards(names: readonly string[]): DiagramNodeRecord[] {
    return names.map((title, i) => ({ id: title, pageId: 'page', layerId: 'layer', type: 'rectangle', bounds: { x: 40 + (i % 3) * 180, y: 50 + Math.floor(i / 3) * 110, width: 140, height: 64 }, rotation: 0, ports: [], labels: [], data: { title } }));
}

function createStore() {
    const result = createDiagramStore(model());

    if (result.ok === false) throw Error('Invalid layout fixture.');

    return result.value;
}

function model(): DiagramModel {
    return graph(cards(['Gateway', 'Search', 'Catalog', 'Orders', 'Payments', 'Metrics', 'Batch']), [
        ['Gateway', 'Search'],
        ['Gateway', 'Catalog'],
        ['Catalog', 'Orders'],
        ['Orders', 'Payments'],
        ['Payments', 'Catalog'],
        ['Search', 'Orders'],
        ['Metrics', 'Batch']
    ]);
}

function initialOptions(): DiagramLayoutOptions {
    return { force: { seed: 1, iterations: 150, idealLength: 120, convergence: 0.1 }, nodeGap: 32, componentGap: 96 };
}

@Component({
    selector: 'diagram-force-layout-cyclic-network-doc',
    imports: [DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>A service cycle and a disconnected Metrics and Batch component share this page. Run with a fixed seed, restart and repeat for the same initial inputs.</p>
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
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="!!options().pinnedIds?.length" (click)="togglePin()">Pin Gateway</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="!!options().incremental" (click)="toggleIncremental()">Use current positions</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="nextSeed()">Next seed</button>
                        </div>
                    </section>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    A service cycle and a disconnected Metrics / Batch component share this page. Run with a fixed seed, restart, and repeat for the same initial inputs. Pin Gateway to keep its exact position; incremental mode instead starts from
                    current positions.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full" [class.container-title]="node.id === 'box'">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="ForceNetwork canvas" [autoFit]="true" [virtualization]="{ overviewZoom: 0, maxNodes: 60, maxConnectors: 100 }" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Catalog to Orders to Payments to Catalog is a cycle, and Metrics to Batch is a separate component. Run explicitly, inspect both components and Undo once to restore the previous positions. <b>Pin Gateway</b> keeps its exact current
                position.
            </p>
            <p>
                Restart and repeat with the same seed to compare the same initial inputs. The determinism depends on the complete captured input: measured geometry, options and pins. <b>Use current positions</b> turns on incremental initialization,
                which deliberately changes that input, and <b>Next seed</b> changes only the unsigned seed. The result is a placement heuristic, not an optimal energy or a proof of fewest edge crossings.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForceLayoutCyclicNetworkDoc {
    readonly store = signal(createStore());
    readonly provider = forceDiagramLayout;
    readonly options = signal<DiagramLayoutOptions>(initialOptions());

    togglePin(): void {
        this.options.update((options) => ({ ...options, pinnedIds: options.pinnedIds?.length ? [] : ['Gateway'] }));
    }
    toggleIncremental(): void {
        this.options.update((options) => ({ ...options, incremental: !options.incremental }));
    }
    nextSeed(): void {
        this.options.update((options) => ({ ...options, force: { ...options.force, seed: ((options.force?.seed ?? 1) + 1) >>> 0 } }));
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
