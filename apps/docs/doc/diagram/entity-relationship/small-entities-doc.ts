import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Accordion, AccordionContent, AccordionHeader, AccordionPanel } from '@openng/optimus-ui/accordion';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandGroupUI,
    DiagramErInspectorUI,
    DiagramErRoot,
    DiagramIdentity,
    DiagramModule,
    DiagramRoot,
    createDiagramErModule,
    createDiagramErNode,
    createDiagramErRelationship,
    createDiagramStore,
    createDiagramSymbolRegistry,
    readDiagramEr
} from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DiagramErEntity, DiagramErField, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';

function entity(id: string, name: string): DiagramErEntity {
    const field = (key: string, label: string, primary = false): DiagramErField => ({
        id: id + ':' + key,
        name: label,
        leftPortId: id + ':' + key + ':left',
        rightPortId: id + ':' + key + ':right',
        datatype: 'Integer',
        nullable: !primary,
        ...(primary ? { primary: true } : {})
    });

    return { kind: 'entity', name, headerId: id + ':header', fieldsId: id + ':fields', fields: [field('id', 'id', true), { ...field('code', 'code'), datatype: 'String', default: "'draft'", unique: true }] };
}

function model(): DiagramModel {
    const doc: DiagramModel = {
        schemaVersion: 1,
        id: 'SmallEntitiesDemo-document',
        pages: [{ id: 'p', name: 'Small entity model' }],
        layers: [{ id: 'l', pageId: 'p', name: 'Model' }],
        nodes: [
            createDiagramErNode(entity('customer', 'Customer'), { id: 'customer', pageId: 'p', layerId: 'l', bounds: { x: 35, y: 40, width: 250, height: 155 } }),
            createDiagramErNode(
                {
                    ...entity('order', 'Order'),
                    fields: [...entity('order', 'Order').fields, { id: 'order:customer', name: 'customerId', leftPortId: 'order:customer:left', rightPortId: 'order:customer:right', datatype: 'Integer', nullable: false, foreign: true }]
                },
                { id: 'order', pageId: 'p', layerId: 'l', bounds: { x: 410, y: 40, width: 250, height: 180 } }
            )
        ],
        connectors: [
            createDiagramErRelationship(
                'orders',
                'p',
                'l',
                { kind: 'node', nodeId: 'customer', portId: 'customer:id:right' },
                { kind: 'node', nodeId: 'order', portId: 'order:customer:left' },
                { kind: 'relationship', relationship: 'non-identifying', name: 'places', source: { cardinality: '1..1' }, target: { cardinality: '0..many' } }
            )
        ]
    };

    return doc;
}

