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
import type { DiagramModel, DiagramUmlClassifier } from '@openng/optimus-ui/types/diagram';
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
    const doc: DiagramModel = { schemaVersion: 1, id: 'SmallClassifierDemo-document', pages: [{ id: 'p', name: 'Small classifier' }], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
    const add = (id: string, kind: DiagramUmlClassifier['kind'], name: string, x: number, y: number) => doc.nodes.push(createDiagramUmlNode(classifier(id, kind, name), { id, pageId: 'p', layerId: 'l', bounds: { x, y, width: 250, height: 210 } }));

    add('order', 'class', 'Order', 40, 40);

    return doc;
}

@Component({
    selector: 'diagram-uml-class-small-classifier-doc',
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
                A classifier is one Diagram node. Its compartments and rows are content stored with that node, not separate graph nodes, and types, defaults and signatures are inert text. Choose Focus Order and edit the classifier in the form below
                the canvas: the saved name and the text drawn in the node change together, and Undo restores both.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-uml-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Small classifier editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="smallclassifier-control-1"
                            ><span id="smallclassifier-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="smallclassifier-control-1-label"
                                inputId="smallclassifier-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Small classifier element"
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
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0"><button pButton type="button" (click)="select('order')">Focus Order</button></div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><label
                            class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal"
                            for="small-classifier-demo-readonly"
                            id="smallclassifier-control-2-label"
                            >Read only<p-toggleswitch inputId="small-classifier-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Select Order and use Edit selected element. Its attributes and operations are ordered semantic rows. The complete source installs the optional UML module at store creation.
                    </p>
                    <p-diagram-viewport
                        style="height: 440px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Small classifier canvas"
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
                The example creates its store with <i>createDiagramUmlModule()</i>, nests <i>p-diagram-uml-root</i> under <i>p-diagram-root</i> and binds the first selected record to the <i>entityId</i> of <i>p-diagram-uml-inspector-ui</i>. Read only
                keeps selection and inspection while every write is disabled. Fit selected brings a dense classifier into view, and Restart example creates a new store with an empty history. UML compartments use the native node content and row ports,
                so no symbol library is needed.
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
export class UmlClassSmallClassifierDoc {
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
