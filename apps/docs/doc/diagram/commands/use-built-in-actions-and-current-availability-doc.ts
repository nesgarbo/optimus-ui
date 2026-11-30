import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramCommandGroupUI, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramEditingOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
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
    selector: 'diagram-commands-use-built-in-actions-and-current-availability-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramCommandGroupUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select Review request, duplicate it, then Undo. Turn read-only on: editing commands disable while Fit stays available. The copied command group supplies Undo and Redo beside individual <i>pDiagramCommand</i> buttons.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)" [editingOptions]="editing()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Built-in commands controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Built-in commands actions">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['review'])">Select review card</button
                            ><button pButton class="demo-action" type="button" [outlined]="!readOnly()" [attr.aria-pressed]="readOnly()" (click)="toggleReadOnly()">{{ readOnly() ? 'Read-only on' : 'Read-only off' }}</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="duplicate">Duplicate</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="delete">Delete</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <p-diagram-command-group-ui label="History" [commandIds]="historyIds" /><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Select Review request to enable applicable commands. Turn read-only on and compare disabled editing commands with available view commands. Undo/Redo use the copied command group.
                    </p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Built-in commands canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ commandText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Import <i>DiagramCommandButton</i> from <i>&#64;primeui/angular-diagram</i> for <i>button[pDiagramCommand]</i>; copied <i>DiagramCommandGroupUI</i> comes from your local Diagram UI path. Each button uses the required ID, native
                disabled state and current reason title. The group accepts <i>commandIds</i> (default Undo, Redo, Fit) and <i>label</i> (default “Diagram commands”). It needs an ancestor root.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Built-in IDs</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>undo</i>, <i>redo</i></td>
                            <td>Current editor history policy.</td>
                        </tr>
                        <tr>
                            <td><i>delete</i>, <i>duplicate</i>, <i>rotate</i></td>
                            <td>Selected graph edits; rotate uses 15°.</td>
                        </tr>
                        <tr>
                            <td><i>front</i>, <i>back</i>, <i>forward</i>, <i>backward</i></td>
                            <td>Layer-local collection order.</td>
                        </tr>
                        <tr>
                            <td><i>align-x</i>, <i>align-y</i>, <i>distribute-x</i>, <i>distribute-y</i></td>
                            <td>Center alignment or distribution on the chosen axis.</td>
                        </tr>
                        <tr>
                            <td><i>fit</i>, <i>fit-selection</i>, <i>zoom-in</i>, <i>zoom-out</i></td>
                            <td>Session navigation.</td>
                        </tr>
                        <tr>
                            <td><i>select</i>, <i>pan</i>, <i>connect</i></td>
                            <td>Active tool; Connect retains connection policy.</td>
                        </tr>
                        <tr>
                            <td><i>copy</i>, <i>cut</i>, <i>paste</i></td>
                            <td>Clipboard controller and its configured host adapter.</td>
                        </tr>
                        <tr>
                            <td><i>nudge-ArrowRight-1</i> and direction/10 variants</td>
                            <td>Node movement in world units.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Query <i>session.commands.state(id)</i> or <i>list(ids?)</i> for availability, diagnostics and a display reason. Execution resolves and checks again, so stale availability is not permission to commit. Rejected actions leave the model
                unchanged; valid no-change edits return <i>noop</i>. View commands also return <i>noop</i> because they do not create a model transaction.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommandsUseBuiltInActionsAndCurrentAvailabilityDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly historyIds = ['undo', 'redo'];
    readonly readOnly = signal(false);
    readonly editing = computed<DiagramEditingOptions>(() => ({ readOnly: this.readOnly() }));
    toggleReadOnly(): void {
        this.readOnly.update((value) => !value);
    }
    commandText(root: DiagramRoot): string {
        root.interaction();
        this.snapshot();
        const duplicate = root.session().commands.state('duplicate');

        return (
            this.snapshot().nodes.length +
            ' cards · Duplicate ' +
            (duplicate.available ? 'available' : duplicate.reason) +
            ' · ' +
            (root.interaction().editResult?.diagnostics[0]?.message ?? root.interaction().editResult?.status ?? 'Choose a command.')
        );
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
        this.readOnly.set(false);
    }
}
