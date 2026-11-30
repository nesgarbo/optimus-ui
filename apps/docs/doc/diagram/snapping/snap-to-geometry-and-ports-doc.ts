import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'example',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'review', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 40, y: 50, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            {
                id: 'approve',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 270, y: 50, width: 140, height: 80 },
                rotation: 0,
                ports: [{ id: 'approve-in', mode: 'dynamic', position: { x: 0, y: 0.35 }, direction: 'input' }],
                labels: [],
                data: { title: 'Approve request' }
            },
            { id: 'archive', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 510, y: 65, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Archive request' } }
        ],
        connectors: [
            { id: 'review-link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'review' }, target: { kind: 'node', nodeId: 'approve' }, waypoints: [], labels: [] },
            { id: 'archive-link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'approve' }, target: { kind: 'node', nodeId: 'archive' }, waypoints: [], labels: [] }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-snapping-snap-to-geometry-and-ports-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Drag Review request near Approve request's edges, centers or input port. Compare <b>Body targets</b> and <b>Port targets</b> independently. Guides describe the winning target while the pointer gesture is active; release commits the
                corrected geometry, and Escape cancels it.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [aidOptions]="aids()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Geometry and port snapping controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Geometry and port snapping actions">
                            <button pButton class="demo-action" type="button" [outlined]="!snap()" [attr.aria-pressed]="snap()" (click)="toggleSnap()">{{ snap() ? 'Snapping on' : 'Snapping off' }}</button
                            ><button pButton class="demo-action" type="button" [outlined]="!geometry()" [attr.aria-pressed]="geometry()" (click)="toggleGeometry()">{{ geometry() ? 'Body targets on' : 'Body targets off' }}</button
                            ><button pButton class="demo-action" type="button" [outlined]="!ports()" [attr.aria-pressed]="ports()" (click)="togglePorts()">{{ ports() ? 'Port targets on' : 'Port targets off' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Drag Review request near the edges, centers or input port of Approve request. Winning geometry/port guides appear during the gesture and clear on release or Escape.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Geometry and port snapping canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ guideText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Move snapping uses the selected roots' combined world body bounds and excludes their subtrees. A single-node resize snaps its transformed corner. Drawing snaps both endpoints. Multi-node resizing does not add individual corner snaps.
                Measured geometry, rotation, visibility and ancestor clipping affect candidates.
            </p>
            <p>
                <i>session.getSnapshot().guides</i> holds transient guides with axis, position, extent, kind and optional target ID. Grid correction stays visually quiet; geometry and port winners produce guides. Guides clear after finish,
                cancellation, disabling/reconfiguring aids or a tool change. They are not stored as diagram records or Undo steps. Final geometry uses the same last pointer position as the final guide correction.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SnappingSnapToGeometryAndPortsDoc {
    readonly store = signal(createStore());
    readonly snap = signal(true);
    readonly geometry = signal(true);
    readonly ports = signal(true);
    readonly aids = computed<DiagramAidOptions>(() => ({ snap: this.snap(), grid: false, geometry: this.geometry(), ports: this.ports(), tolerance: 6, maxCandidates: 128 }));
    toggleSnap(): void {
        this.snap.update((value) => !value);
    }
    toggleGeometry(): void {
        this.geometry.update((value) => !value);
    }
    togglePorts(): void {
        this.ports.update((value) => !value);
    }
    guideText(root: DiagramRoot): string {
        const state = root.interaction();
        const names = state.guides.map((guide) => guide.kind).join(', ');

        return (names ? 'Active guides: ' + names : 'No active guides') + ' · tolerance 6 CSS px · target budget 128.' + (state.editResult?.diagnostics[0]?.message ? ' ' + state.editResult.diagnostics[0].message : '');
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.snap.set(true);
        this.geometry.set(true);
        this.ports.set(true);
    }
}
