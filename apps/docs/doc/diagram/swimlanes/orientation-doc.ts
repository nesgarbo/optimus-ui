import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore, layoutDiagramPool } from '@openng/optimus-ui/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramModel, DiagramNodeRecord, DiagramPool } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, width = 120, height = 64): DiagramNodeRecord => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width, height },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title }
    });
    const pool: DiagramPool = {
        orientation: 'horizontal',
        length: 360,
        lanes: [
            { id: 'intake', name: 'Intake', size: 160, minSize: 120 },
            { id: 'fulfillment', name: 'Fulfillment', size: 160, minSize: 120 }
        ],
        phases: []
    };
    const layout = layoutDiagramPool(pool);
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'pool-orientation-demo-document',
        pages: [{ id: 'page', name: 'Request delivery' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { ...node('pool', 'Customer delivery', 40, 40, layout.bounds.width, layout.bounds.height), type: 'pool', pool, container: { sizing: 'fixed', clip: true } },
            ...layout.lanes.map((lane) => ({
                ...node(lane.id, pool.lanes.find((item) => item.id === lane.id)!.name, lane.bounds.x, lane.bounds.y, lane.bounds.width, lane.bounds.height),
                type: 'lane',
                parentId: 'pool',
                laneOf: 'pool',
                container: { sizing: 'fixed' as const, clip: true }
            })),
            { ...node('request', 'Review request', 120, 40, 96, 48), parentId: 'intake' },
            { ...node('shipped', 'Deliver request', 280, 40, 96, 48), parentId: 'fulfillment' }
        ],
        connectors: [
            { id: 'handoff', type: 'orthogonal', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'shipped' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Pool orientation fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-swimlanes-orientation-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>The example opens with two lanes and a connector between their tasks. Apply Horizontal or Vertical to the same saved pool, then Fit. Compare the top and left participant headers without rebuilding the model.</p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Pool orientation controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Pool orientation actions">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="poolorientation-control-1"
                                ><span id="poolorientation-control-1-label">Pool orientation</span
                                ><p-select
                                    ariaLabelledBy="poolorientation-control-1-label"
                                    inputId="poolorientation-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Pool orientation"
                                    [options]="orientations"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="orientation()"
                                    (ngModelChange)="orientation.set($event)"
                                    appendTo="body" /></label
                            ><label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="poolorientation-control-2"
                                ><span id="poolorientation-control-2-label">Participant header</span
                                ><p-select
                                    ariaLabelledBy="poolorientation-control-2-label"
                                    inputId="poolorientation-control-2"
                                    class="w-44 max-w-full"
                                    ariaLabel="Participant header"
                                    [options]="headers"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="header()"
                                    (ngModelChange)="header.set($event)"
                                    appendTo="body" /></label
                            ><button pButton class="demo-action" type="button" (click)="apply(root)">Apply pool layout</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Start with the finished two-lane pool. Apply Horizontal or Vertical to the same saved pool, then Fit the changed shape. Participant headers can sit on top or left. The layout owns lane geometry; task orientation stays
                        unchanged.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Pool orientation canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The <i>pool</i> of a node holds ordered <i>lanes</i> and <i>phases</i>. The ID of a lane refers to a real container node whose <i>parentId</i> and <i>laneOf</i> point to the pool. A direct child of a lane uses that lane as its
                <i>parentId</i>, and an optional <i>phaseId</i> assigns it to a phase. Nested descendants inherit the placement and do not repeat the phase membership. The dimensions of the pool and of every lane must match
                <i>layoutDiagramPool(pool)</i>; a lane record cannot be moved, rotated, duplicated or reparented on its own.
            </p>
        </app-docsectiontext>
        <app-code [code]="codes[0]" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The public entry exports the pool types, the layout function and the swimlane editor of the session. The viewport includes its authoring tools, so no lane provider is needed. A complete pool is created atomically with
                <i>session.swimlanes.execute(&#123; kind: 'create', node &#125;)</i>, which also creates the lane records that the layout owns. The fixtures on this page contain those records, with the layout bounds, before the store is created.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Pool setting</th>
                            <th>Default / meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>orientation</i></td>
                            <td>Required. Horizontal stacks lanes vertically and phases horizontally; Vertical swaps these axes.</td>
                        </tr>
                        <tr>
                            <td><i>headerPosition</i></td>
                            <td>Omitted or top puts the participant strip above; left puts it at the left edge.</td>
                        </tr>
                        <tr>
                            <td><i>headerSize</i></td>
                            <td>32 participant-header units; zero hides the strip.</td>
                        </tr>
                        <tr>
                            <td><i>laneHeaderSize</i></td>
                            <td>80 lane-header units; zero hides the strip.</td>
                        </tr>
                        <tr>
                            <td><i>phaseHeaderSize</i></td>
                            <td>28 with phases; there is no phase strip when <i>phases</i> is empty. Zero hides it.</td>
                        </tr>
                        <tr>
                            <td><i>length</i></td>
                            <td>Explicit along-axis content extent of a lane-only pool; the phase sizes decide that extent when phases exist.</td>
                        </tr>
                        <tr>
                            <td>Lane and phase <i>size</i> / <i>minSize</i></td>
                            <td>Finite sizes of at least 32, further restricted by a supplied minimum. A pool needs at least one lane; lane contents may be empty.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The default rendering uses the pool and lane data with layout-local header geometry. A <i>pDiagramNodeDef</i> or a registered component for the type replaces the default content, headers included; it is not a positioned header slot,
                so the host must lay the replacement out inside the pool or lane bounds. Keep ordinary task templates apart from the pool and lane types. Moving or rotating a pool, and nesting it where it is compatible, use the ordinary editor.
                Changing the orientation transposes the placement of the content and keeps the orientation of each task.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SwimlanesOrientationDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        root.interaction();
        const pool = this.snapshot().nodes.find((node) => node.id === 'pool')?.pool;

        return pool ? pool.orientation + ' · ' + pool.lanes.length + ' lanes · ' + pool.phases.length + ' phases · content length ' + pool.length + (this.feedback() ? ' · ' + this.feedback() : '') : 'Pool missing; Reset restores it.';
    }
    readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
    readonly header = signal<'top' | 'left'>('top');
    readonly orientations = [
        { label: 'Horizontal lanes', value: 'horizontal' },
        { label: 'Vertical lanes', value: 'vertical' }
    ];
    readonly headers = [
        { label: 'Top header', value: 'top' },
        { label: 'Left header', value: 'left' }
    ];
    apply(root: DiagramRoot): void {
        const result = root.session().swimlanes.execute({ kind: 'update', poolId: 'pool', changes: { orientation: this.orientation(), headerPosition: this.header() } });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Pool layout ' + result.status + '; Fit shows the new extents.');
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.orientation.set('horizontal');
        this.header.set('top');
    }

    readonly codes = [
        {
            typescript: `import { layoutDiagramPool } from '@openng/optimus-ui/diagram';
import type { DiagramPool } from '@openng/optimus-ui/types/diagram';

const pool: DiagramPool = {
    orientation: 'horizontal',
    length: 360,
    lanes: [
        { id: 'intake', name: 'Intake', size: 160, minSize: 120 },
        { id: 'fulfillment', name: 'Fulfillment', size: 160, minSize: 120 }
    ],
    phases: []
};
const geometry = layoutDiagramPool(pool);`
        }
    ];
}
