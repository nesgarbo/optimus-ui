import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, createDiagramSymbolNode, createDiagramSymbolRegistry, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramModel, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const artwork = {
    id: 'example.ticket',
    name: 'Ticket',
    description: 'Reusable registered ticket artwork.',
    category: 'Application',
    width: 120,
    height: 80,
    boundary: 'rectangle',
    ports: [],
    graphics: [
        { key: 'body', kind: 'path', d: 'M 1 1 L 119 1 L 119 28 Q 106 40 119 52 L 119 79 L 1 79 L 1 52 Q 14 40 1 28 Z', fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 },
        { key: 'title', kind: 'text', x: 60, y: 45, text: 'Ticket', fontSize: 16, anchor: 'middle', fill: 'currentColor', stroke: 'none' }
    ]
} satisfies DiagramSymbolDefinition;

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'example',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            createDiagramSymbolNode(artwork, { id: 'ticket', pageId: 'page', layerId: 'layer', bounds: { x: 40, y: 65, width: 180, height: 120 }, data: { title: 'Registered ticket' } }),
            { id: 'task', type: 'rectangle', pageId: 'page', layerId: 'layer', bounds: { x: 310, y: 85, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Rectangle task' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-drawing-registered-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Choose the registered ticket or the rectangle task, select it, then duplicate or edit it. The ticket was created with <i>createDiagramSymbolNode</i> and is resolved by the <i>DiagramSymbolRegistry</i> of the root.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)" [symbols]="registry">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Registered drawing choices controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Registered drawing choices actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="saved-drawing">Saved drawing</label>
                                <p-select class="w-44 max-w-full" inputId="saved-drawing" [options]="choices" optionLabel="label" optionValue="value" [ngModel]="choice()" (ngModelChange)="choice.set($event)" appendTo="body" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="selectDrawing(root)">Select drawing</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="duplicate">Duplicate selection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose the registered ticket or the rectangle, then select and duplicate it. Registered artwork is already a symbol node; drawing a new symbol uses the palette path linked in the guide.
                    </p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <ng-container *pDiagramNodeDef="'symbol'"></ng-container>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Registered drawing choices canvas" [autoFit]="true"></p-diagram-viewport>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">
                        Selected drawing: {{ selectedName(root) }} · {{ snapshot().nodes.length }} saved nodes. Selection does not create a shape.
                    </p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramDrawingSpec</i> has no symbol reference and no extensions member, so <i>type: 'symbol'</i> cannot select registered artwork by itself. To insert a new registered symbol, use the palette. To create a typed symbol node, use
                <i>createDiagramSymbolNode</i>. For an application node type, register a node template and draw that type: it does not become a registry symbol. The example selects artwork that already exists instead of patching a primitive after
                drawing.
            </p>
        </app-docsectiontext>
    `
})
export class DrawingRegisteredDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    readonly registry = createDiagramSymbolRegistry();
    private readonly unregister = this.registry.register(artwork);
    readonly choice = signal('ticket');
    readonly choices = [
        { label: 'Registered ticket', value: 'ticket' },
        { label: 'Rectangle task', value: 'task' }
    ];
    selectDrawing(root: DiagramRoot): void {
        root.session().select([this.choice()]);
    }
    selectedName(root: DiagramRoot): string {
        return (
            root
                .interaction()
                .selectedIds.map((id) => String(this.snapshot().nodes.find((node) => node.id === id)?.data?.['title'] ?? id))
                .join(', ') || 'none'
        );
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.unregister();
            this.registry.dispose();
            this.store().dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.choice.set('ticket');
    }
}
