import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import {
    DiagramCanvasUI,
    DiagramCommandGroupUI,
    DiagramEditorUI,
    DiagramErInspectorUI,
    DiagramErRoot,
    DiagramIdentity,
    DiagramModule,
    DiagramRoot,
    DiagramSidebarUI,
    DiagramToolsUI,
    DiagramZoomControlsUI,
    createDiagramErModule,
    createDiagramErNode,
    createDiagramErRelationship,
    createDiagramStore,
    createDiagramSymbolRegistry,
    readDiagramEr
} from '@openng/optimus-ui/diagram';
import type { DiagramConnectorRecord, DiagramErEntity, DiagramErField, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { EditorExampleFrame } from '@/doc/diagram/shared/editor-example-frame';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, afterRenderEffect, inject, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';

function field(table: string, name: string, datatype: string, flags: Partial<Pick<DiagramErField, 'primary' | 'foreign' | 'unique' | 'nullable' | 'default'>> = {}): DiagramErField {
    const id = table + ':' + name;

    return { id, name, datatype, nullable: false, leftPortId: id + ':left', rightPortId: id + ':right', ...flags };
}

function entity(id: string, name: string, fields: DiagramErField[]): DiagramErEntity {
    return { kind: 'entity', name, headerId: id + ':header', fieldsId: id + ':fields', fields };
}

function aroundTables(edge: DiagramConnectorRecord): DiagramConnectorRecord {
    return {
        ...edge,
        type: 'orthogonal',
        waypoints: [
            { x: 800, y: 140 },
            { x: 800, y: 500 }
        ]
    };
}

function model(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'order-schema-model',
        pages: [{ id: 'schema', name: 'Order model' }],
        layers: [{ id: 'tables', pageId: 'schema', name: 'Entities and relationships' }],
        nodes: [
            createDiagramErNode(entity('customer', 'Customer', [field('customer', 'id', 'Integer', { primary: true }), field('customer', 'email', 'String', { unique: true }), field('customer', 'name', 'String')]), {
                id: 'customer',
                pageId: 'schema',
                layerId: 'tables',
                bounds: { x: 40, y: 40, width: 280, height: 200 }
            }),
            createDiagramErNode(entity('order', 'Order', [field('order', 'id', 'Integer', { primary: true }), field('order', 'customerId', 'Integer', { foreign: true }), field('order', 'status', 'String', { default: "'draft'" })]), {
                id: 'order',
                pageId: 'schema',
                layerId: 'tables',
                bounds: { x: 460, y: 40, width: 280, height: 200 }
            }),
            createDiagramErNode(
                entity('line', 'OrderLine', [
                    field('line', 'id', 'Integer', { primary: true }),
                    field('line', 'orderId', 'Integer', { foreign: true }),
                    field('line', 'productId', 'Integer', { foreign: true }),
                    field('line', 'quantity', 'Integer', { default: '1' })
                ]),
                { id: 'line', pageId: 'schema', layerId: 'tables', bounds: { x: 460, y: 360, width: 280, height: 240 } }
            ),
            createDiagramErNode(entity('product', 'Product', [field('product', 'id', 'Integer', { primary: true }), field('product', 'sku', 'String', { unique: true }), field('product', 'unitPrice', 'Decimal')]), {
                id: 'product',
                pageId: 'schema',
                layerId: 'tables',
                bounds: { x: 40, y: 360, width: 280, height: 200 }
            })
        ],
        connectors: [
            createDiagramErRelationship(
                'customer-orders',
                'schema',
                'tables',
                { kind: 'node', nodeId: 'customer', portId: 'customer:id:right' },
                { kind: 'node', nodeId: 'order', portId: 'order:customerId:left' },
                { kind: 'relationship', relationship: 'non-identifying', name: 'places', source: { cardinality: '1..1' }, target: { cardinality: '0..many' } }
            ),
            aroundTables(
                createDiagramErRelationship(
                    'order-lines',
                    'schema',
                    'tables',
                    { kind: 'node', nodeId: 'order', portId: 'order:id:right' },
                    { kind: 'node', nodeId: 'line', portId: 'line:orderId:right' },
                    { kind: 'relationship', relationship: 'non-identifying', name: 'contains', source: { cardinality: '1..1' }, target: { cardinality: '0..many' } }
                )
            ),
            createDiagramErRelationship(
                'product-lines',
                'schema',
                'tables',
                { kind: 'node', nodeId: 'product', portId: 'product:id:right' },
                { kind: 'node', nodeId: 'line', portId: 'line:productId:left' },
                { kind: 'relationship', relationship: 'non-identifying', name: 'appears in', source: { cardinality: '1..1' }, target: { cardinality: '0..many' } }
            )
        ]
    };
}

