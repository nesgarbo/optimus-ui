import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'nested-rotate',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'parent', type: 'container', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 300, height: 220 }, container: { clip: true }, rotation: 0, ports: [], labels: [], data: { title: 'Rotating owner' } },
            { id: 'child', type: 'task', parentId: 'parent', pageId: 'page', layerId: 'layer', bounds: { x: 65, y: 100, width: 150, height: 70 }, rotation: 0, ports: [], labels: [], data: { title: 'Nested card' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-rotate-rotate-a-parent-without-rotating-its-child-twice-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select the parent and child together, rotate, and compare their saved local angles. The parent advances; the child keeps its local angle and follows the parent in world space. Select the child alone to rotate it within that owner.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Rotate nested nodes controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Rotate nested nodes">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['parent', 'child'])">Select parent and child</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['child'])">Select child only</button
                            ><button pButton class="demo-action" type="button" (click)="rotate(root)">Rotate selection 15°</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Select the parent and child together, then rotate. The child inherits its owner’s rotation without a second local transform. Compare with rotating the child alone.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    ><p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'container'; let node = node" align="start"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Rotate nested nodes canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The editor deduplicates IDs and normalizes selected node roots. A selected ancestor absorbs selected descendants. Affected descendants still participate in policy and structure checks: a descendant lock can reject the whole operation.
                Layout-owned lane records and attached geometry cannot be rotated independently; use their owning workflows. This example uses ordinary containers and fixed-size nodes, not unsupported lane or notation transforms.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RotateRotateAParentWithoutRotatingItsChildTwiceDoc {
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
}
