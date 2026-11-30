import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createDiagramLayoutWorkerExecutor, createDiagramStore, DiagramCommandButton, DiagramLayout, DiagramModule, type DiagramRoot, executeDiagramLayout, layeredDiagramLayout } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutOptions, DiagramLayoutWorkerOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'worker-layout',
        pages: [{ id: 'page', name: 'Worker execution' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Graph' }],
        nodes: ['Intake', 'Design', 'Build', 'Review', 'Launch'].map((title, i) => ({
            id: title,
            pageId: 'page',
            layerId: 'layer',
            type: 'rectangle',
            bounds: { x: 40 + (i % 3) * 180, y: 50 + Math.floor(i / 3) * 110, width: 140, height: 64 },
            rotation: 0,
            ports: [],
            labels: [],
            data: { title }
        })),
        connectors: [
            ['Intake', 'Design'],
            ['Intake', 'Build'],
            ['Design', 'Review'],
            ['Build', 'Review'],
            ['Review', 'Launch']
        ].map(([source, target], i) => ({ id: 'edge-' + i, pageId: 'page', layerId: 'layer', type: 'straight', source: { kind: 'node', nodeId: source }, target: { kind: 'node', nodeId: target }, waypoints: [], labels: [] }))
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw Error('Invalid worker fixture.');

    return result.value;
}

type Transport = 'worker' | 'fallback' | 'failure';

@Component({
    selector: 'diagram-layout-execution-and-ownership-worker-asset-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, DiagramLayout, FormsModule, ButtonDirective, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Run the same graph through a dedicated module worker, then choose a simulated factory failure to compare an explicit fallback with a failure that has none. The worker file sits next to this component.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" #layout="diagramLayout" [store]="store()" pageId="page" [diagramLayout]="options()" [provider]="provider" [executor]="executor()">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Worker layout controls">
                    <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Transport and execution">
                        <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="workerexecution-control-1"
                            ><span id="workerexecution-control-1-label">Execution path</span
                            ><p-select
                                ariaLabelledBy="workerexecution-control-1-label"
                                inputId="workerexecution-control-1"
                                class="w-44 max-w-full"
                                ariaLabel="Execution path"
                                [options]="paths"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="transport()"
                                (ngModelChange)="choose($event)"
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
                    A new module worker is created for each explicit job. The two simulated worker failures teach configured fallback versus preserved graph on failure; they do not test your site's CSP. Cancel a running job, or Undo one committed
                    arrangement.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Consumer-owned worker execution canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(layout, root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>createDiagramLayoutWorkerExecutor</i> takes <b>one options object</b>. <i>createWorker</i> returns a new dedicated module worker for each job, from the adjacent <i>layout.worker.ts</i> asset. Include that file in the worker
                compilation of your application and deploy the emitted asset with it. The URL is application-owned: the base Diagram styles and UI module do not provide one.
            </p>
            <p>Save the worker file shown below next to the component, and keep the relative URL in the component aligned with its file name and your worker build setup.</p>
        </app-docsectiontext>
        <app-code [code]="workerCode" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Worker option</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>createWorker: () => Worker</i></td>
                            <td>Required. Return a fresh dedicated worker. The application owns the URL, the bundler output, the CSP and the deployment.</td>
                        </tr>
                        <tr>
                            <td><i>fallback?: DiagramLayoutExecutor</i></td>
                            <td>Omitted means a failure stays a failure. Pass <i>executeDiagramLayout</i> for an explicit cooperative main-thread fallback.</td>
                        </tr>
                        <tr>
                            <td><i>timeoutMs</i></td>
                            <td>Defaults to 30,000; the timeout of the worker response. It is not a timeout for an independently supplied fallback executor.</td>
                        </tr>
                        <tr>
                            <td><i>metrics</i></td>
                            <td>Optional callback with <i>computeMs</i>, <i>maxStepMs</i>, <i>transportMs</i> and <i>mode</i> (<i>worker</i> or <i>fallback</i>). Instrumentation is not a latency qualification.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The factory supports the <b>exact built-in provider instances</b>: layered, tree, mind map, radial, force, bracket, family, structured, specialized and Venn. A custom object that shares one of their IDs is rejected before a worker
                starts. For custom providers, use your own executor and worker protocol, or configure a fallback that can run their real <i>create</i> method.
            </p>
            <p>
                The normal path of the demo reports worker delivery or the configured fallback. The two simulated factory failures are labelled simulations: they do not prove your deployed <i>worker-src</i> policy. Worker construction, load, clone
                and protocol errors and a timeout can invoke the configured fallback. Cancellation terminates the current worker and cancels an active fallback; it never starts a fallback just to continue a cancelled job.
            </p>
            <p>
                The transport clears listeners and timers and terminates the dedicated worker on success, failure, cancellation and timeout. Do not reuse a shared worker that another feature owns. On the server no worker is created until an explicit
                browser Run action calls the factory; an application that calls it outside the browser must bring its own availability and fallback policy.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LayoutExecutionAndOwnershipWorkerAssetDoc {
    readonly workerCode = {
        typescript: `import { runDiagramLayoutWorker } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutWorkerRequest } from '@openng/optimus-ui/types/diagram';

self.onmessage = (event: MessageEvent<DiagramLayoutWorkerRequest>) => {
    runDiagramLayoutWorker(event.data, (message) => self.postMessage(message));
};
`
    };

    readonly store = signal(createStore());
    readonly options = signal<DiagramLayoutOptions>({ direction: 'right' });
    readonly provider = layeredDiagramLayout;
    readonly transport = signal<Transport>('worker');
    readonly paths: { label: string; value: Transport }[] = [
        { label: 'Module worker', value: 'worker' },
        { label: 'Simulated failure → fallback', value: 'fallback' },
        { label: 'Simulated failure, no fallback', value: 'failure' }
    ];
    readonly delivery = signal('No job started.');
    readonly executor = computed(() => {
        const transport = this.transport();
        const options: DiagramLayoutWorkerOptions = {
            createWorker: () => {
                if (transport !== 'worker') throw Error('Simulated worker factory failure.');

                return new Worker(new URL('./layout.worker', import.meta.url), { type: 'module' });
            },
            timeoutMs: 30000,
            ...(transport === 'failure' ? {} : { fallback: executeDiagramLayout }),
            metrics: (metrics) => this.delivery.set(metrics.mode === 'worker' ? 'Delivered by module worker.' : 'Delivered by cooperative main-thread fallback.')
        };

        return createDiagramLayoutWorkerExecutor(options);
    });
    private epoch = 0;
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.epoch++;
            this.store().dispose();
        });
    }
    choose(value: Transport): void {
        if (value !== 'worker' && value !== 'fallback' && value !== 'failure') return;

        this.epoch++;
        this.transport.set(value);
        this.delivery.set('Execution path selected; Run explicitly.');
    }
    async run(layout: DiagramLayout, root: DiagramRoot): Promise<void> {
        const epoch = ++this.epoch;

        this.delivery.set('Waiting for execution.');
        const state = await layout.run();

        if (epoch !== this.epoch) return;

        if (state?.status === 'committed' || state?.status === 'noop') root.session().fit();
        else if (state?.status === 'failed' || state?.status === 'cancelled') this.delivery.set('No layout positions applied.');
    }
    summary(layout: DiagramLayout, root: DiagramRoot): string {
        root.interaction();
        const state = layout.state();
        const progress = state.progress ? ' · ' + state.progress.phase + ' ' + state.progress.completed + '/' + state.progress.total : '';

        return state.status + progress + ' · ' + (state.diagnostics[0]?.message ?? this.delivery()) + ' · revision ' + this.store().revision + ' · Undo entries ' + this.store().historySize;
    }
    reset(layout: DiagramLayout): void {
        this.epoch++;
        layout.cancel();
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.options.set({ direction: 'right' });
        this.transport.set('worker');
        this.delivery.set('No job started.');
    }
}
