import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Accordion, AccordionContent, AccordionHeader, AccordionPanel } from '@openng/optimus-ui/accordion';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandGroupUI,
    DiagramErEntityUI,
    DiagramErFieldsUI,
    DiagramErInspectorHost,
    DiagramErRelationshipEndsUI,
    DiagramErRelationshipUI,
    DiagramErRoot,
    DiagramErStatusUI,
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
        id: 'EntityFieldsDemo-document',
        pages: [{ id: 'p', name: 'Entity fields' }],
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
    selector: 'diagram-entity-relationship-entity-fields-doc',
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
        DiagramErInspectorHost,
        DiagramErEntityUI,
        DiagramErFieldsUI,
        DiagramErRelationshipUI,
        DiagramErRelationshipEndsUI,
        DiagramErStatusUI,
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
                Rename, move or collapse the fields of Customer and the relationship that ends on the id row stays attached, because the field and port IDs do not change. Try nullable primary marks the primary key as nullable and is rejected.
                Removing the connected field is rejected until the relationship is reconnected or removed.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-er-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Entity fields editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="entityfields-control-1"
                            ><span id="entityfields-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="entityfields-control-1-label"
                                inputId="entityfields-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Entity fields element"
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
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="select('customer')">Focus Customer</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="renameField()" [disabled]="readOnly() || semantic()?.busy()">Rename connected field</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="moveField()" [disabled]="readOnly() || semantic()?.busy()">Move connected field</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="collapse()" [disabled]="readOnly() || semantic()?.busy()">Toggle fields</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try nullable primary</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="removeField()" [disabled]="readOnly() || semantic()?.busy()">Try removing connected field</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><label
                            class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal"
                            for="entity-fields-demo-readonly"
                            id="entityfields-control-2-label"
                            >Read only<p-toggleswitch inputId="entity-fields-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Rename and reorder the connected id field without changing its identity. Collapse hides the field compartment while retaining anchors. A primary field cannot be nullable, and a connected field cannot be removed. Use the copied
                        form for datatype, default and key markers.
                    </p>
                    <p-diagram-viewport
                        style="height: 440px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Entity fields canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings().length ?? 0 }} completeness warnings
                    </div>
                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <div pDiagramErInspectorHost [entityId]="selected()" class="grid gap-4">
                            <p-diagram-er-entity-ui />
                            <p-diagram-er-fields-ui />
                            <p-diagram-er-relationship-ui />
                            <p-diagram-er-relationship-ends-ui />
                            <p-diagram-er-status-ui />
                        </div>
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
            <p>Every button sends the complete desired entity to <i>DiagramErEditor.update</i>. Collapsing the fields hides their rows and shrinks the node; expanding restores them.</p>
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
export class EntityRelationshipEntityFieldsDoc {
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

    private customer(): DiagramErEntity {
        return JSON.parse(JSON.stringify(readDiagramEr(this.store().getRecord('nodes', 'customer')!))) as DiagramErEntity;
    }
    renameField() {
        const data = this.customer();

        data.fields.find((f) => f.id === 'customer:id')!.name = 'customerNumber';
        this.semantic()!.run((e) => e.update('customer', data));
    }
    moveField() {
        const data = this.customer();

        data.fields.reverse();
        this.semantic()!.run((e) => e.update('customer', data));
    }
    collapse() {
        const data = this.customer();

        data.collapsed = !data.collapsed;
        this.semantic()!.run((e) => e.update('customer', data));
    }
    invalid() {
        const data = this.customer();

        data.fields.find((f) => f.id === 'customer:id')!.nullable = true;
        this.semantic()!.run((e) => e.update('customer', data));
    }
    removeField() {
        const data = this.customer();

        data.fields = data.fields.filter((f) => f.id !== 'customer:id');
        this.semantic()!.run((e) => e.update('customer', data));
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
