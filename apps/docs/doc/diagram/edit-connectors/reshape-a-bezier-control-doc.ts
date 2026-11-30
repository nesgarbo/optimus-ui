import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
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
        id: 'bezier-control-demo-document',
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

    if (result.ok === false) throw new Error('Invalid Bézier control editing fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-edit-connectors-reshape-a-bezier-control-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select the curve to see its start/end controls and tangent guides. Drag a control or choose one and <b>Raise control</b>. The numeric alternative sends the current world handle point through the public <i>handleCommand</i> adapter.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Bézier control editing controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Bézier control editing actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="bezier-control">Control point</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="bezier-control"
                                    ariaLabel="Control point"
                                    [options]="controls"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="control()"
                                    (ngModelChange)="control.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="bezier-distance">Raise by (world units)</label
                                ><p-inputnumber inputId="bezier-distance" ariaLabel="Raise by (world units)" [ngModel]="distance()" (ngModelChange)="setDistance($event)" [min]="1" [max]="60" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="raise(root)">Raise control</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="select(root); viewport.focus()">Select connector</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().cancelPointer()">Cancel preview</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Select the connector. Drag either control handle or focus it and use arrows (Shift moves ten world units). Choose a control and Raise control for a numeric alternative. Undo reverses a finished edit; Escape cancels a pointer
                        preview.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Bézier control editing canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Focus a waypoint, segment or control handle and use arrows for one world unit; Shift+arrows moves ten. Each keyboard action finishes its own edit. Arrow keys on endpoint handles do not nudge their attachments: Enter/Space starts
                reconnection. Native fields keep their own keyboard events.
            </p>
            <p>Explicit controls require one cubic span and no waypoints. The control edit does not change source/target identities. For path conversion and its geometry retention rules, see Connector paths.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditConnectorsReshapeABZierControlDoc {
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
    readonly control = signal('control1');
    readonly distance = signal(20);
    readonly controls = [
        { label: 'Start control', value: 'control1' },
        { label: 'End control', value: 'control2' }
    ];
    raise(root: DiagramRoot): void {
        const editor = root.session().connections;
        const handle = editor.handles('link').find((h) => h.kind === this.control());

        if (!handle) {
            this.feedback.set('Reset to restore a single-span curve.');

            return;
        }

        const result = editor.execute(editor.handleCommand(handle.id, { x: handle.point.x, y: handle.point.y - this.distance() }));

        this.feedback.set(result.diagnostics[0]?.message ?? 'Control move ' + result.status);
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
        this.control.set('control1');
        this.distance.set(20);
    }

    code = {
        typescript: `const editor = root.session().connections;
const control = editor.handles('link').find((handle) => handle.kind === 'control1');
if (control) {
    const command = editor.handleCommand(control.id, {
        x: control.point.x,
        y: control.point.y - 20
    });
    editor.execute(command);
}`
    };
}
