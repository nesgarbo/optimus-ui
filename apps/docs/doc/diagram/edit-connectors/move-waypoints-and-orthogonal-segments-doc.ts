import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNodeRecord, DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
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
        id: 'bend-editing-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }])
        ],
        connectors: [
            {
                id: 'link',
                type: 'orthogonal',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source', portId: 'source-output' },
                target: { kind: 'node', nodeId: 'target', portId: 'target-input' },
                waypoints: [
                    { x: 270, y: 230 },
                    { x: 410, y: 230 }
                ],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 12 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Bend editing fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-edit-connectors-move-waypoints-and-orthogonal-segments-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Select the connector. Orthogonal paths expose their segments as handles and polylines expose waypoints and insertions; Apply path type switches the geometry and the matching handle choice. Choose <b>Waypoint 1</b> on a polyline, then
                <b>Move chosen handle down</b>. The distance is in world units. Choose <b>First horizontal segment</b> to move a whole leg while reusing neighboring corners. Choose <b>First polyline insertion</b> with Polyline geometry to insert one
                bend. <b>Remove first bend</b> removes only that bend, joining its neighbors. Drag or arrow keys provide the equivalent handle interaction. Undo restores the saved path.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [sceneOptions]="sceneOptions()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Bend editing controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Bend editing actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="bend-kind">Path geometry</label
                                ><p-select class="w-44 max-w-full" inputId="bend-kind" ariaLabel="Path geometry" [options]="kinds" optionLabel="label" optionValue="value" [ngModel]="kind()" (ngModelChange)="kind.set($event)" appendTo="body" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="setKind(root)">Apply path type</button>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="bend-handle">Handle to move</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="bend-handle"
                                    ariaLabel="Handle to move"
                                    [options]="handles"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="handle()"
                                    (ngModelChange)="handle.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="bend-distance">Move down (world units)</label
                                ><p-inputnumber inputId="bend-distance" ariaLabel="Move down (world units)" [ngModel]="distance()" (ngModelChange)="setDistance($event)" [min]="1" [max]="60" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="move(root)">Move chosen handle down</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="select(root); viewport.focus()">Select connector</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Select the connector, then drag a waypoint or horizontal segment. Squares move bends; plus handles insert one polyline bend. Focus a bend and press Delete to remove it. Numeric movement uses the same Core editing operation.
                        Turn on External route and try a move to see rejection; release it to edit again.
                    </p>
                    <div class="extra-controls px-4 pt-0 pb-4 flex flex-wrap items-end gap-2" role="group" aria-label="Path ownership">
                        <button pButton class="demo-action" type="button" [outlined]="!external()" [attr.aria-pressed]="external()" (click)="toggleExternal(root)">{{ external() ? 'External route owns path' : 'Manual path editable' }}</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().cancelPointer()">Cancel preview</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="removeBend(root)">Remove first bend</button>
                    </div>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Bend editing canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The local path chooser switches Polyline/Orthogonal while retaining saved bends. A square waypoint moves freely. A plus inserts one polyline vertex and becomes that vertex, retaining focus. Tab to a plus and press Enter/Space for
                insertion; arrows then adjust the same point. Delete/Backspace on a focused square removes that bend, never the connector. Click-only does not insert. An orthogonal segment constrains movement perpendicular to its world axis: a
                horizontal segment moves up/down, a vertical segment moves left/right. Movement aligns with adjacent anchors within six screen pixels; keyboard nudges remain exact (one world unit, ten with Shift). Short-leg affordances are dimmed,
                but remain in the Tab order and become fully visible on focus. Cleanup runs at completion and only removes redundant points touched/generated by that edit; intentional keyboard insertions, reversals and unaffected saved anchors
                remain. Wrong-axis or zero-motion segment actions make no transaction. The resulting points are stored in the connector parent's local space.
            </p>
            <p>
                Turn on <b>External route owns path</b>, then try a numeric move. The example gives <i>sceneOptions.routes</i> an exact world-space copy of the currently displayed path. It now owns the route; the connection editor rejects manual path
                edits with a reason. Turn the switch off to release that authority and retry. This route preference is transient and is not an Undo step. Reset restores the fixture if moving attached nodes makes the captured external endpoints
                invalid.
            </p>
            <p>
                <i>sceneOptions.connectorKinds</i> can also own a path's geometry kind. A supplied route must be continuous and agree with resolved endpoints; reconnection cannot silently detach it from its owner. Built-in obstacle routing is a
                separate derived route owner that retains manual anchors, explained in Routing.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditConnectorsMoveWaypointsAndOrthogonalSegmentsDoc {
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
    readonly kind = signal<'polyline' | 'orthogonal'>('orthogonal');
    readonly handle = signal('segment');
    readonly distance = signal(20);
    readonly external = signal(false);
    readonly sceneOptions = signal<DiagramSceneOptions>({});
    readonly kinds = [
        { label: 'Orthogonal', value: 'orthogonal' },
        { label: 'Polyline', value: 'polyline' }
    ];
    readonly handles = [
        { label: 'Waypoint 1', value: 'waypoint' },
        { label: 'First horizontal segment', value: 'segment' },
        { label: 'First polyline insertion', value: 'insertion' }
    ];
    setKind(root: DiagramRoot): void {
        root.session().connections.execute({ kind: 'path', id: 'link', type: this.kind(), controls: null });

        if (this.kind() === 'orthogonal' && this.handle() !== 'segment') this.handle.set('segment');
        else if (this.kind() === 'polyline' && this.handle() === 'segment') this.handle.set('waypoint');
    }
    toggleExternal(root: DiagramRoot): void {
        if (this.external()) {
            this.external.set(false);
            this.sceneOptions.set({});

            return;
        }

        const edge = root.scene()?.connectors.find((edge) => edge.id === 'link');

        if (!edge) {
            this.feedback.set('Reset to restore valid endpoint geometry.');

            return;
        }

        this.sceneOptions.set({ routes: new Map([['link', edge.path]]) });
        this.external.set(true);
    }
    move(root: DiagramRoot): void {
        const editor = root.session().connections;
        const scene = root.scene()?.connectors.find((edge) => edge.id === 'link');

        if (this.external()) {
            const current = this.snapshot().connectors.find((edge) => edge.id === 'link');
            const result = editor.execute({ kind: 'path', id: 'link', waypoints: current?.waypoints.map((point, index) => ({ x: point.x, y: point.y + (index === 0 ? this.distance() : 0) })) ?? [] });

            this.feedback.set(result.diagnostics[0]?.message ?? 'Path edit ' + result.status);

            return;
        }

        const handle = editor.handles('link').find((handle) => {
            if (this.handle() === 'waypoint') return handle.kind === 'waypoint' && handle.index === 0;

            if (this.handle() === 'insertion') return handle.kind === 'insertion' && handle.index === 0;

            const segment = scene?.path.segments[handle.index];

            return handle.kind === 'segment' && segment?.kind === 'line' && Math.abs(segment.start.y - segment.end.y) < 0.001;
        });

        if (!handle) {
            this.feedback.set('That handle does not exist on a ' + (this.kind() === 'orthogonal' ? 'orthogonal' : 'polyline') + ' path: choose a segment for orthogonal paths, a waypoint or insertion for polylines.');

            return;
        }

        const result = editor.executeHandle(handle.id, { x: handle.point.x, y: handle.point.y + this.distance() });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Handle move ' + result.status);
    }
    removeBend(root: DiagramRoot): void {
        const editor = root.session().connections;
        const handle = editor.handles('link').find((h) => h.kind === 'waypoint');

        if (!handle) {
            this.feedback.set('No bend handle to remove: bends are removable on a polyline path.');

            return;
        }

        const result = editor.removeHandle(handle.id);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Bend removal ' + result.status);
    }
    setDistance(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= 1 && value <= 60) this.distance.set(value);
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
        this.kind.set('orthogonal');
        this.handle.set('waypoint');
        this.distance.set(20);
        this.external.set(false);
        this.sceneOptions.set({});
    }
}
