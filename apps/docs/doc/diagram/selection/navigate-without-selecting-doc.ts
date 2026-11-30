import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, type DiagramViewport, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'selection-focus',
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
    selector: 'diagram-selection-navigate-without-selecting-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Choose <b>Focus next</b>, then use the canvas keyboard. Watch focus change separately from the selected items. <b>Select first card</b> and <b>Clear selection</b> change the selection without replacing the focused item.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Keyboard focus and selection controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Keyboard focus and selection">
                            <button pButton class="demo-action" type="button" (click)="focusNext(root, viewport)">Focus next</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="focusConnector(root, viewport)">Focus connector</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['first'])">Select first card</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select([])">Clear selection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Focus next returns keyboard focus to the canvas. Use arrows to navigate, Space to select, and Shift+Space to toggle. Selection buttons do not move keyboard focus.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Keyboard focus and selection canvas" [autoFit]="true" #viewport="pDiagramViewport" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ stateText(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The root exposes its current state through <i>root.interaction()</i>, including <i>selectedIds</i> and <i>focusedId</i>. <i>focus</i> changes the session's focused record; <i>navigate</i> finds and reveals a navigation target without
                selecting it. When a toolbar hands control back to the canvas, call the public viewport's <i>focus()</i> as the example does. Focusing an application input keeps its native keyboard behavior.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Canvas key</th>
                            <th>Default behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Arrow keys</td>
                            <td>Navigate between eligible items</td>
                        </tr>
                        <tr>
                            <td>Space / Shift+Space</td>
                            <td>Replace selection with the focused item / toggle its membership</td>
                        </tr>
                        <tr>
                            <td>Command/Ctrl+A</td>
                            <td>Select the current scene's nodes and connectors</td>
                        </tr>
                        <tr>
                            <td>Enter with no focused item</td>
                            <td>Focus the next item</td>
                        </tr>
                        <tr>
                            <td>Escape</td>
                            <td>Cancel an active gesture and clear keyboard focus</td>
                        </tr>
                        <tr>
                            <td>Alt+Arrow / Alt+Shift+Arrow</td>
                            <td>Move selected node roots by 1 / 10 world units</td>
                        </tr>
                        <tr>
                            <td>Tab</td>
                            <td>Follow ordinary browser focus order, including available handles</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>These defaults apply when focus is in the canvas; native interactive descendants retain their input behavior. Custom shortcut configuration can change the editing shortcuts. Escape outside a gesture does not clear the selected set.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectionNavigateWithoutSelectingDoc {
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

    focusNext(root: DiagramRoot, viewport: DiagramViewport): void {
        root.session().navigate('next');
        viewport.focus();
    }
    focusConnector(root: DiagramRoot, viewport: DiagramViewport): void {
        root.session().focus('link');
        viewport.focus();
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
    }

    code = {
        typescript: `root.session().focus('link');
root.session().navigate('next');
root.session().focus(null);`
    };
}
