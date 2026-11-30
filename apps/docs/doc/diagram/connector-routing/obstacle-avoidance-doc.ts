import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramModel, DiagramNodeRecord, DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, ports: DiagramNodeRecord['ports'] = []): DiagramNodeRecord => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width: 120, height: 70 },
        rotation: 0,
        ports,
        labels: [],
        data: { title }
    });

    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'obstacle-routing-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }]),
            node('obstacle', 'Review desk', 300, 250)
        ],
        connectors: [
            {
                id: 'link',
                type: 'orthogonal',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source', portId: 'source-output' },
                target: { kind: 'node', nodeId: 'target', portId: 'target-input' },
                waypoints: [],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 12 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Obstacle avoidance fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connector-routing-obstacle-avoidance-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Across the route</b>, then <b>Place Review desk</b>. Compare <b>Routing on/off</b> to see the derived detour against the basic orthogonal geometry. Move the desk beside the route, or choose <b>Block target approach</b> to
                inspect an unsatisfied terminal clearance and its fallback diagnostic.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [sceneOptions]="options()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Obstacle avoidance controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Obstacle avoidance actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="obstacle-placement">Review desk placement</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="obstacle-placement"
                                    ariaLabel="Review desk placement"
                                    [options]="placements"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="placement()"
                                    (ngModelChange)="placement.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="place(root)">Place Review desk</button
                            ><button pButton class="demo-action" type="button" [outlined]="!enabled()" [attr.aria-pressed]="enabled()" (click)="toggleRouting()">{{ enabled() ? 'Routing on' : 'Routing off' }}</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="anchors(root)">Add manual anchors</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Place Review desk across the route, beside it, or at the target approach. Obstacle avoidance is opt-in and settles after preview/deferred work. A blocked approach keeps a fallback with a reason. Add manual anchors, then Undo
                        to compare authored points and derived detours.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Obstacle avoidance canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ routeSummary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Bind this stable object to the <i>sceneOptions</i> of the root. Routing applies to visible saved <b>orthogonal</b> connectors whose route or kind is not supplied by the application. Straight, polyline and Bézier paths keep their own
                geometry, and a hidden connector is not routed as a visible obstacle-avoidance path.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Port-side preferences are local to their node. They rotate with it and resolve to a world cardinal direction. Ports keep their exact attachment points, while node-body endpoints can dock on a boundary in the chosen world direction.
                The clearance uses transformed world geometry, not the margin of an HTML element.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingObstacleAvoidanceDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly enabled = signal(true);
    readonly placement = signal('across');
    readonly placements = [
        { label: 'Across the route', value: 'across' },
        { label: 'Beside the route', value: 'beside' },
        { label: 'Block target approach', value: 'blocked' }
    ];
    readonly options = computed<DiagramSceneOptions>(() => ({
        routing: {
            enabled: this.enabled(),
            deferred: true,
            clearance: 10,
            portSides: new Map([
                ['source-output', 'right'],
                ['target-input', 'left']
            ])
        }
    }));

    code = {
        typescript: `import type { DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';

const sceneOptions: DiagramSceneOptions = {
    routing: {
        enabled: true,
        deferred: true,
        clearance: 10,
        portSides: new Map([
            ['source-output', 'right'],
            ['target-input', 'left']
        ])
    }
};`
    };

    toggleRouting(): void {
        this.enabled.set(!this.enabled());
    }
    place(root: DiagramRoot): void {
        const node = this.snapshot().nodes.find((n) => n.id === 'obstacle');

        if (!node) {
            this.feedback.set('Reset to restore Review desk.');

            return;
        }

        const x = this.placement() === 'blocked' ? 490 : 300,
            y = this.placement() === 'beside' ? 250 : 100;
        const result = root.session().edit({ kind: 'move', delta: { x: x - node.bounds.x, y: y - node.bounds.y } }, ['obstacle']);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Desk move ' + result.status);
    }
    anchors(root: DiagramRoot): void {
        const result = root.session().connections.execute({
            kind: 'path',
            id: 'link',
            waypoints: [
                { x: 240, y: 230 },
                { x: 470, y: 230 }
            ],
            controls: null
        });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Manual anchors ' + result.status);
    }
    routeSummary(root: DiagramRoot): string {
        const work = root.routingState();
        const edges = root.scene()?.connectors ?? [];

        return (
            (!this.enabled() ? 'Routing off' : work.pending ? 'Routing pending' : 'Routing settled') +
            ' · ' +
            work.routes +
            ' pending routes / ' +
            work.bridges +
            ' pending bridges · ' +
            edges.map((edge) => edge.id + ': ' + (edge.routing?.status ?? 'authored') + ' · ' + edge.authoredWaypoints.length + ' manual anchors' + (edge.routing?.diagnostics[0] ? ' · ' + edge.routing.diagnostics[0].message : '')).join(' | ') +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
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
        this.enabled.set(true);
        this.placement.set('across');
    }
}