@Component({
    selector: 'diagram-entity-relationship-small-entities-doc',
    imports: [
        AppCode,
        AppDocSectionText,
        DiagramIdentity,
        DiagramDemoControlRow,
        Accordion,
        AccordionPanel,
        AccordionHeader,
        AccordionContent,
        DiagramModule,
        DiagramErRoot,
        DiagramErInspectorUI,
        DiagramCommandGroupUI,
        FormsModule,
        ButtonDirective,
        Select,
        ToggleSwitch
    ],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                An entity is one node with a header and a <i>fields</i> compartment; each field is a row with its own ports. Customer places zero or many Orders. Select an entity to inspect its fields, or select the relationship to edit its
                endpoints. The foreign marker on customerId is descriptive: the drawn binding of the row does not establish a foreign-key mapping.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-er-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Small entity model editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="smallentities-control-1"
                            ><span id="smallentities-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="smallentities-control-1-label"
                                inputId="smallentities-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Small entity model element"
                                [options]="entities()"
                                [group]="true"
                                optionGroupLabel="label"
                                optionGroupChildren="items"
                                optionLabel="label"
                                optionValue="id"
                                [showClear]="true"
                                [filter]="true"
                                [ngModel]="selected()"
                                (ngModelChange)="select($event)"
                                placeholder="Choose an element"
                                appendTo="body"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0"><button pButton type="button" (click)="select('customer')">Focus Customer</button></div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit all</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><label
                            class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal"
                            for="small-entities-demo-readonly"
                            id="smallentities-control-2-label"
                            >Read only<p-toggleswitch inputId="small-entities-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Customer places zero or many Orders. Select an entity to inspect fields, or select places to edit its endpoints. The foreign marker on customerId is descriptive; the drawn row binding does not establish a foreign-key mapping.
                    </p>
                    <div class="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label="Canvas detail views">
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('customer')">Customer fields</button
                        ><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('order')">Order fields</button
                        ><button pButton type="button" severity="secondary" [outlined]="true" (click)="view.frame('orders')">Relationship</button>
                    </div>
                    <p-diagram-viewport
                        [initialFrame]="{ targetId: 'customer' }"
                        #view="pDiagramViewport"
                        style="height: 440px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [virtualization]="detailAtAllZooms"
                        label="Small entity model canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings().length ?? 0 }} completeness warnings
                    </div>
                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <p-diagram-er-inspector-ui [entityId]="selected()" />
                    </section>
                    @if (semantic()?.warnings()?.length) {
                        <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                            ><p-accordion-panel value="1"
                                ><p-accordion-header>Completeness warnings</p-accordion-header
                                ><p-accordion-content
                                    ><div class="demo-panel-body max-h-96 overflow-auto wrap-anywhere">
                                        <ul class="warning-list mx-0 my-2 ps-5">
                                            @for (warningRow of semantic()?.warnings() ?? [] | diagramIdentity; track warningRow.key) {
                                                @let warning = warningRow.value;
                                                <li>{{ warning.id }}: {{ warning.message }}</li>
                                            }
                                        </ul>
                                    </div></p-accordion-content
                                ></p-accordion-panel
                            ></p-accordion
                        >
                    }
                </p-diagram-er-root></p-diagram-root
            >
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The store is created with <i>createDiagramErModule()</i> and the form is bound to the first selected record. Datatypes and defaults are inert text: nothing evaluates SQL. Read only disables writes, and Restart example starts again
                with an empty history.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            p-accordion.demo-disclosure:has(+ p-accordion.demo-disclosure),
            p-accordion.demo-disclosure > p-accordion-panel:has(+ p-accordion-panel) {
                --p-accordion-panel-border-width: 0 0 1px 0;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EntityRelationshipSmallEntitiesDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(this.create());
    readonly snapshot = signal(this.store().getSnapshot());
    readonly revision = signal(0);
    readonly root = viewChild(DiagramRoot);
    readonly semantic = viewChild(DiagramErRoot);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly entities = computed(() => {
        const doc = this.snapshot();
        const groups = new Map<string, { label: string; id: string }[]>();

        const nameFor = (id: string) => {
            const record = doc.nodes.find((n) => n.id === id);
            const data = record && readDiagramEr(record);

            return data && 'name' in data ? data.name : id;
        };

        for (const record of [...doc.nodes, ...doc.connectors]) {
            const data = readDiagramEr(record);

            if (!data) continue;

            const kind = data.kind;
            let label = 'name' in data ? data.name || kind : kind;

            if (kind === 'relationship' && 'relationship' in data) {
                const edge = doc.connectors.find((e) => e.id === record.id)!;

                label = (edge.source.kind === 'node' ? nameFor(edge.source.nodeId) : 'Source') + ' → ' + (edge.target.kind === 'node' ? nameFor(edge.target.nodeId) : 'Target') + ' · ' + data.relationship;
            }

            const group = groups.get(kind) ?? [];

            group.push({ id: record.id, label });
            groups.set(kind, group);
        }

        return [...groups].map(([label, items]) => ({ label, items }));
    });
    private create() {
        const made = createDiagramStore(model(), { notationModules: [createDiagramErModule()] });

        if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

        return made.value;
    }
    select(id: string | null) {
        this.root()
            ?.session()
            .select(id ? [id] : []);
    }
    fit() {
        this.root()?.session().fit();
    }
    fitSelected() {
        const id = this.selected();

        if (id) this.root()?.session().fit([id]);
    }
    restart() {
        const previous = this.store();

        this.store.set(this.create());
        this.readOnly.set(false);
        previous.dispose();
    }

    constructor() {
        effect((onCleanup) => {
            const store = this.store();

            this.snapshot.set(store.getSnapshot());
            this.revision.set(store.revision);
            onCleanup(
                store.subscribeCommits(() => {
                    this.snapshot.set(store.getSnapshot());
                    this.revision.set(store.revision);
                })
            );
        });
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
            this.registry.dispose();
        });
    }
}
