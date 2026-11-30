import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'example',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'review', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 60, y: 70, width: 160, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'approve', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 145, y: 110, width: 160, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } },
            { id: 'archive', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 460, y: 60, width: 140, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Archive request' } }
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
    selector: 'diagram-arrange-change-stacking-duplicate-or-delete-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select Review request and compare front/back or one-step order changes. Then select the linked pair and choose Duplicate or Delete. The status shows saved record counts and order; Undo reverses the complete graph change.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Stack, duplicate and delete controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Stack, duplicate and delete actions">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['review'])">Select review card</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['review', 'approve'])">Select linked pair</button>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="stack-action">Selection action</label
                                ><p-select class="w-44 max-w-full" inputId="stack-action" [options]="actions" optionLabel="label" optionValue="value" [ngModel]="action()" (ngModelChange)="action.set($event)" appendTo="body" />
                            </div>
                            <button pButton class="demo-action" type="button" [pDiagramCommand]="action()" #currentAction="pDiagramCommand">{{ currentAction.context().label }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Review request overlaps Approve request. Change its order, or duplicate/delete the linked pair. Undo restores the complete accepted graph change.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Stack, duplicate and delete canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ graphText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Public edit command</th>
                            <th>Scope</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>order</i> with <i>front</i> / <i>back</i></td>
                            <td>Moves selected records to the end/start of their layer's collection order.</td>
                        </tr>
                        <tr>
                            <td><i>order</i> with <i>forward</i> / <i>backward</i></td>
                            <td>Moves one step while retaining selected relative order.</td>
                        </tr>
                        <tr>
                            <td><i>duplicate</i> with optional <i>offset: &#123; x, y &#125;</i></td>
                            <td>Copies the supported selected graph through the clipboard planning path, with new identities.</td>
                        </tr>
                        <tr>
                            <td><i>delete</i></td>
                            <td>Removes selected nodes, their owned descendants and affected connectors, or selected connectors alone.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Order does not transfer a record to another layer. Node and connector collections are reordered independently within each layer. Duplicate preserves supported ownership and internal connections; external links are not an independent
                graph copy promise. See the Clipboard for fragments, remapping and specialized ownership.
            </p>
            <p>
                The example's action selector delegates to <i>button[pDiagramCommand]</i> using built-in IDs <i>front</i>, <i>back</i>, <i>forward</i>, <i>backward</i>, <i>duplicate</i> and <i>delete</i>. It shows current availability and reason, and
                execution checks again. A valid operation that would change nothing returns <i>noop</i> without a new history step; rejection leaves the saved graph unchanged.
            </p>
            <p>
                Current policy governs Undo as well as the initial action. Use the owning container, swimlane or notation API when it controls the selected geometry. Reset restores the fixture, selection, history, action selector and initial fitted
                view.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArrangeChangeStackingDuplicateOrDeleteDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly action = signal('front');
    readonly actions = [
        { label: 'Bring to front', value: 'front' },
        { label: 'Send to back', value: 'back' },
        { label: 'Bring forward one step', value: 'forward' },
        { label: 'Send backward one step', value: 'backward' },
        { label: 'Duplicate selection', value: 'duplicate' },
        { label: 'Delete selection', value: 'delete' }
    ];
    graphText(root: DiagramRoot): string {
        const doc = this.snapshot(),
            result = root.interaction().editResult;

        return doc.nodes.length + ' cards · ' + doc.connectors.length + ' connectors · order: ' + doc.nodes.map((node) => String(node.data?.['title'])).join(' → ') + (result ? ' · ' + (result.diagnostics[0]?.message ?? result.status) : '');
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
        this.action.set('front');
    }
}
