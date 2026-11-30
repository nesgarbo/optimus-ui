import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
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
        id: 'bezier-path-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }])
        ],
        connectors: [
            {
                id: 'link',
                type: 'bezier',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source', portId: 'source-output' },
                target: { kind: 'node', nodeId: 'target', portId: 'target-input' },
                waypoints: [],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 12 },
                controls: { control1: { x: 230, y: 50 }, control2: { x: 430, y: 220 } }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Single-span Bézier fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connector-paths-bezier-shape-one-cubic-span-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                This curve has <i>waypoints: []</i> and two explicit controls. Select it to see the controls and tangent guides. The start control determines the source tangent; the end control determines the target tangent. Control handles are not
                endpoints.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Single-span Bézier controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Single-span Bézier actions">
                            <button pButton class="demo-action" type="button" (click)="select(root); viewport.focus()">Select connector</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select the connector to expose both control handles and their tangent guides. Move a control handle, then Undo.</p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Single-span Bézier canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Explicit controls require a single Bézier span with no waypoints. Without explicit controls, Bézier geometry derives controls for each source/waypoint/target span. Adding waypoints is therefore a different representation, not a way to
                add more explicit cubic controls to the same span.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectorPathsBZierShapeOneCubicSpanDoc {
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

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
    }

    code = {
        typescript: `import type { DiagramConnectionCommand } from '@openng/optimus-ui/diagram';

const curve: DiagramConnectionCommand = {
    kind: 'path',
    id: 'link',
    type: 'bezier',
    waypoints: [],
    controls: { control1: { x: 230, y: 50 }, control2: { x: 430, y: 220 } }
};`
    };
}
