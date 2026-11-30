import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramCommandDefinition, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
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
    selector: 'diagram-commands-resolve-a-useful-custom-action-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Choose a move distance, select Review request and focus the canvas. Use the button or <b>Alt+M</b>. Block the host move rule, then <b>Try current action</b> to see the current rejection without bypassing availability.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)" [commands]="commands">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Custom move command controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Custom move command actions">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['review']); viewport.focus()">Select review and focus canvas</button>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="command-distance">Move distance (world units)</label
                                ><p-inputnumber inputId="command-distance" [ngModel]="distance()" (ngModelChange)="setDistance($event)" [min]="1" [max]="100" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" pDiagramCommand="move-selected">Move right (Alt+M)</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Choose the distance, select Review request and use Move right or Alt+M with canvas focus. Block the host rule, then Try current action to observe a rejected result.</p>
                    <div class="controls extra-controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Host move rule">
                        <button pButton class="demo-action" type="button" [outlined]="!allowed()" [attr.aria-pressed]="allowed()" (click)="toggleAllowed()">{{ allowed() ? 'Host move allowed' : 'Host move blocked' }}</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="tryAction(root)">Try current action</button>
                    </div>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Custom move command canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ customText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The definition has an ID, label, description and shortcut. Its <i>resolve(context)</i> filters the current selection to nodes and returns a node move action using the current distance. Empty selection resolves to null. The additional
                availability callback can restrict that result, but cannot grant permission rejected by the node editor.
            </p>
            <p>
                Root <i>commands</i> replaces matching registry IDs for that root only. In this example its stable definition array adds <i>move-selected</i>; it does not override a built-in. For imperative registration,
                <i>session.commands.register(definition, replace?)</i> defaults replace to false. Retain and call its disposer; it removes that registration, including out-of-order replacement cleanup. Root-owned definitions are registered/reconciled
                and disposed by the wrapper.
            </p>
            <p>
                <i>DiagramAuthoringAction</i> routes to node, structure, swimlane, connection, drawing, history, view or clipboard owners. Connection approval and controlled acknowledgement remain with those owners. Direct host store transactions
                have a different authority; do not use them to impersonate a resolved editor action.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommandsResolveAUsefulCustomActionDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly distance = signal(20);
    readonly allowed = signal(true);
    readonly feedback = signal('Select Review request.');
    readonly attempt = signal<{ revision: number; message: string } | null>(null);
    readonly commands: readonly DiagramCommandDefinition[] = [
        {
            id: 'move-selected',
            label: 'Move selection right',
            description: 'Move selected node roots by the chosen distance.',
            shortcut: { key: 'm', alt: true },
            resolve: (context) => {
                const ids = context.selectedIds.filter((id) => !!this.store().getRecord('nodes', id));

                return ids.length ? { editor: 'node', ids, command: { kind: 'move', delta: { x: this.distance(), y: 0 } } } : null;
            },
            availability: () => (this.allowed() ? { available: true, diagnostics: [] } : { available: false, diagnostics: [{ code: 'invalid-command', path: '', message: 'Host move rule is blocked; allow it to retry.' }] })
        }
    ];
    setDistance(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= 1 && value <= 100) this.distance.set(value);
    }
    toggleAllowed(): void {
        this.allowed.update((value) => !value);
    }
    tryAction(root: DiagramRoot): void {
        const result = root.session().commands.execute('move-selected');
        const reason = 'diagnostics' in result ? result.diagnostics[0]?.message : '';

        this.attempt.set({ revision: this.store().revision, message: reason || 'Move ' + result.status + '.' });
    }
    customText(root: DiagramRoot): string {
        const interaction = root.interaction();
        const state = root.session().commands.state('move-selected');
        const node = this.snapshot().nodes.find((node) => node.id === 'review');

        if (!node) return 'Review request removed. Reset to restore.';

        const attempt = this.attempt();
        const result = interaction.editResult;
        const latest = attempt && attempt.revision === this.store().revision ? 'Last explicit try: ' + attempt.message : result ? 'Editor action: ' + (result.diagnostics[0]?.message ?? result.status) : this.feedback();

        return 'Review request X: ' + node.bounds.x.toFixed(0) + ' · ' + (state.available ? 'Move available' : state.reason) + ' · ' + latest;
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
        this.distance.set(20);
        this.allowed.set(true);
        this.feedback.set('Select Review request.');
        this.attempt.set(null);
    }
}
