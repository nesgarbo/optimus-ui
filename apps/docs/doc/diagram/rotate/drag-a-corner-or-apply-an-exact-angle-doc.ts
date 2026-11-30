import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, DiagramSelectionActionsUI, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'node-rotate',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'first', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 190, y: 80, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'second', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 380, y: 160, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } },
            { id: 'received', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Request received' } }
        ],
        connectors: [
            { id: 'link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'first' }, target: { kind: 'node', nodeId: 'second' }, waypoints: [], labels: [] },
            { id: 'intake-link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'received' }, target: { kind: 'node', nodeId: 'first' }, waypoints: [], labels: [] }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-rotate-drag-a-corner-or-apply-an-exact-angle-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective, FormsModule, InputNumber, DiagramSelectionActionsUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Select <b>Review request</b>, then move near a corner to expose its rotation affordance. Drag it to rotate. Enter <b>30</b> and choose <b>Apply angle</b> to set the node's local rotation to exactly 30 degrees. Watch the attached
                connector follow the geometry.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Exact node angle controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Exact node angle">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['first'])">Select review card</button>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-rotate-angle">Angle in degrees</label
                                ><p-inputnumber class="max-w-full" inputId="node-rotate-angle" [ngModel]="angle()" (ngModelChange)="angle.set($event)" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="rotate(root)">Apply angle</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select Review request and drag its corner rotation affordance, or apply an exact local angle. The floating Undo action hides during pointer rotation.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Exact node angle canvas" [autoFit]="true">
                        <p-diagram-selection-actions-ui [commandIds]="['undo']" />
                    </p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>The public rotate command takes a relative angle, so an exact-angle control computes the difference from the current authored rotation:</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Angles are in degrees and must be finite. Positive angles turn clockwise in the canvas's downward-positive Y coordinate system. For a nested node this exact value is its local authored rotation, not its total inherited world
                orientation. Inspect <i>result.status</i> and <i>result.diagnostics</i>; a rejected command leaves the committed geometry unchanged.
            </p>
            <p>
                The viewport provides four corner resize handles and corner rotation candidates. It shows one rotation affordance at a time: the hovered or active corner, with the southeast corner as its default. Rotation affordances sit 20 CSS
                pixels outward from their corner along the line from the selection center. Available handles follow the current edit policy and supported geometry.
            </p>
            <p>
                Hold Shift during pointer rotation to snap the gesture's relative angle to 15-degree steps. Tab to an available rotation handle and press Enter or Space to rotate by 15 degrees. The numeric control supplies an exact angle and supports
                negative values without requiring pointer precision.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RotateDragACornerOrApplyAnExactAngleDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    savedText(): string {
        this.revision();

        return this.store()
            .getSnapshot()
            .nodes.filter((node) => node.id === 'first')
            .map((node) => `${node.data?.['title']}: ${node.rotation.toFixed(0)}° local`)
            .join('; ');
    }
    readonly angle = signal<number | null>(30);
    rotate(root: DiagramRoot): void {
        const angle = this.angle();

        if (angle === null || !Number.isFinite(angle)) {
            this.feedback.set('Enter a finite angle.');

            return;
        }

        const node = this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'first')!;

        root.session().select(['first']);
        this.report(root.session().edit({ kind: 'rotate', degrees: angle - node.rotation }, ['first']));
    }
    report(result: { status: string; diagnostics: readonly { message: string }[] }): void {
        this.feedback.set(result.diagnostics[0]?.message ?? `Command ${result.status}.`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.angle.set(30);
        this.revision.set(0);
        this.feedback.set('Original model, history and view restored.');
    }

    code = {
        typescript: `const result = root.session().edit({ kind: 'rotate', degrees: desiredAngle - node.rotation }, [node.id]);`
    };
}
