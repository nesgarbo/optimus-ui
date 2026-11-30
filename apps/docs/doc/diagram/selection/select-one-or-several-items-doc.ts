import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramSelectionMode } from '@openng/optimus-ui/types/diagram';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'selection-modes',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'first', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'second', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 310, y: 110, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } },
            { id: 'third', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 140, y: 230, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Publish decision' } }
        ],
        connectors: [{ id: 'link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'first' }, target: { kind: 'node', nodeId: 'second' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-selection-select-one-or-several-items-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Click a node or connector to select it. Shift, Command or Ctrl-click toggles that item in the existing selection. Drag from empty canvas space to draw a marquee. Use the selectors below to try the same selection modes
                programmatically.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Selection modes controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Selection modes">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="selection-modes-target">Item</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="selection-modes-target"
                                    ariaLabel="Item"
                                    [options]="targets"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="target()"
                                    (ngModelChange)="target.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="selection-modes-mode">Mode</label
                                ><p-select class="w-44 max-w-full" inputId="selection-modes-mode" ariaLabel="Mode" [options]="modes" optionLabel="label" optionValue="value" [ngModel]="mode()" (ngModelChange)="mode.set($event)" appendTo="body" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="apply(root)">Apply selection</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select([])">Clear selection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Click a card or connector. Shift, Command or Ctrl-click toggles membership. Drag from empty canvas space to select a region.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Selection modes canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ stateText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>replace</i> is the default; it clears the previous set and adds valid supplied IDs. <i>add</i> retains existing members. <i>toggle</i> removes existing members and adds new ones. IDs must identify visible records on the current
                page. Visibility follows the scene's layer, container and notation rules; it does not require the item to be mounted in the viewport. Invalid or hidden IDs are omitted.
            </p>
            <p>
                A plain click on an unselected item replaces the selection. Pressing an already selected node preserves the selected group so you can move it together. An unmodified click on empty canvas space clears selection. A mouse marquee
                selects nodes and connectors returned by the scene's rectangle query; it is an intersection query, not a requirement that each entire item be enclosed. With an additive modifier it extends the previous selection.
            </p>
            <p>
                Moving, resizing and rotating transform node roots, not a selected connector's independent body. A selected ancestor absorbs its selected descendants for those operations. Selecting a connector remains useful for connection-specific
                commands.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectionSelectOneOrSeveralItemsDoc {
    readonly store = signal(createStore());

    stateText(root: DiagramRoot): string {
        const state = root.interaction();
        const model = this.store().getSnapshot();

        const name = (id: string): string => {
            const title = model.nodes.find((node) => node.id === id)?.data?.['title'];

            return typeof title === 'string' ? title : id === 'link' ? 'Request connector' : id;
        };

        return `Selected: ${state.selectedIds.map(name).join(', ') || 'none'}; keyboard focus: ${state.focusedId ? name(state.focusedId) : 'none'}`;
    }

    readonly target = signal('first');
    readonly mode = signal<DiagramSelectionMode>('replace');
    readonly targets = [
        { label: 'Review request', value: 'first' },
        { label: 'Approve request', value: 'second' },
        { label: 'Publish decision', value: 'third' },
        { label: 'Request connector', value: 'link' }
    ];
    readonly modes = [
        { label: 'Replace', value: 'replace' },
        { label: 'Add', value: 'add' },
        { label: 'Toggle', value: 'toggle' }
    ];
    apply(root: DiagramRoot): void {
        root.session().select([this.target()], this.mode());
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.target.set('first');
        this.mode.set('replace');
    }

    code = {
        typescript: `root.session().select(['first']); // replace
root.session().select(['second', 'link'], 'add');
root.session().select(['second'], 'toggle');
root.session().select([]); // clear`
    };
}