@Component({
    selector: 'diagram-schema-modeler-edit-the-order-model-doc',
    imports: [
        AppCode,
        AppDocSectionText,
        DiagramExampleExport,
        DiagramIdentity,
        DiagramDemoControlRow,
        EditorExampleFrame,
        Accordion,
        AccordionPanel,
        AccordionHeader,
        AccordionContent,
        DiagramModule,
        DiagramErRoot,
        DiagramErInspectorUI,
        DiagramEditorUI,
        DiagramCanvasUI,
        DiagramSidebarUI,
        DiagramCommandGroupUI,
        DiagramToolsUI,
        DiagramZoomControlsUI,
        FormsModule,
        ButtonDirective,
        Select,
        ToggleSwitch
    ],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Edit an order model made of ER entities, field ports and relationships. The example combines the entity-relationship notation with a canvas, a searchable element field, history commands and a copied ER inspector. It edits descriptive
                diagram metadata; it does not connect to a database, generate SQL or run a migration.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <editor-example-frame #frame="editorExampleFrame" title="Order data model" description="Four entities. Field-level relationships. One editable model." firstNode="order"
                ><p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="schema" [symbols]="registry" [editingOptions]="editingOptions()">
                    <diagram-example-export filename="schema-modeler" /><p-diagram-er-root [showDefaultStatus]="false">
                        <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Order schema navigation">
                            <label class="grid grid-cols-1 gap-1 min-w-0 max-w-full text-sm leading-normal max-[600px]:basis-full max-[600px]:[flex:1_1_11rem]" for="schemamodeler-control-1"
                                ><span id="schemamodeler-control-1-label">Inspect</span
                                ><p-select
                                    ariaLabelledBy="schemamodeler-control-1-label"
                                    inputId="schemamodeler-control-1"
                                    class="w-72 min-w-0 max-w-full max-[600px]:w-full"
                                    ariaLabel="Order schema element"
                                    [options]="elements()"
                                    [group]="true"
                                    optionGroupLabel="label"
                                    optionGroupChildren="items"
                                    optionLabel="label"
                                    optionValue="id"
                                    [filter]="true"
                                    [showClear]="true"
                                    [ngModel]="selected()"
                                    (ngModelChange)="focus($event)"
                                    placeholder="Choose a table or relationship"
                                    [appendTo]="frame.expanded() ? frame.workspace()?.nativeElement : 'body'"
                            /></label>
                            <button pButton class="example-secondary" type="button" (click)="focus('order')">Edit Order fields</button>
                            <button pButton severity="secondary" class="example-secondary" type="button" [outlined]="true" (click)="fit()">Fit schema</button>
                            <button pButton severity="secondary" class="example-secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                            <label class="example-secondary" for="schema-example-readonly" id="schemamodeler-control-2-label"
                                >Read only<p-toggleswitch inputId="schema-example-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                            /></label>
                        </diagram-demo-control-row>
                        <div class="example-strip example-secondary" role="group" aria-label="Schema tables">
                            @for (table of tables(); track table.id) {
                                <button pButton severity="secondary" [text]="true" type="button" (click)="focus(table.id)" [attr.aria-pressed]="selected() === table.id">
                                    {{ table.name }} <small>{{ table.count }} fields</small>
                                </button>
                            }
                        </div>
                        <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="example-editor min-h-0! border-0! rounded-none!">
                            <div diagramEditorToolbar class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Schema changes and history">
                                <button pButton class="example-secondary" type="button" (click)="addDeliveryDate()" [disabled]="readOnly() || semantic()?.busy() || hasDeliveryDate()">Add delivery date to Order</button>
                                <p-diagram-tools-ui class="example-secondary" /><p-diagram-zoom-controls-ui /><p-diagram-command-group-ui label="Schema history" [commandIds]="['undo', 'redo']" />
                            </div>
                            <details diagramEditorStatus class="example-secondary px-4 pb-2">
                                <summary>Read the notation</summary>
                                <p class="text-xs text-muted-color m-0 pb-2">PK · primary key. FK · foreign key marker. UQ · unique. NOT NULL · required. Crow’s feet indicate many; dashed lines are non-identifying.</p>
                            </details>
                            <p-diagram-canvas-ui hint=""
                                ><p-diagram-viewport
                                    style="height: 660px; background: var(--p-diagram-canvas-background); color: var(--p-diagram-color)"
                                    class="min-w-0 [&_.p-diagram-label-text]:bg-[var(--p-diagram-canvas-background)] text-sm leading-[1.4] "
                                    label="Order schema modeling canvas"
                                    [autoFit]="true"
                                    [virtualization]="detailAtAllZooms"
                            /></p-diagram-canvas-ui>
                            <p-diagram-sidebar-ui diagramEditorEnd title="Schema details" [collapsible]="true" [(collapsed)]="detailsCollapsed">
                                @if (relationshipContext(); as relationship) {
                                    <div class="p-4 grid gap-2 border-b border-surface">
                                        <strong class="text-sm">{{ relationship.name }}</strong>
                                        <p class="m-0 text-xs leading-normal text-muted-color">{{ relationship.ends }}</p>
                                    </div>
                                }
                                <p-diagram-er-inspector-ui [entityId]="selected()" />
                            </p-diagram-sidebar-ui>
                        </p-diagram-editor-ui>
                        <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">
                            {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings().length ?? 0 }} completeness warnings
                        </p>
                        @if (semantic()?.warnings().length) {
                            <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                                ><p-accordion-panel value="1"
                                    ><p-accordion-header>Model completeness</p-accordion-header
                                    ><p-accordion-content
                                        ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                            <p>{{ warning.id }}: {{ warning.message }}</p>
                                            <p>Warnings guide authoring within this ER profile; they do not validate a database schema.</p>
                                        </div></p-accordion-content
                                    ></p-accordion-panel
                                ></p-accordion
                            >
                        }
                    </p-diagram-er-root></p-diagram-root
                ></editor-example-frame
            >
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><b>1.</b> Choose the <b>Order</b> shortcut or <b>Edit Order fields</b> to select the table and open <b>Schema details</b>. <b>Fit schema</b> shows the four entities.</p>
            <p><b>2.</b> Press <b>Add delivery date to Order</b>. A nullable Date field joins the entity in one semantic edit and the field count updates. Undo removes it and Redo restores it.</p>
            <p><b>3.</b> Use the details to rename a field or edit its datatype, default and key markers. Select a relationship to edit its cardinality, role or row binding.</p>
            <p><b>4.</b> Open <b>Read the notation</b> for the key markers and the relationship ends, and turn on <b>Read only</b> to inspect the model with editing disabled.</p>
            <p>
                The details panel starts collapsed and opens when you select something. The shortcuts and the searchable <b>Inspect</b> field read the same model and keep no editable copy of it. At 700px and below, open <b>Controls</b> for the
                secondary commands, or use <b>Expand workspace</b> for more room; Escape closes it and returns focus to its button.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            diagram-schema-modeler-edit-the-order-model-doc p-accordion.demo-disclosure:has(+ p-accordion.demo-disclosure),
            diagram-schema-modeler-edit-the-order-model-doc p-accordion.demo-disclosure > p-accordion-panel:has(+ p-accordion-panel) {
                --p-accordion-panel-border-width: 0 0 1px 0;
            }
            diagram-schema-modeler-edit-the-order-model-doc .p-diagram-node[data-node-type='er-entity'] .p-diagram-node-shape > rect {
                stroke: var(--example-border);
            }
            diagram-schema-modeler-edit-the-order-model-doc [data-compartment-row] {
                font-family: 'Geist Mono', monospace;
                font-size: 12px;
                fill: var(--example-ink);
            }
            diagram-schema-modeler-edit-the-order-model-doc [data-compartment-row$=':header'] {
                font-family: inherit;
                font-size: 16px;
                font-weight: 650;
            }
            diagram-schema-modeler-edit-the-order-model-doc [data-compartment-row$=':fields'] {
                font-family: inherit;
                font-size: 11px;
                fill: var(--example-muted);
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class SchemaModelerEditTheOrderModelDoc {
    readonly registry = createDiagramSymbolRegistry();
    readonly store = this.create();
    readonly snapshot = signal(this.store.getSnapshot());
    readonly revision = signal(this.store.revision);
    readonly root = viewChild(DiagramRoot);
    readonly semantic = viewChild(DiagramErRoot);
    readonly readOnly = signal(false);
    readonly detailsCollapsed = signal(true);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly hasDeliveryDate = computed(() => {
        const node = this.snapshot().nodes.find((n) => n.id === 'order');
        const entity = node && readDiagramEr(node);

        return entity?.kind === 'entity' && entity.fields.some((f) => f.id === 'order:deliverBy');
    });
    readonly tables = computed(() =>
        this.snapshot().nodes.flatMap((n) => {
            const d = readDiagramEr(n);

            return d?.kind === 'entity' ? [{ id: n.id, name: d.name, count: d.fields.length }] : [];
        })
    );
    readonly elements = computed(() => {
        const snapshot = this.snapshot();
        const tables = snapshot.nodes.flatMap((record) => {
            const data = readDiagramEr(record);

            return data?.kind === 'entity' ? [{ id: record.id, label: data.name }] : [];
        });
        const name = (id: string) => tables.find((table) => table.id === id)?.label ?? id;
        const relationships = snapshot.connectors.flatMap((edge) => {
            const data = readDiagramEr(edge);

            return data?.kind === 'relationship' ? [{ id: edge.id, label: `${edge.source.kind === 'node' ? name(edge.source.nodeId) : 'Source'} → ${edge.target.kind === 'node' ? name(edge.target.nodeId) : 'Target'} · ${data.name}` }] : [];
        });

        return [
            { label: 'Tables', items: tables },
            { label: 'Relationships', items: relationships }
        ];
    });
    readonly relationshipContext = computed(() => {
        const edge = this.snapshot().connectors.find((record) => record.id === this.selected());
        const data = edge && readDiagramEr(edge);

        if (!edge || data?.kind !== 'relationship') return null;

        const name = (id: string) => this.elements()[0].items.find((table) => table.id === id)?.label ?? id;
        const count = { '0..1': 'zero or one', '1..1': 'exactly one', '0..many': 'zero or more', '1..many': 'one or more' };
        const source = edge.source.kind === 'node' ? name(edge.source.nodeId) : 'Source';
        const target = edge.target.kind === 'node' ? name(edge.target.nodeId) : 'Target';

        return { name: `${source} → ${target}`, ends: `${source}: ${count[data.source.cardinality]}. ${target}: ${count[data.target.cardinality]}.` };
    });
    private create() {
        const made = createDiagramStore(model(), { notationModules: [createDiagramErModule()] });

        if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

        return made.value;
    }
    focus(id: string | null): void {
        const root = this.root();

        if (!root) return;

        root.session().select(id ? [id] : []);

        if (id) {
            this.detailsCollapsed.set(false);
            root.session().focus(id);
            root.session().fit([id]);
        }
    }
    fit(): void {
        this.root()?.session().fit();
    }
    fitSelected(): void {
        const id = this.selected();

        if (id) this.root()?.session().fit([id]);
    }
    addDeliveryDate(): void {
        if (this.readOnly() || this.hasDeliveryDate()) return;

        const node = this.store.getRecord('nodes', 'order');
        const data = node && readDiagramEr(node);

        if (data?.kind !== 'entity') return;

        const next = JSON.parse(JSON.stringify(data)) as DiagramErEntity;

        next.fields.push(field('order', 'deliverBy', 'Date', { nullable: true }));
        this.semantic()?.run((editor) => editor.update('order', next));
        this.focus('order');
    }
    constructor() {
        afterRenderEffect(() => {
            if (this.selected()) this.detailsCollapsed.set(false);
        });
        const remove = this.store.subscribeCommits(() => {
            this.snapshot.set(this.store.getSnapshot());
            this.revision.set(this.store.revision);
        });

        inject(DestroyRef).onDestroy(() => {
            remove();
            this.store.dispose();
            this.registry.dispose();
        });
    }
}
