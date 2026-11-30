import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramEditingOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'example',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [{ id: 'tray', type: 'group', pageId: 'page', layerId: 'layer', bounds: { x: 40, y: 30, width: 440, height: 280 }, rotation: 0, container: { sizing: 'fixed' }, ports: [], labels: [], data: { title: 'Request tray' } }],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-drawing-destination-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The request tray starts locked. Try to draw or to insert inside it, then unlock the tray and try again. A shape that is accepted keeps <i>parentId: 'tray'</i>. A rejected creation leaves the saved node count unchanged and says why.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)" [editingOptions]="editing()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Drawing destination controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Drawing destination actions">
                            <button pButton class="demo-action" type="button" [outlined]="!locked()" [attr.aria-pressed]="locked()" (click)="toggleLock()">{{ locked() ? 'Tray locked' : 'Tray unlocked' }}</button>
                            <button pButton class="demo-action" type="button" (click)="startDrawing(root)">Draw inside tray</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="insert(root)">Try explicit insertion</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="select">Select tool</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">The tray starts locked. Try drawing or inserting inside it, unlock the tray, then retry. Rejection leaves the saved model unchanged; accepted drawing keeps tray ownership.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <span *pDiagramNodeDef="'group'" class="tray-title absolute top-2 left-2 text-xs">Request tray</span>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Drawing destination canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ destinationText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>DiagramDrawingSpec member</th>
                            <th>Requirement</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>type</i></td>
                            <td>Required node type string.</td>
                        </tr>
                        <tr>
                            <td><i>layerId</i></td>
                            <td>Required visible, unlocked layer of the current page.</td>
                        </tr>
                        <tr>
                            <td><i>id</i></td>
                            <td>Optional unused identity; otherwise the editor creates one.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>Optional expanded container or lane on that layer.</td>
                        </tr>
                        <tr>
                            <td><i>phaseId</i></td>
                            <td>Optional phase of the owner, when the owner supports phases.</td>
                        </tr>
                        <tr>
                            <td><i>data</i></td>
                            <td>Optional plain JSON node data, copied on creation.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Pointer start and end points are world coordinates. The editor converts them into bounds of the destination parent, rotation included. An explicit <i>drawing.execute(spec, bounds)</i> or <i>drawing.availability(spec, bounds)</i> takes
                node bounds that are already expressed in the local space of that parent. The saved size has to satisfy the model and the minimum and containment rules of the destination.
            </p>
            <p>
                A read-only editor, a locked or hidden layer or owner, a collapsed owner, another running preview, a pending proposal, a shape that does not fit and an unsupported structural destination can all reject the creation. Ask
                <i>drawing.availability(spec, bounds)</i> for an explicit request and inspect the returned diagnostics. The answer is not a promise for a later commit against a changed state. In a controlled store the host still acknowledges the
                proposal.
            </p>
        </app-docsectiontext>
    `
})
export class DrawingDestinationDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly locked = signal(true);
    readonly editing = computed<DiagramEditingOptions>(() => ({ constraints: new Map([['tray', { locked: this.locked() }]]) }));
    readonly feedback = signal('Tray is locked; creation is rejected.');
    toggleLock(): void {
        this.locked.update((value) => !value);
        this.feedback.set(this.locked() ? 'Tray is locked.' : 'Tray is unlocked; retry drawing.');
    }
    startDrawing(root: DiagramRoot): void {
        const spec = { type: 'ellipse', layerId: 'layer', parentId: 'tray', data: { title: 'Tray request' } };
        const available = root.session().drawing.availability(spec, { x: 150, y: 120, width: 120, height: 80 });

        root.session().setDrawingTool(spec);
        this.feedback.set(available.diagnostics[0]?.message ?? 'Drag inside the tray to request a new ellipse.');
    }
    insert(root: DiagramRoot): void {
        const result = root.session().drawing.execute({ type: 'ellipse', layerId: 'layer', parentId: 'tray', data: { title: 'Tray request' } }, { x: 150, y: 120, width: 120, height: 80 });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Insert ' + result.status + '.');
    }
    destinationText(root: DiagramRoot): string {
        const doc = this.snapshot();

        root.interaction();
        const drawing = root.session().drawing.getSnapshot();

        if (!doc.nodes.some((node) => node.id === 'tray')) return 'Request tray removed. Reset to restore.';

        return doc.nodes.filter((node) => node.parentId === 'tray').length + ' saved tray requests · drawing ' + drawing.status + (drawing.reason ? ': ' + drawing.reason : '') + ' · ' + this.feedback();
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
        this.revision.set(0);
        this.locked.set(true);
        this.feedback.set('Tray is locked; creation is rejected.');
    }
}
