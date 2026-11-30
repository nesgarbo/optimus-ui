import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    DiagramBpmnInspectorUI,
    DiagramBpmnRoot,
    DiagramCommandGroupUI,
    DiagramModule,
    DiagramRoot,
    bpmnEnvelope,
    createDiagramBpmnFlow,
    createDiagramBpmnLibrary,
    createDiagramBpmnModule,
    createDiagramBpmnNode,
    createDiagramStore,
    createDiagramSymbolRegistry
} from '@openng/optimus-ui/diagram';
import type { DiagramBpmnFlow, DiagramBpmnNode, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function model(): DiagramModel {
    const scope = { processId: 'process', scopeId: 'process' };
    const doc: DiagramModel = {
        schemaVersion: 1,
        id: 'VisualGroupDemo-document',
        pages: [{ id: 'process', name: 'Visual Group', extensions: { primeuiNotation: bpmnEnvelope({ kind: 'process' }) } }],
        layers: [{ id: 'main', pageId: 'process', name: 'Process' }],
        nodes: [],
        connectors: []
    };
    const add = (id: string, name: string, data: DiagramBpmnNode, x: number, y: number, width = 140, height = 80, parentId?: string) =>
        doc.nodes.push(createDiagramBpmnNode(data, { id, pageId: 'process', layerId: 'main', bounds: { x, y, width, height }, ...(parentId ? { parentId } : {}) }, name, doc));
    const flow = (id: string, source: string, target: string, data: DiagramBpmnFlow = { ...scope, kind: 'sequence' }) => doc.connectors.push(createDiagramBpmnFlow(doc, id, source, target, data));

    doc.pages[0].extensions = { primeuiNotation: bpmnEnvelope({ kind: 'process', categoryCatalog: { version: 1, categories: [{ id: 'review-category', name: 'Review', values: [{ id: 'priority', value: 'Priority', memberIds: [] }] }] } }) };
    add('frame', '', { ...scope, kind: 'group', categoryValueId: 'priority' }, 20, 25, 500, 230);
    add('review', 'Review order', { ...scope, kind: 'task', task: 'user' }, 55, 90);
    add('ship', 'Ship order', { ...scope, kind: 'task', task: 'service' }, 305, 90);
    flow('review-ship', 'review', 'ship');

    return doc;
}

@Component({
    selector: 'diagram-bpmn-data-and-groups-group-visually-without-reparenting-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramBpmnRoot, DiagramBpmnInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>A Group frames part of the diagram and records which elements belong to a category, without owning them. Select the frame, then <b>Capture enclosed members</b>.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="process" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-bpmn-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Visual Group editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="visualgroup-control-1"
                            ><span id="visualgroup-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="visualgroup-control-1-label"
                                inputId="visualgroup-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Visual Group element"
                                [options]="entities()"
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
                            <button pButton type="button" (click)="capture()" [disabled]="readOnly() || bpmn()?.busy()">Capture enclosed members</button><button pButton type="button" (click)="members()">Select logical members</button
                            ><button pButton type="button" (click)="remove()" [disabled]="readOnly() || bpmn()?.busy()">Delete members with cleanup</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit</button><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button
                        ><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" />
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal" for="visual-group-demo-readonly" id="visualgroup-control-2-label"
                            >Read only<p-toggleswitch inputId="visual-group-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        The frame is visual, with no child ownership. Capture enclosed members explicitly, then move the frame: membership stays saved. Category editing works with no selected element.
                    </p>
                    <p-diagram-viewport
                        style="background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Visual Group canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ bpmn()?.status() }} · revision {{ revision() }} · {{ bpmn()?.review().warnings.length ?? 0 }} completeness warnings
                    </div>

                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <p-diagram-bpmn-inspector-ui />
                    </section> </p-diagram-bpmn-root
            ></p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Review, Ship and their sequence become explicit category members. Move or resize the frame and the membership remains saved, because its tasks are never structural children. <b>Select logical members</b> uses the recorded membership
                even outside the frame. <b>Delete members with cleanup</b> removes the nodes, the incident connectors and the category references together, and Undo restores them.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A Group stays at page root, with the page ID as its process and scope as artifact ownership. It is a transparent dash-dot node with <i>frame: true</i>: its borders and labels select it, and its interior does not intercept picking. It
                cannot own children, be parented or rotated, become a flow node or be a connector endpoint. Routing excludes it as an obstacle, and ordinary layout does not maintain its enclosure.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class BpmnDataAndGroupsGroupVisuallyWithoutReparentingDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly registry = createDiagramSymbolRegistry();

    readonly store = signal(this.create());
    readonly snapshot = signal(this.store().getSnapshot());
    readonly revision = signal(0);
    readonly root = viewChild(DiagramRoot);
    readonly bpmn = viewChild(DiagramBpmnRoot);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly entities = computed(() => [...this.snapshot().nodes, ...this.snapshot().connectors].filter((e) => e.pageId === 'process').map((e) => ({ id: e.id, label: e.labels[0]?.text || e.id })));
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    private create() {
        const result = createDiagramStore(model(), { notationModules: [createDiagramBpmnModule()] });

        if (result.ok === false) throw Error(JSON.stringify(result.diagnostics));

        return result.value;
    }
    select(id: string | null) {
        this.root()
            ?.session()
            .select(id ? [id] : []);
    }
    fit() {
        this.root()?.session().fit();
    }
    restart() {
        const previous = this.store();

        this.store.set(this.create());
        this.readOnly.set(false);
        previous.dispose();
    }
    capture() {
        this.bpmn()!.run((e) => e.categorizeEnclosed('frame'));
    }
    members() {
        this.root()!.session().select(this.bpmn()!.editor().groupMemberIds('frame'));
    }
    remove() {
        this.bpmn()!.run((e) => e.deleteCategorized(['review', 'ship']));
    }
    constructor() {
        for (const symbol of createDiagramBpmnLibrary().symbols) this.registry.register(symbol);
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
            this.registry.dispose();
            this.store().dispose();
        });
    }
}
