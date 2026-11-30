import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramViewControlsUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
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
            { id: 'approve', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 270, y: 140, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } },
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
    selector: 'diagram-snapping-choose-grid-and-ruler-preferences-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, InputNumber, DiagramViewControlsUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Change the grid size, toggle Grid and Rulers, then enable Snap and move Review request. In this example geometry and port targets are disabled, so only the grid can correct the gesture.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [aidOptions]="aids()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Grid preferences controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Grid preferences actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="grid-size">Grid size (world units)</label
                                ><p-inputnumber inputId="grid-size" [ngModel]="aids().gridSize" (ngModelChange)="setGridSize($event)" [min]="5" [max]="80" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Grid and Rulers change local canvas preferences. Enable Snap, then drag Review request near a grid intersection; grid snapping adds no alignment guide line.</p>
                    <div class="extra-controls px-4 pt-0 pb-4"><p-diagram-view-controls-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" /></div>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Grid preferences canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">
                        Grid {{ aids().grid ? 'on' : 'off' }} · Rulers {{ aids().rulers ? 'on' : 'off' }} · Snap {{ aids().snap ? 'on' : 'off' }} · {{ aids().gridSize }} world units. Saved graph unchanged by preference changes.
                    </p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The copied <i>DiagramViewControlsUI</i> consumes <i>aidOptions</i> and emits <i>aidOptionsChange</i>. The host replaces its own signal value and passes it back to the root. Grid and rulers are visual preferences; a visible grid alone
                does not enable snapping. The host may persist these preferences separately from the model. Reset restores this example's preferences, model and initial view.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Keep signal/computed option objects stable until a setting changes. Calling <i>session.configureAids(options)</i> is the imperative alternative; when the root input owns them, update that owner. Reconfiguration cancels the current
                pointer gesture and clears its guides.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SnappingChooseGridAndRulerPreferencesDoc {
    readonly store = signal(createStore());
    readonly aids = signal<DiagramAidOptions>({ grid: true, rulers: true, snap: false, gridSize: 20, geometry: false, ports: false });
    setGridSize(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= 5 && value <= 80) this.aids.update((options) => ({ ...options, gridSize: value }));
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
        this.aids.set({ grid: true, rulers: true, snap: false, gridSize: 20, geometry: false, ports: false });
    }

    code = {
        typescript: `import type { DiagramAidOptions } from '@openng/optimus-ui/diagram';

const aids: DiagramAidOptions = {
    grid: true,
    rulers: true,
    snap: true,
    gridSize: 20,
    geometry: false,
    ports: false
};`
    };
}
