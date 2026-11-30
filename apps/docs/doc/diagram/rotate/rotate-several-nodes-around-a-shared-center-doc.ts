import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'selection-rotate',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'first', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'second', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 310, y: 110, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } }
        ],
        connectors: [{ id: 'link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'first' }, target: { kind: 'node', nodeId: 'second' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-rotate-rotate-several-nodes-around-a-shared-center-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Select both cards</b>, then rotate by a corner or <b>Rotate selection 15°</b>. Their positions turn around the selection center and their local rotations advance together. A connector follows its endpoints without an
                independent node transform.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Rotate a selection controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Rotate a selection">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['first', 'second'])">Select both cards</button
                            ><button pButton class="demo-action" type="button" (click)="rotate(root)">Rotate selection 15°</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select both cards. Drag a rotation corner or rotate the selection by 15 degrees around its shared center, then Undo.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Rotate a selection canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                With no ID argument the command uses the current selection. With no <i>center</i>, the pivot is the center of the selected node roots' combined world bounds. An application may supply a finite world-space
                <i>center: &#123; x, y &#125;</i> explicitly. The default is a bounds center, not an average of node centers. Selected connectors do not supply independently rotated bodies.
            </p>
            <p>
                Multi-selection rotation affordances use the combined world-bounds frame; a single node's handles follow its transformed corners. The active rotation handle stays the gesture's owner as geometry changes. The copied selection-action
                row in the first example delegates its position and hiding to the runtime, so it disappears during pointer rotation and returns when the gesture finishes or cancels.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RotateRotateSeveralNodesAroundASharedCenterDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    savedText(): string {
        this.revision();

        return this.store()
            .getSnapshot()
            .nodes.map((node) => `${node.data?.['title']}: ${node.rotation.toFixed(0)}° local`)
            .join('; ');
    }
    rotate(root: DiagramRoot): void {
        this.report(root.session().edit({ kind: 'rotate', degrees: 15 }));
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
        this.revision.set(0);
        this.feedback.set('Original model, history and view restored.');
    }

    code = {
        typescript: `root.session().select(['first', 'second']);
const result = root.session().edit({ kind: 'rotate', degrees: 15 });`
    };
}
