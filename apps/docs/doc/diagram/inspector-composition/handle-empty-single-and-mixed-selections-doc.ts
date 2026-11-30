import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramInspectorUI, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'inspector-states-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request', detail: 'Confirm scope' } },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid inspector-states-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-inspector-composition-handle-empty-single-and-mixed-selections-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramInspectorUI, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose a selection, then compare Lock request and Read only. You can also select on canvas: the selector reflects that live choice, including other selections. The inspector reports the outcome of supported edits in its own status
                region.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [editingOptions]="editingOptions()">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Selection inspector controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Selection inspector choices">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="inspectorstates-control-1"
                                ><span id="inspectorstates-control-1-label">Selection</span
                                ><p-select
                                    ariaLabelledBy="inspectorstates-control-1-label"
                                    inputId="inspectorstates-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Selection"
                                    [options]="selections"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="selectedChoice(root)"
                                    (ngModelChange)="select(root, $event)"
                                    appendTo="body" /></label
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="locked()" (click)="locked.set(!locked())">{{ locked() ? 'Unlock request' : 'Lock request' }}</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="readOnly()" (click)="readOnly.set(!readOnly())">{{ readOnly() ? 'Enable editing' : 'Read only' }}</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose an empty, shape, connector or mixed selection. A locked request remains selectable but its edit fields follow current permissions. The generic inspector appends the projected application note below its own controls.
                    </p>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Inspector states canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                    <div class="panel-space px-4 pt-0 pb-4 overflow-auto max-h-96">
                        <p-diagram-inspector-ui><p class="application-note p-4 m-0">Application note: confirm the review before publishing.</p></p-diagram-inspector-ui>
                    </div>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Selection</th>
                            <th>Generic controls</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Empty</td>
                            <td>Selection hint</td>
                        </tr>
                        <tr>
                            <td>One shape</td>
                            <td>Name/label, Transform and Arrange</td>
                        </tr>
                        <tr>
                            <td>One connector</td>
                            <td>Connector properties, label and Arrange</td>
                        </tr>
                        <tr>
                            <td>Multiple or mixed records</td>
                            <td>Selection count and available group Arrange actions</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Name changes <i>data.title</i>; the label control edits or creates the supported saved label. The canvas renders saved labels separately from custom node content. Avoid painting a duplicate centered title behind an authored centered
                label. Transform reads current geometry for position and saved bounds/rotation where applicable. Connector conversion and decorator choices follow the part's actual subset; it is not a generic form for every record property.
            </p>
            <p>Projected content in <i>DiagramInspectorUI</i> appends after those controls and status. It cannot replace its generic body through a named slot.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InspectorCompositionHandleEmptySingleAndMixedSelectionsDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();

        return state.selectedIds.length + ' selected · ' + (this.feedback() || 'Changes use the shared model and history.');
    }
    readonly locked = signal(false);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly(), constraints: new Map([['request', { locked: this.locked() }]]) }));
    readonly selections = [
        { label: 'Canvas selection', value: 'custom' },
        { label: 'Empty', value: 'none' },
        { label: 'Request shape', value: 'node' },
        { label: 'Ready connector', value: 'connector' },
        { label: 'Shape and connector', value: 'mixed' }
    ];
    selectedChoice(root: DiagramRoot): string {
        const ids = root.interaction().selectedIds;

        if (!ids.length) return 'none';

        if (ids.length === 1 && ids[0] === 'request') return 'node';

        if (ids.length === 1 && ids[0] === 'review-flow') return 'connector';

        return ids.length === 2 && ids.includes('request') && ids.includes('review-flow') ? 'mixed' : 'custom';
    }
    select(root: DiagramRoot, value: string): void {
        if (value === 'custom') return;

        root.session().select(value === 'node' ? ['request'] : value === 'connector' ? ['review-flow'] : value === 'mixed' ? ['request', 'review-flow'] : []);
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
        this.feedback.set('');
        this.locked.set(false);
        this.readOnly.set(false);
    }
}
