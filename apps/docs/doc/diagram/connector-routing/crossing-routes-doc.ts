import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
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
    const link = (id: string, source: [string, string], target: [string, string]) => ({
        id,
        type: 'orthogonal',
        pageId: 'page',
        layerId: 'layer',
        source: { kind: 'node' as const, nodeId: source[0], portId: source[1] },
        target: { kind: 'node' as const, nodeId: target[0], portId: target[1] },
        waypoints: [],
        labels: [],
        targetDecorator: { kind: 'arrow' as const, size: 12 }
    });

    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'crossing-routes-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }]),
            node('audit', 'Audit request', 310, 0, [{ id: 'audit-output', mode: 'dynamic', position: { x: 0.5, y: 1 }, direction: 'output', data: { title: 'Output' } }]),
            node('archive', 'Archive request', 310, 250, [{ id: 'archive-input', mode: 'dynamic', position: { x: 0.5, y: 0 }, direction: 'input', data: { title: 'Input' } }])
        ],
        connectors: [
            link('review-link', ['source', 'source-output'], ['target', 'target-input']),
            link('parallel-link', ['source', 'source-output'], ['target', 'target-input']),
            link('audit-link', ['audit', 'audit-output'], ['archive', 'archive-input'])
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Parallel and crossing routes fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connector-routing-crossing-routes-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>This fixture has two <i>Request received → Approve request</i> edges and one <i>Audit → Archive</i> edge. Toggle <b>Extra spacing</b> and <b>Crossing bridges</b> to compare the route preparation on three saved connectors.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [sceneOptions]="options()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Parallel and crossing routes controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Parallel and crossing routes actions">
                            <button pButton class="demo-action" type="button" [outlined]="!separated()" [attr.aria-pressed]="separated()" (click)="toggleSeparation()">{{ separated() ? 'Extra spacing on' : 'Extra spacing off' }}</button
                            ><button pButton class="demo-action" type="button" [outlined]="!bridges()" [attr.aria-pressed]="bridges()" (click)="toggleBridges()">{{ bridges() ? 'Crossing bridges on' : 'Crossing bridges off' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Compare extra candidate spacing and crossing bridges on this small three-edge graph. Bridges are route graphics, not junction nodes. Bridges are best effort: unsafe or ineligible crossings can be omitted without a diagnostic.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Parallel and crossing routes canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ routeSummary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>separation</i> introduces candidate spacing for crowded or parallel routes, and <i>crossingCost</i> penalizes crossings against the paths that are already prepared. A deterministic preparation order keeps the results repeatable,
                but it cannot make every crowded route free of overlap. Zero disables the extra candidate spacing; it does not guarantee that coincident routes are separated. Manual anchors and the endpoint attachment still constrain it.
            </p>
            <p>
                <i>bridgeRadius</i> adds a visual bridge at the eligible crossings. Zero disables bridges. A bridge is a derived path graphic, not a junction or a semantic relationship. Bridge preparation is best effort: unsafe or ineligible
                crossings are silently omitted, including those constrained by clearance or clipping, and a missing bridge does not imply a diagnostic. The graphic never edits the saved waypoints or endpoints.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingCrossingRoutesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    readonly separated = signal(true);
    readonly bridges = signal(true);
    readonly options = computed<DiagramSceneOptions>(() => ({ routing: { enabled: true, deferred: true, separation: this.separated() ? 12 : 0, bridgeRadius: this.bridges() ? 5 : 0 } }));
    toggleSeparation(): void {
        this.separated.set(!this.separated());
    }
    toggleBridges(): void {
        this.bridges.set(!this.bridges());
    }
    routeSummary(root: DiagramRoot): string {
        const work = root.routingState();
        const edges = root.scene()?.connectors ?? [];

        return (
            (work.pending ? 'Routing pending' : 'Routing settled') +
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
        this.separated.set(true);
        this.bridges.set(true);
    }
}
