import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionOptions, DiagramEndpoint, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { Select } from '@openng/optimus-ui/select';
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
        id: 'reconnect-endpoint-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }]),
            node('archive', 'Archive request', 520, 250, [{ id: 'archive-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }])
        ],
        connectors: [
            {
                id: 'link',
                type: 'polyline',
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

    if (result.ok === false) throw new Error('Invalid Endpoint reconnection fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-edit-connectors-reconnect-an-endpoint-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Archive input</b>, then <b>Reconnect target</b>. The saved connector now ends at Archive request without creating another connector. Undo restores Approve request. Choose <b>Free point (480, 260)</b> to see the
                dangling-endpoint rejection, then allow free endpoints and retry.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [connectionOptions]="options()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Endpoint reconnection controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Endpoint reconnection actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="reconnect-target">New target</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="reconnect-target"
                                    ariaLabel="New target"
                                    [options]="targets"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="target()"
                                    (ngModelChange)="target.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="reconnect(root)">Reconnect target</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="startPreview(root); viewport.focus()">Start target preview</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Reconnect the saved link to Archive input or choose the free point. Free points reject until Allow free endpoints is on. Start endpoint preview, then activate a port or focus a node and press Enter; Escape cancels.
                    </p>
                    <div class="extra-controls px-4 pt-0 pb-4 flex flex-wrap items-end gap-2" role="group" aria-label="Free endpoint policy">
                        <button pButton class="demo-action" type="button" [outlined]="!dangling()" [attr.aria-pressed]="dangling()" (click)="toggleDangling()">{{ dangling() ? 'Free endpoints allowed' : 'Free endpoints blocked' }}</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().cancelPointer()">Cancel preview</button>
                    </div>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Endpoint reconnection canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The button alternative sends <i>&#123; kind: 'reconnect', id, end, endpoint &#125;</i>. <i>end</i> is <i>'source'</i> or <i>'target'</i>; a node endpoint can include <i>portId</i>, while a free endpoint carries a parent-local
                <i>point</i>. The example has no parent, so its free point is also in world coordinates.
            </p>
            <p>
                For a pointer edit, select the line and drag its source or target handle to a compatible node/port. For a keyboard edit, focus an endpoint handle and press Enter or Space. Activate the destination's port button, or focus its node and
                press Enter to complete the reconnection. <b>Start target preview</b> begins the same reconnection without dragging; <b>Cancel preview</b> or Escape discards it. Reconnection excludes the old connector from capacity and cycle counts
                before checking the replacement. See Rules.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditConnectorsReconnectAnEndpointDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    state(root: DiagramRoot) {
        root.interaction();

        return root.session().connections.getSnapshot();
    }
    select(root: DiagramRoot) {
        root.session().setTool('select');
        root.session().select(['link']);
        root.session().focus('link');
        this.feedback.set('Connector selected; use its canvas handles.');
    }
    summary(root: DiagramRoot): string {
        const state = this.state(root);
        const edge = this.snapshot().connectors.find((edge) => edge.id === 'link');

        return (
            this.snapshot().connectors.length +
            ' saved connectors · ' +
            (edge ? edge.type + ' · ' + edge.waypoints.length + ' saved bends · ' + (edge.controls ? 'explicit controls' : 'no explicit controls') + ' · ' : '') +
            state.status +
            (state.diagnostics[0] ? ': ' + state.diagnostics[0].message : '') +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly target = signal('archive');
    readonly dangling = signal(false);
    readonly options = computed<DiagramConnectionOptions>(() => ({ allowDangling: this.dangling() }));
    readonly targets = [
        { label: 'Archive input', value: 'archive' },
        { label: 'Approve input', value: 'target' },
        { label: 'Free point (480, 260)', value: 'free' }
    ];
    startPreview(root: DiagramRoot): void {
        const edge = this.snapshot().connectors.find((edge) => edge.id === 'link');

        if (!edge) {
            this.feedback.set('Reset to restore the connector.');

            return;
        }

        this.select(root);
        root.session().connections.beginReconnect('link', 'target');
    }
    toggleDangling(): void {
        this.dangling.set(!this.dangling());
    }
    reconnect(root: DiagramRoot): void {
        const target = this.target();
        const endpoint: DiagramEndpoint = target === 'free' ? { kind: 'point', point: { x: 480, y: 260 } } : { kind: 'node', nodeId: target, portId: target + '-input' };
        const result = root.session().connections.execute({ kind: 'reconnect', id: 'link', end: 'target', endpoint });

        this.feedback.set('Target request: ' + (target === 'free' ? 'free point' : target === 'archive' ? 'Archive input' : 'Approve input') + ' · ' + result.status);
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
        this.target.set('archive');
        this.dangling.set(false);
    }
}
