import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Accordion, AccordionContent, AccordionHeader, AccordionPanel } from '@openng/optimus-ui/accordion';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandGroupUI,
    DiagramIdentity,
    DiagramModule,
    DiagramRoot,
    DiagramUmlInspectorUI,
    DiagramUmlRoot,
    createDiagramStore,
    createDiagramSymbolRegistry,
    createDiagramUmlModule,
    createDiagramUmlNode,
    readDiagramUml
} from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DiagramModel, DiagramUmlClassifier, DiagramUmlRelationship } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';

function classifier(id: string, kind: DiagramUmlClassifier['kind'], name: string): DiagramUmlClassifier {
    const row = (suffix: string) => ({ id: id + ':' + suffix, leftPortId: id + ':' + suffix + ':left', rightPortId: id + ':' + suffix + ':right' });

    return {
        kind,
        name,
        headerId: id + ':header',
        ...(kind === 'class' ? { stereotype: 'entity' } : {}),
        compartments:
            kind === 'enumeration'
                ? [{ id: id + ':literals', kind: 'literals', rows: ['Draft', 'Paid'].map((name) => ({ ...row(name.toLowerCase()), kind: 'literal', name })) }]
                : [
                      {
                          id: id + ':attributes',
                          kind: 'attributes',
                          rows: [
                              { ...row('number'), kind: 'attribute', name: 'number', type: 'String', visibility: 'public' },
                              { ...row('state'), kind: 'attribute', name: 'state', type: 'OrderState', default: 'Draft', visibility: 'public' }
                          ]
                      },
                      {
                          id: id + ':operations',
                          kind: 'operations',
                          rows: [{ ...row('save'), kind: 'operation', name: 'save', visibility: 'public', parameters: [{ name: 'version', type: 'Integer', direction: 'in', default: '1' }], returnType: 'Boolean' }]
                      }
                  ]
    };
}

function model(): DiagramModel {
    const doc: DiagramModel = { schemaVersion: 1, id: 'UmlRelationshipsDemo-document', pages: [{ id: 'p', name: 'UML relationships' }], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
    const add = (id: string, kind: DiagramUmlClassifier['kind'], name: string, x: number, y: number) => doc.nodes.push(createDiagramUmlNode(classifier(id, kind, name), { id, pageId: 'p', layerId: 'l', bounds: { x, y, width: 250, height: 210 } }));

    add('order', 'class', 'Order', 35, 40);
    add('base', 'class', 'Entity', 380, 40);
    add('repository', 'interface', 'Repository', 380, 315);

    return doc;
}

@Component({
    selector: 'diagram-uml-class-relationships-doc',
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
        DiagramUmlRoot,
        DiagramUmlInspectorUI,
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
                A relationship connects two classifiers and carries its kind, optional role and multiplicity per end, and navigability. The markers follow the kind: diamonds belong to the source whole, generalization and realization end in a hollow
                triangle, and realization and dependency are dashed. Generalization targets Entity, realization targets Repository, and the other choices target Entity.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-uml-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="UML relationships editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="umlrelationships-control-1"
                            ><span id="umlrelationships-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="umlrelationships-control-1-label"
                                inputId="umlrelationships-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="UML relationships element"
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
                                appendTo="body" /></label
                        ><label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="umlrelationships-control-3"
                            ><span id="umlrelationships-control-3-label">Relationship</span
                            ><p-select
                                ariaLabelledBy="umlrelationships-control-3-label"
                                inputId="umlrelationships-control-3"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="New UML relationship"
                                [options]="relationships"
                                [ngModel]="relationship()"
                                (ngModelChange)="relationship.set($event)"
                                appendTo="body"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="select('order')">Focus Order</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="connect()" [disabled]="readOnly() || semantic()?.busy()">Create relationship</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try invalid realization</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><label
                            class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal"
                            for="uml-relationships-demo-readonly"
                            id="umlrelationships-control-2-label"
                            >Read only<p-toggleswitch inputId="uml-relationships-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Choose a relationship and Create relationship. Generalization targets Entity, realization targets Repository, and the other choices target Entity. Inspect the resulting relationship to edit end roles and multiplicities.
                        Diamonds belong to the source whole.
                    </p>
                    <p-diagram-viewport
                        style="height: 440px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="UML relationships canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings().length ?? 0 }} completeness warnings
                    </div>
                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <p-diagram-uml-inspector-ui [entityId]="selected()" />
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
                </p-diagram-uml-root></p-diagram-root
            >
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>connect</i> goes through the shared connection editor, so approval and permissions apply. Try invalid realization asks for a realization from a class to another class, which the profile rejects. Select a relationship to edit the
                roles and multiplicities of its ends.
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
export class UmlClassRelationshipsDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(this.create());
    readonly snapshot = signal(this.store().getSnapshot());
    readonly revision = signal(0);
    readonly root = viewChild(DiagramRoot);
    readonly semantic = viewChild(DiagramUmlRoot);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly entities = computed(() => {
        const doc = this.snapshot();
        const groups = new Map<string, { label: string; id: string }[]>();

        const nameFor = (id: string) => {
            const record = doc.nodes.find((n) => n.id === id);
            const data = record && readDiagramUml(record);

            return data && 'name' in data ? data.name : id;
        };

        for (const record of [...doc.nodes, ...doc.connectors]) {
            const data = readDiagramUml(record);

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
        const made = createDiagramStore(model(), { notationModules: [createDiagramUmlModule()] });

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
        this.relationship.set('association');
        this.serial = 0;
        previous.dispose();
    }
    readonly relationships: DiagramUmlRelationship['relationship'][] = ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency'];
    readonly relationship = signal<DiagramUmlRelationship['relationship']>('association');
    private serial = 0;
    connect() {
        const relationship = this.relationship();

        this.semantic()!.run((e) =>
            e.connect(
                'relationship-' + ++this.serial,
                'p',
                'l',
                { kind: 'node', nodeId: 'order' },
                { kind: 'node', nodeId: relationship === 'realization' ? 'repository' : 'base' },
                { kind: 'relationship', relationship, ...(['association', 'aggregation', 'composition'].includes(relationship) ? { source: { role: 'whole', multiplicity: '1' }, target: { role: 'parts', multiplicity: '0..*' } } : {}) }
            )
        );
    }
    invalid() {
        this.semantic()!.run((e) => e.connect('invalid-realization', 'p', 'l', { kind: 'node', nodeId: 'order' }, { kind: 'node', nodeId: 'base' }, { kind: 'relationship', relationship: 'realization' }));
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
