import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, DiagramSwimlanePropertiesUI, createDiagramStore, layoutDiagramPool } from '@openng/optimus-ui/diagram';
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
        phases: [
            { id: 'planning', name: 'Plan', size: 200, minSize: 120 },
            { id: 'delivery', name: 'Deliver', size: 200, minSize: 120 }
        ]
    };
    const layout = layoutDiagramPool(pool);
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'lane-phase-editing-demo-document',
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
            { ...node('request', 'Review request', 120, 40, 96, 48), parentId: 'intake', phaseId: 'planning' },
            { ...node('shipped', 'Deliver request', 320, 40, 96, 48), parentId: 'fulfillment', phaseId: 'delivery' }
        ],
        connectors: [
            { id: 'handoff', type: 'orthogonal', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'shipped' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Lanes and phases fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-swimlanes-lanes-phases-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, DiagramSwimlanePropertiesUI, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose a lane and Apply size in the properties part. Add a named lane, then Undo to remove it. Reverse the lanes or collapse the selected lane. The phase operations grow a partition, reorder phases, insert Handoff, or compare an
                occupied removal with an explicit clearing of the membership. Reset before trying an occupied removal, so the phase still owns its task. Clearing the Plan membership can fit the remaining body. Clearing the Deliver membership keeps
                its former position beyond that body, so the command rejects: clearing a membership does not waive the geometry checks.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Lanes and phases controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Lanes and phases actions">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="addLane(root)">Add lane</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reverseLanes(root)">Reverse lanes</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="collapse(root)" [attr.aria-pressed]="!!selectedLane()?.collapsed">
                                {{ selectedLane()?.collapsed ? 'Expand selected lane' : 'Collapse selected lane' }}
                            </button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Apply a lane size with the copied properties part, or resize a visible divider on canvas. Reorder or collapse lanes independently. Phase operations change along-axis partitions; removing an occupied phase needs explicit
                        membership clearing. Undo restores saved layout.
                    </p>
                    <div class="edit-panels px-4 pt-0 pb-4 grid gap-4">
                        <p-diagram-swimlane-properties-ui
                            [lane]="lane()"
                            [laneOptions]="laneOptions()"
                            (laneChange)="selectLane($event)"
                            [size]="size()"
                            (sizeChange)="setSize($event)"
                            [minSize]="selectedLane()?.minSize ?? 32"
                            [maxSize]="360"
                            [applyDisabled]="!laneAvailability(root).available"
                            [applyReason]="laneAvailability(root).diagnostics.at(0)?.message ?? ''"
                            (applySize)="applyLane(root)"
                        />
                        <diagram-demo-control-row class="phase-controls flex flex-wrap items-end gap-2" role="group" aria-label="Phase partitions">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="lanephaseediting-control-1"
                                ><span id="lanephaseediting-control-1-label">Phase</span
                                ><p-select
                                    ariaLabelledBy="lanephaseediting-control-1-label"
                                    inputId="lanephaseediting-control-1"
                                    ariaLabel="Phase"
                                    [options]="phaseOptions()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="phase()"
                                    (ngModelChange)="phase.set($event)"
                                    appendTo="body" /></label
                            ><label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="lanephaseediting-control-2"
                                ><span id="lanephaseediting-control-2-label">Phase operation</span
                                ><p-select
                                    ariaLabelledBy="lanephaseediting-control-2-label"
                                    inputId="lanephaseediting-control-2"
                                    ariaLabel="Phase operation"
                                    [options]="phaseActions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="phaseAction()"
                                    (ngModelChange)="phaseAction.set($event)"
                                    appendTo="body" /></label
                            ><button pButton class="demo-action" type="button" (click)="editPhase(root)">Apply phase operation</button>
                        </diagram-demo-control-row>
                    </div>
                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Lanes and phases canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramSwimlanePropertiesUI</i> takes <i>laneOptions</i> as a list of <i>&#123; id, name &#125;</i>, the chosen <i>lane</i>, a <i>size</i> and optional <i>minSize</i> / <i>maxSize</i>, and emits <i>laneChange</i>,
                <i>sizeChange</i> and <i>applySize</i>. It owns neither the pool nor a command: the host derives <i>applyDisabled</i> and <i>applyReason</i> from <i>session.swimlanes.availability(command)</i> and executes a <i>lane-update</i> when
                Apply is pressed. The number is a local draft until Apply. It follows the saved size of the chosen lane, so divider edits and Undo or Redo update the field, while an unrelated selection or view change does not replace a valid draft.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Collapsing a lane keeps a compact 32-unit strip and retains the expanded size. Its descendants unmount, and connectors that cross the boundary use the shared collapsed proxies; the authored endpoints and route data stay saved for the
                expansion. The clip of a lane excludes its headers. A layout change does not imply obstacle routing.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Reordering lanes moves the content with its lane. Phase changes keep the offset of a member inside its phase. A size change keeps the content origin, even for a rotated pool. A command rejects content that no longer fits, including
                derived nested extents and measured child bodies. Overflow that the runtime measures is clipped and creates no layout history.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SwimlanesLanesPhasesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        root.interaction();
        const pool = this.pool();

        return (
            (pool
                ? pool.lanes.map((lane) => lane.name + ': ' + lane.size + (lane.collapsed ? ' (collapsed strip)' : '')).join(' · ') + ' · phases: ' + pool.phases.map((phase) => phase.name + ' ' + phase.size).join(', ')
                : 'Pool missing; Reset restores it.') + (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly lane = signal('intake');
    readonly phase = signal('planning');
    readonly phaseAction = signal('grow');
    readonly pool = computed(() => this.snapshot().nodes.find((node) => node.id === 'pool')?.pool);
    readonly laneOptions = computed(() => this.pool()?.lanes.map((lane) => ({ id: lane.id, name: lane.name })) ?? []);
    readonly selectedLane = computed(() => this.pool()?.lanes.find((lane) => lane.id === this.lane()));
    readonly size = linkedSignal(() => this.selectedLane()?.size ?? 160);
    readonly phaseOptions = computed(() => this.pool()?.phases.map((phase) => ({ label: phase.name, value: phase.id })) ?? []);
    readonly phaseActions = [
        { label: 'Grow phase by 20', value: 'grow' },
        { label: 'Reverse phase order', value: 'reverse' },
        { label: 'Insert Handoff phase', value: 'insert' },
        { label: 'Remove (reject if assigned)', value: 'remove' },
        { label: 'Remove and clear membership', value: 'clear' }
    ];
    selectLane(id: string): void {
        const lane = this.pool()?.lanes.find((lane) => lane.id === id);

        if (lane) {
            this.lane.set(id);
            this.size.set(lane.size);
        }
    }
    setSize(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= (this.selectedLane()?.minSize ?? 32) && value <= 360) this.size.set(value);
    }
    laneAvailability(root: DiagramRoot) {
        root.interaction();
        this.snapshot();

        return root.session().swimlanes.availability({ kind: 'lane-update', poolId: 'pool', id: this.lane(), changes: { size: this.size() } });
    }
    applyLane(root: DiagramRoot): void {
        this.run(root, { kind: 'lane-update', poolId: 'pool', id: this.lane(), changes: { size: this.size() } });
    }
    addLane(root: DiagramRoot): void {
        if (!this.pool()) {
            this.feedback.set('Reset to restore the pool.');

            return;
        }

        const model = this.snapshot();
        const used = new Set([
            model.id,
            ...model.pages.map((item) => item.id),
            ...model.layers.map((item) => item.id),
            ...model.nodes.map((item) => item.id),
            ...model.connectors.map((item) => item.id),
            ...model.nodes.flatMap((item) => item.pool?.phases.map((phase) => phase.id) ?? [])
        ]);
        let ordinal = 1;

        while (used.has('added-lane-' + ordinal)) ordinal++;
        this.run(root, { kind: 'lane-insert', poolId: 'pool', lane: { id: 'added-lane-' + ordinal, name: 'Follow-up ' + ordinal, size: 120, minSize: 80 } });
    }
    reverseLanes(root: DiagramRoot): void {
        const pool = this.pool();

        if (!pool) {
            this.feedback.set('Reset to restore the pool.');

            return;
        }

        this.run(root, { kind: 'lane-order', poolId: 'pool', ids: pool.lanes.map((lane) => lane.id).reverse() });
    }
    collapse(root: DiagramRoot): void {
        const lane = this.selectedLane();

        if (!lane) {
            this.feedback.set('Choose a saved lane, or Reset to restore it.');

            return;
        }

        this.run(root, { kind: 'lane-update', poolId: 'pool', id: lane.id, changes: { collapsed: !lane.collapsed } });
    }
    editPhase(root: DiagramRoot): void {
        const pool = this.pool();

        if (!pool) {
            this.feedback.set('Reset to restore the pool.');

            return;
        }

        if (this.phaseAction() === 'reverse') {
            this.run(root, { kind: 'phase-order', poolId: 'pool', ids: pool.phases.map((phase) => phase.id).reverse() });

            return;
        }

        if (this.phaseAction() === 'insert') {
            this.run(root, { kind: 'phase-insert', poolId: 'pool', phase: { id: 'handoff-phase', name: 'Handoff', size: 120, minSize: 64 } });

            return;
        }

        const phase = pool.phases.find((phase) => phase.id === this.phase());

        if (!phase) {
            this.feedback.set('Choose a saved phase, or Reset to restore it.');

            return;
        }

        this.run(
            root,
            this.phaseAction() === 'grow' ? { kind: 'phase-update', poolId: 'pool', id: phase.id, changes: { size: phase.size + 20 } } : { kind: 'phase-remove', poolId: 'pool', id: phase.id, clearMembership: this.phaseAction() === 'clear' }
        );
    }
    run(root: DiagramRoot, command: DiagramSwimlaneCommand): void {
        const result = root.session().swimlanes.execute(command);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Layout ' + result.status);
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
        this.lane.set('intake');
        this.size.set(160);
        this.phase.set('planning');
        this.phaseAction.set('grow');
    }
}
