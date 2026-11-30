import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, executeDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutExecutor, DiagramLayoutOptions, DiagramLayoutProvider, DiagramLayoutResult, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const rowProvider: DiagramLayoutProvider = {
    id: 'application-row',
    capabilities: { directions: ['right'], cycles: true, disconnected: true, compounds: 'rigid-scoped', measuredBodies: true, portsAndLabels: true, pinned: false, incremental: false },
    *create(input) {
        const positions: DiagramLayoutResult['positions'][number][] = [];
        let left = 0;
        const nodes = [...input.nodes].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

        for (const node of nodes) {
            positions.push({ id: node.id, x: node.position.x + left - node.footprint.x, y: node.position.y - node.footprint.y });
            left += node.footprint.width + (input.options.nodeGap ?? 32);
            yield { phase: 'coordinates', completed: positions.length, total: nodes.length };
        }

        return { version: 1, requestId: input.requestId, positions, diagnostics: [], reversedEdges: [] };
    }
};

const delayedExecutor: DiagramLayoutExecutor = (provider, input, progress) => {
    const execution = executeDiagramLayout(provider, input, progress);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    let rejectResult: (reason: Error) => void = () => {};

    const result = new Promise<DiagramLayoutResult>((resolve, reject) => {
        rejectResult = reject;
        void execution.result.then(
            (value) => {
                if (!stopped)
                    timer = setTimeout(() => {
                        if (!stopped) {
                            stopped = true;
                            resolve(value);
                        }
                    }, 1000);
            },
            (error: unknown) => {
                if (!stopped) {
                    stopped = true;
                    reject(error);
                }
            }
        );
    });

    return {
        result,
        cancel: () => {
            if (stopped) return;

            stopped = true;
            clearTimeout(timer);

            try {
                execution.cancel();
            } finally {
                rejectResult(Error('Application delivery cancelled.'));
            }
        }
    };
};

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'custom-layout',
        pages: [{ id: 'page', name: 'Custom execution' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Cards' }],
        nodes: ['Alpha', 'Beta', 'Gamma'].map((title, i) => ({
            id: title,
            pageId: 'page',
            layerId: 'layer',
            type: 'rectangle',
            bounds: { x: 50 + i * 180, y: 80 + i * 100, width: 140, height: 64 },
            rotation: 0,
            ports: [],
            labels: [],
            data: { title }
        })),
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw Error('Invalid custom fixture.');

    return result.value;
}

@Component({
    selector: 'diagram-layout-execution-and-ownership-stale-results-doc',
    imports: [DiagramModule, DiagramCommandButton, DiagramLayout, ButtonDirective, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                A small custom row provider computes locally and the application executor holds the result for one second. Cancel, commit a model edit, or inject a synthetic measured-body change during that window, and watch the obsolete result get
                rejected.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options" [provider]="provider" [executor]="executor">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Custom layout ownership controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Run and invalidate">
                        <button pButton class="demo-action" type="button" (click)="run(layout, root)" [disabled]="layout.state().status === 'running'">Run custom row</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="layout.cancel()" [disabled]="layout.state().status !== 'running'">Cancel</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="editDuringJob()" [disabled]="layout.state().status !== 'running'">Edit model during job</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="measureDuringJob(root)" [disabled]="layout.state().status !== 'running'">Change geometry during job</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="redo">Redo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset(layout)">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    A custom row provider computes locally; the application holds delivery for one second. Cancel, commit a model edit, or inject a synthetic measured-body change during that window. The obsolete row result cannot apply. The geometry
                    scenario changes a session measurement, not the saved graph.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Custom provider and stale result canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Edit the model during the job and Alpha receives its new position, which invalidates the old job. The geometry action injects a synthetic session measurement and changes no saved record. Both obsolete results are cancelled with a
                stale diagnostic, and the held row can never overwrite newer model or geometry work. Restart gives a clean fixture after either scenario. The deliberate delay is demonstration transport, not a performance measurement.
            </p>
            <p>
                Preparation captures an immutable version-1 input with the request ID, the model revision, the geometry revision, the page, the options, the measured units and the edges. Store commits and previews, geometry changes and policy changes
                invalidate active work. A change of provider or options cancels it as stale, and replacing the store, the session or the executor replaces and disposes the controller of the directive. A result is checked again against the current
                revisions, previews and policy before it is applied.
            </p>
            <p>
                A stale failure keeps the newer graph of the user; it does not roll that edit back to the old layout snapshot. If a layout has already submitted a controlled proposal, cancelling the computation does not cancel the proposal, which the
                host owns.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayoutExecutionAndOwnershipStaleResultsDoc {
    readonly store = signal(createStore());
    readonly options: DiagramLayoutOptions = { direction: 'right', nodeGap: 32 };
    readonly provider = rowProvider;
    readonly executor = delayedExecutor;
    private epoch = 0;
    private changes = 0;
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.epoch++;
            this.store().dispose();
        });
    }
    editDuringJob(): void {
        const store = this.store();
        const node = store.getRecord('nodes', 'Alpha');

        if (!node) return;

        store.transact({ id: 'edit-' + ++this.changes, origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: node.id, changes: { bounds: { ...node.bounds, x: node.bounds.x + 20 } } }] });
    }
    measureDuringJob(root: DiagramRoot): void {
        const bounds = root.session().geometry.nodes.get('Alpha')?.localBounds;

        if (bounds) root.session().geometry.measure('Alpha', { width: bounds.width + 20, height: bounds.height });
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

        return (
            state.status +
            ' · ' +
            (state.diagnostics[0]?.message ?? (state.status === 'running' ? 'Result delivery held for one second.' : 'Custom row ready.')) +
            ' · revision ' +
            this.store().revision +
            ' · geometry revision ' +
            root.session().geometry.revision +
            ' · Undo entries ' +
            this.store().historySize
        );
    }
    reset(layout: DiagramLayout): void {
        this.epoch++;
        layout.cancel();
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
    }
}
