import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore, layoutDiagramPool } from '@openng/optimus-ui/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramModel, DiagramNodeRecord, DiagramPool, DiagramSwimlaneCommand } from '@openng/optimus-ui/types/diagram';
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
        id: 'lane-transfer-demo-document',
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

    if (result.ok === false) throw new Error('Invalid Lane transfer and removal fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-swimlanes-transfer-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                From Reset, try Remove Intake (reject if occupied) and compare it with Remove Intake and relocate content. Transfer Request into Fulfillment or out to page space, then Undo. Use Fit if the placed task is outside the current view.
                Removing a lane that is already empty is a different outcome.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Lane transfer and removal controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Lane transfer and removal actions">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="lanetransfer-control-1"
                                ><span id="lanetransfer-control-1-label">Content operation</span
                                ><p-select
                                    ariaLabelledBy="lanetransfer-control-1-label"
                                    inputId="lanetransfer-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Content operation"
                                    [options]="actions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="action()"
                                    (ngModelChange)="action.set($event)"
                                    appendTo="body" /></label
                            ><button pButton class="demo-action" type="button" (click)="apply(root)">Apply content operation</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="selectRequest(root)">Select request</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Transfer Review request into Fulfillment or out to page space with an explicit destination-local position. Start from Reset to compare occupied-lane removal rejection with relocation. Use Undo and Fit after transfer. The lane
                        records themselves are layout-owned.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Lane transfer and removal canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>transfer</i> takes <i>ids</i> and a destination <i>laneId</i> or <i>parentId</i> (null means page space), plus an optional, compatible <i>pageId</i>, <i>layerId</i> and <i>phaseId</i>. Without <i>position</i> the world geometry is
                rebased through the parents. With <i>position</i> the first normalized root is placed in destination-local coordinates and the whole cohort moves with it, including manual connector geometry that was reparented independently. Leaving
                a lane clears the phase membership. A partial move across pages cannot leave a connector spanning two pages. Use this command to enter and leave lanes, not a generic reparent.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Swimlane command</th>
                            <th>Purpose / explicit policy</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>create</i></td>
                            <td>A complete pool node; creates the pool and the lane records atomically.</td>
                        </tr>
                        <tr>
                            <td><i>update</i></td>
                            <td>Orientation, header settings or the length of a lane-only pool.</td>
                        </tr>
                        <tr>
                            <td><i>lane-insert</i> / <i>phase-insert</i></td>
                            <td>Insert a named, sized entry at an optional index.</td>
                        </tr>
                        <tr>
                            <td><i>lane-update</i> / <i>phase-update</i></td>
                            <td>Change the name and the size or minimum; lane updates also support collapse.</td>
                        </tr>
                        <tr>
                            <td><i>lane-order</i> / <i>phase-order</i></td>
                            <td>List every identity of that partition exactly once.</td>
                        </tr>
                        <tr>
                            <td><i>lane-remove</i></td>
                            <td>A lane with content needs a <i>relocateTo</i> lane of the same pool or an explicit <i>cascade</i>. The last lane requires removing the pool.</td>
                        </tr>
                        <tr>
                            <td><i>phase-remove</i></td>
                            <td>Assigned content needs <i>relocateTo</i> or <i>clearMembership</i>, and the remaining geometry must still fit. Removing the last phase keeps its extent as <i>length</i>.</td>
                        </tr>
                        <tr>
                            <td><i>remove</i></td>
                            <td>An explicit <i>cascade: true</i> removes the pool subtree and the connectors that touch it.</td>
                        </tr>
                        <tr>
                            <td><i>transfer</i></td>
                            <td>Compatible content ownership and placement, not the movement of a lane record on its own.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Relocation keeps the content and rejects a destination that cannot fit it. Cascade removes the incident edges, but it cannot leave a surviving navigation reference dangling. Inserting the first phase checks that the existing lane
                content fits the new extent. Always inspect the result and its diagnostics instead of assuming that every removal or transfer succeeds.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SwimlanesTransferDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        root.interaction();
        const request = this.snapshot().nodes.find((node) => node.id === 'request');
        const owner = request?.parentId ? (this.snapshot().nodes.find((node) => node.id === request.parentId)?.data?.['title'] ?? request.parentId) : 'page space';

        return (request ? 'Request owner: ' + owner : 'Request missing; Reset restores it.') + ' · swimlane state ' + root.session().swimlanes.getSnapshot().status + (this.feedback() ? ' · ' + this.feedback() : '');
    }
    readonly action = signal('transfer');
    readonly actions = [
        { label: 'Transfer request to Fulfillment', value: 'transfer' },
        { label: 'Move request to page space', value: 'egress' },
        { label: 'Remove Intake (reject if occupied)', value: 'remove' },
        { label: 'Remove Intake and relocate content', value: 'relocate' }
    ];
    selectRequest(root: DiagramRoot): void {
        root.session().select(['request']);
        root.session().focus('request');
    }
    apply(root: DiagramRoot): void {
        const command: DiagramSwimlaneCommand =
            this.action() === 'transfer'
                ? { kind: 'transfer', ids: ['request'], laneId: 'fulfillment', position: { x: 120, y: 40 } }
                : this.action() === 'egress'
                  ? { kind: 'transfer', ids: ['request'], parentId: null, position: { x: 550, y: 100 } }
                  : { kind: 'lane-remove', poolId: 'pool', id: 'intake', ...(this.action() === 'relocate' ? { relocateTo: 'fulfillment' } : {}) };
        const result = root.session().swimlanes.execute(command);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Content operation ' + result.status);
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
        this.action.set('transfer');
    }
}
