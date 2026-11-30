import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'constrained-move',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            {
                id: 'parent',
                type: 'container',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 320, height: 210 },
                container: { clip: true, containment: 'inside' },
                rotation: 0,
                ports: [],
                labels: [],
                data: { title: 'Stay inside this container' }
            },
            { id: 'child', type: 'task', parentId: 'parent', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 95, width: 130, height: 70 }, rotation: 0, ports: [], labels: [], data: { title: 'Contained card' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-drag-and-drop-stay-within-a-container-or-reject-a-move-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Try <b>Move inside 30</b>, <b>Try outside 300</b>, and <b>Movement block</b>. The container has <i>containment: 'inside'</i>; an escaping child body rejects the numeric command. A <i>move: false</i> policy rejects it independently of
                containment.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [editingOptions]="{ constraints: constraints() }" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Blocked movement controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Blocked movement">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['child'])">Select card</button
                            ><button pButton class="demo-action" type="button" (click)="move(root, 30)">Move inside 30</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="move(root, 300)">Try outside 300</button
                            ><button pButton class="demo-action" type="button" [outlined]="!blocked()" [attr.aria-pressed]="blocked()" (click)="blocked.set(!blocked())">Movement block: {{ blocked() ? 'on' : 'off' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Move the child within the container, then try moving outside or blocking movement. Escape during a pointer drag discards the preview; Undo restores a committed move.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    ><p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'container'; let node = node" align="start"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Blocked movement canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The gateway checks read-only state, record constraints, owning locks, affected descendants and structure rules. Check <i>result.status</i> and <i>result.diagnostics</i>; use <i>session.availability(command, ids)</i> to explain a
                currently unavailable action. During a pointer drag an invalid frame does not replace the last valid preview. A rejected finish cancels the gesture; it does not silently commit an invalid drop.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DragAndDropStayWithinAContainerOrRejectAMoveDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    savedText(): string {
        this.revision();

        return this.store()
            .getSnapshot()
            .nodes.filter((node) => node.type !== 'container')
            .map((node) => `${node.data?.['title']}: (${node.bounds.x.toFixed(0)}, ${node.bounds.y.toFixed(0)})`)
            .join('; ');
    }
    readonly blocked = signal(false);
    readonly constraints = computed<ReadonlyMap<string, DiagramEditConstraints>>(() => new Map([['child', { move: !this.blocked() }]]));
    move(root: DiagramRoot, x: number): void {
        root.session().select(['child']);
        const result = root.session().edit({ kind: 'move', delta: { x, y: 0 } }, ['child']);

        this.feedback.set(`Last move X ${x}: ${result.diagnostics[0]?.message ?? result.status}`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.blocked.set(false);
        this.revision.set(0);
        this.feedback.set('Original model, history and view restored.');
    }
}
