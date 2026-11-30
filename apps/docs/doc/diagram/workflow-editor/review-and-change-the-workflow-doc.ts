import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { EditorExampleFrame } from '@/doc/diagram/shared/editor-example-frame';
import { ChangeDetectionStrategy, Component, DestroyRef, afterRenderEffect, computed, inject, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import {
    DiagramArrangeUI,
    DiagramCanvasUI,
    DiagramCommandGroupUI,
    DiagramConnectionPathUI,
    DiagramConnectorPropertiesUI,
    DiagramEditorUI,
    DiagramLabelUI,
    DiagramModule,
    DiagramPaletteFeedbackUI,
    DiagramPaletteFiltersUI,
    DiagramPaletteItemsUI,
    DiagramPalettePagerUI,
    DiagramPaletteRoot,
    DiagramPaletteTarget,
    DiagramRoot,
    DiagramSelectionInspectorModel,
    DiagramSidebarUI,
    DiagramToolsUI,
    DiagramTransformUI,
    DiagramViewControlsUI,
    DiagramWorkspaceUI,
    DiagramZoomControlsUI,
    createDiagramBasicLibrary,
    createDiagramLibraryPalette,
    createDiagramPaletteCollection,
    createDiagramStore,
    createDiagramSymbolRegistry,
    registerDiagramPaletteSymbols
} from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';

function model(): DiagramModel {
    const step = (id: string, title: string, x: number, y: number, owner: string, type = 'rectangle'): DiagramNodeRecord => ({
        id,
        pageId: 'requests',
        layerId: 'steps',
        type,
        bounds: { x, y, width: 190, height: 96 },
        rotation: 0,
        ports: ['left', 'right', 'top', 'bottom'].map((side, i) => ({
            id: id + ':' + side,
            mode: 'dynamic',
            position: [
                { x: 0, y: 0.5 },
                { x: 1, y: 0.5 },
                { x: 0.5, y: 0 },
                { x: 0.5, y: 1 }
            ][i],
            direction: 'both'
        })),
        labels: [{ id: id + ':title', text: title, position: { x: 0, y: 0 }, layout: 'centered-inside', font: { size: 15, weight: 600 } }],
        data: { owner }
    });
    const links = [
        { id: 'received', source: 'intake', out: 'right', target: 'review', into: 'left' },
        { id: 'reviewed', source: 'review', out: 'right', target: 'decision', into: 'left' },
        { id: 'ready', source: 'decision', out: 'bottom', target: 'approve', into: 'top', label: 'Ready' },
        {
            id: 'missing',
            source: 'decision',
            out: 'right',
            target: 'amend',
            into: 'right',
            label: 'More detail',
            points: [
                { x: 825, y: 140 },
                { x: 825, y: 472 }
            ]
        },
        { id: 'revised', source: 'amend', out: 'top', target: 'review', into: 'bottom', label: 'Resubmit' },
        { id: 'approved', source: 'approve', out: 'left', target: 'complete', into: 'right' }
    ];

    return {
        schemaVersion: 1,
        id: 'service-review-workflow',
        pages: [{ id: 'requests', name: 'Service review' }],
        layers: [{ id: 'steps', pageId: 'requests', name: 'Review steps' }],
        nodes: [
            step('intake', 'Receive request', 0, 92, 'Service desk', 'ellipse'),
            step('review', 'Review scope', 285, 92, 'Review owner'),
            step('decision', 'Scope complete?', 570, 92, 'Decision', 'diamond'),
            step('amend', 'Request details', 285, 424, 'Requester'),
            step('approve', 'Approve change', 570, 286, 'Change owner'),
            step('complete', 'Hand over work', 0, 286, 'Delivery team', 'ellipse')
        ],
        connectors: links.map((l) => ({
            id: l.id,
            pageId: 'requests',
            layerId: 'steps',
            type: 'orthogonal',
            source: { kind: 'node', nodeId: l.source, portId: l.source + ':' + l.out },
            target: { kind: 'node', nodeId: l.target, portId: l.target + ':' + l.into },
            waypoints: l.points ?? [],
            labels: l.label ? [{ id: l.id + ':label', text: l.label, position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -14 }, font: { size: 13, weight: 600 } }] : [],
            targetDecorator: { kind: 'arrow', size: 9 }
        }))
    };
}

@Component({
    selector: 'workflow-inspector-panel',
    providers: [DiagramSelectionInspectorModel],
    imports: [DiagramLabelUI, DiagramTransformUI, DiagramConnectorPropertiesUI, DiagramArrangeUI, FormsModule, Textarea],
    standalone: true,
    template: `@if (inspector.selectedCount()) {
            <p class="px-4 pt-4 m-0 text-xs leading-normal text-muted-color">{{ inspector.selectionSummary() }}</p>
            <div class="diagram-inspector-body">
                <p-diagram-label-ui />
                <p-diagram-transform-ui />
                <p-diagram-connector-properties-ui />
                <p-diagram-arrange-ui />
            </div>
        } @else {
            <div class="p-4 grid gap-2">
                <p class="m-0 text-sm font-medium">Edit a workflow step</p>
                <p class="m-0 text-sm leading-normal text-muted-color">Select a shape or connection to see its properties.</p>
            </div>
        }
        @if (inspector.status()) {
            <p class="px-4 pb-4 m-0 text-xs leading-normal text-muted-color wrap-anywhere" role="status">{{ inspector.status() }}</p>
        }
        <section class="mx-4 mb-4 pt-4 border-t border-surface grid gap-2 min-w-0" aria-label="Local review note">
            <label class="text-sm font-medium" for="workflow-review-note">Review note</label>
            <textarea pTextarea id="workflow-review-note" class="w-full min-w-0 resize-y text-sm! leading-normal! font-normal!" rows="4" aria-describedby="workflow-review-note-help" [ngModel]="note()" (ngModelChange)="note.set($event)"></textarea>
            <p id="workflow-review-note-help" class="m-0 text-xs leading-normal text-muted-color">Local to this example. The note is not saved in the diagram.</p>
        </section>`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class WorkflowInspectorPanel {
    readonly inspector = inject(DiagramSelectionInspectorModel);
    readonly note = signal('Confirm the handover owner before approving the drawing.');
}

@Component({
    selector: 'diagram-workflow-editor-review-and-change-the-workflow-doc',
    imports: [
        AppCode,
        AppDocSectionText,
        DiagramExampleExport,
        DiagramDemoControlRow,
        EditorExampleFrame,
        DiagramModule,
        DiagramPaletteRoot,
        DiagramPaletteTarget,
        DiagramEditorUI,
        DiagramZoomControlsUI,
        DiagramToolsUI,
        DiagramCommandGroupUI,
        DiagramConnectionPathUI,
        DiagramWorkspaceUI,
        DiagramSidebarUI,
        DiagramPaletteFiltersUI,
        DiagramPaletteItemsUI,
        DiagramPalettePagerUI,
        DiagramPaletteFeedbackUI,
        DiagramCanvasUI,
        DiagramViewControlsUI,
        WorkflowInspectorPanel,
        FormsModule,
        ButtonDirective,
        Select,
        ToggleSwitch
    ],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                This example composes the editor parts around a service-review drawing. A request is reviewed, approved or sent back for more detail, then handed over. The drawing is editable; it does not execute the process or track live request
                state.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <editor-example-frame #frame="editorExampleFrame" title="Service review" description="Shape the handoff, decisions and return path." firstNode="review"
                ><p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" [pageId]="page()" [symbols]="registry" [editingOptions]="editingOptions()" [aidOptions]="aids()">
                    <diagram-example-export filename="workflow-editor" />
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Review workflow navigation">
                        <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal max-[600px]:basis-full max-[600px]:[flex:1_1_11rem]" for="workfloweditor-control-1"
                            ><span id="workfloweditor-control-1-label">Review step</span
                            ><p-select
                                ariaLabelledBy="workfloweditor-control-1-label"
                                inputId="workfloweditor-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Review workflow step"
                                [options]="steps()"
                                optionLabel="label"
                                optionValue="id"
                                [filter]="true"
                                [showClear]="true"
                                [ngModel]="selected()"
                                (ngModelChange)="focus($event)"
                                placeholder="Choose a step"
                                [appendTo]="frame.expanded() ? frame.workspace()?.nativeElement : 'body'"
                        /></label>
                        <button pButton class="example-secondary" type="button" (click)="focus('review')">Focus review</button>
                        <button pButton severity="secondary" class="example-secondary" type="button" [outlined]="true" (click)="fit()">Fit workflow</button>
                        <button pButton severity="secondary" class="example-secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        <label class="example-secondary" for="workflow-example-readonly" id="workfloweditor-control-2-label"
                            >Read only<p-toggleswitch inputId="workflow-example-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <div *pDiagramNodeDef="let node = node" class="workflow-node-meta">{{ node.data?.['owner'] ?? '' }}</div>
                    <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="example-editor min-h-0! border-0! rounded-none!">
                        <div diagramEditorToolbar class="example-toolbar">
                            <p-diagram-tools-ui class="example-secondary" /><p-diagram-zoom-controls-ui /><p-diagram-command-group-ui label="Edit history" [commandIds]="['undo', 'redo']" />
                            <button pButton severity="secondary" [text]="true" class="example-secondary" type="button" (click)="paletteCollapsed.set(!paletteCollapsed())" [attr.aria-expanded]="!paletteCollapsed()">Shapes</button>
                            <button pButton severity="secondary" [text]="true" class="example-secondary" type="button" (click)="inspectorCollapsed.set(!inspectorCollapsed())" [attr.aria-expanded]="!inspectorCollapsed()">Inspector</button>
                            <details class="example-secondary">
                                <summary>Connections, canvas aids & workspace</summary>
                                <div class="example-extra-tools">
                                    <p-diagram-connection-path-ui /><p-diagram-command-group-ui label="Selection actions" [commandIds]="['duplicate', 'delete']" /><p-diagram-view-controls-ui
                                        [aidOptions]="aids()"
                                        (aidOptionsChange)="aids.set($event)"
                                    />
                                </div>
                                <p-diagram-workspace-ui [activeLayerId]="layer()" (layerChange)="chosenLayer.set($event)" (pageChange)="chosenPage.set($event)" />
                            </details>
                        </div>
                        <p-diagram-sidebar-ui diagramEditorStart title="Shapes" [collapsible]="true" [(collapsed)]="paletteCollapsed">
                            <div pDiagramPaletteRoot class="block p-4" [collection]="collection" [registry]="registry" [target]="target" label="Workflow shapes">
                                <p class="mt-0 mb-4 text-xs leading-normal text-muted-color">Drag or click a shape to add a step.</p>
                                <p-diagram-palette-filters-ui />
                                <p-diagram-palette-items-ui />
                                <p-diagram-palette-pager-ui />
                                <p-diagram-palette-feedback-ui />
                            </div>
                        </p-diagram-sidebar-ui>
                        <p-diagram-canvas-ui hint=""
                            ><p-diagram-viewport
                                style="height: 480px; background: var(--p-diagram-canvas-background); color: var(--p-diagram-color)"
                                class="min-w-0 text-sm leading-[1.4] "
                                pDiagramPaletteTarget
                                #target="pDiagramPaletteTarget"
                                [layerId]="layer()"
                                label="Service review workflow canvas"
                                [autoFit]="true"
                                [virtualization]="detailAtAllZooms"
                        /></p-diagram-canvas-ui>
                        <p-diagram-sidebar-ui diagramEditorEnd title="Inspector" [collapsible]="true" [(collapsed)]="inspectorCollapsed">
                            <workflow-inspector-panel />
                        </p-diagram-sidebar-ui>
                    </p-diagram-editor-ui>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
                </p-diagram-root></editor-example-frame
            >
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><b>1.</b> Press <b>Focus review</b> to select the review step and open its inspector. <b>Fit workflow</b> shows the whole drawing.</p>
            <p><b>2.</b> Change its label and leave the field to commit it. Change its bounds or drag the step, then use Undo to restore the edit.</p>
            <p>
                <b>3.</b> Open <b>Shapes</b>, insert a shape from the palette and name it in the inspector. In <b>Select</b>, drag a visible output port to a step or a compatible port to create a link; <b>Connect</b> also starts links from a step
                body.
            </p>
            <p><b>4.</b> Open <b>Connections, canvas aids &amp; workspace</b> for the connection path, duplicate and delete, canvas aids, pages and layers.</p>
            <p><b>5.</b> Turn on <b>Read only</b> to inspect the same model with editing disabled.</p>
            <p>
                The searchable step field reads the saved nodes of the current page, including inserted shapes. Shapes and the inspector start collapsed, open when you select something, and keep their search, selection and note when closed. At 700px
                and below, open <b>Controls</b> for the secondary commands. <b>Expand workspace</b> gives more room, and Escape closes it and returns focus to its button.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            diagram-workflow-editor-review-and-change-the-workflow-doc .workflow-node-meta {
                position: absolute;
                bottom: 9px;
                width: 100%;
                text-align: center;
                font-size: 11px;
                color: var(--example-muted);
                pointer-events: none;
            }
            diagram-workflow-editor-review-and-change-the-workflow-doc .p-diagram-node[data-node-type='rectangle'] {
                --p-diagram-node-border-radius: 12px;
            }
            diagram-workflow-editor-review-and-change-the-workflow-doc .p-diagram-node[data-node-type='rectangle'] .p-diagram-node-shape > rect {
                stroke: var(--example-border);
                fill: var(--example-surface);
            }
            diagram-workflow-editor-review-and-change-the-workflow-doc .p-diagram-node[data-node-type='diamond'] {
                --p-diagram-node-background: var(--example-tint);
            }
            diagram-workflow-editor-review-and-change-the-workflow-doc .p-diagram-node[data-node-type='diamond'] .workflow-node-meta {
                display: none;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class WorkflowEditorReviewAndChangeTheWorkflowDoc {
    readonly registry = createDiagramSymbolRegistry();
    readonly collection = createDiagramPaletteCollection(createDiagramLibraryPalette([createDiagramBasicLibrary()]));
    private readonly unregister = registerDiagramPaletteSymbols(this.registry, this.collection.snapshot);
    readonly store = this.create();
    readonly snapshot = signal(this.store.getSnapshot());
    readonly revision = signal(this.store.revision);
    readonly root = viewChild(DiagramRoot);
    readonly aids = signal<DiagramAidOptions>({});
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly paletteCollapsed = signal(true);
    readonly inspectorCollapsed = signal(true);
    readonly chosenPage = signal('requests');
    readonly chosenLayer = signal('steps');
    readonly page = computed(() => this.snapshot().pages.find((p) => p.id === this.chosenPage())?.id ?? this.snapshot().pages[0]?.id ?? '');
    readonly layer = computed(() => {
        const layers = this.snapshot().layers.filter((l) => l.pageId === this.page());

        return layers.find((l) => l.id === this.chosenLayer() && l.visible !== false && !l.locked)?.id ?? layers.find((l) => l.visible !== false && !l.locked)?.id ?? layers[0]?.id ?? '';
    });
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly steps = computed(() =>
        this.snapshot()
            .nodes.filter((n) => n.pageId === this.page())
            .map((n) => ({ id: n.id, label: n.labels[0]?.text || n.id }))
    );
    private create() {
        const made = createDiagramStore(model());

        if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

        return made.value;
    }
    focus(id: string | null): void {
        const root = this.root();

        if (!root) return;

        if (!id) {
            root.session().select([]);

            return;
        }

        const node = this.snapshot().nodes.find((n) => n.id === id && n.pageId === this.page());

        if (!node) return;

        this.inspectorCollapsed.set(false);
        root.session().select([id]);
        root.session().focus(id);
        root.session().fit([id]);
    }
    fit(): void {
        this.root()?.session().fit();
    }
    fitSelected(): void {
        const id = this.selected();

        if (id) this.root()?.session().fit([id]);
    }
    summary(): string {
        const state = this.root()?.interaction();

        return (
            'Drawing revision ' +
            this.revision() +
            ' · ' +
            (state?.selectedIds.length ?? 0) +
            ' selected · ' +
            (state?.editResult?.status ?? 'idle') +
            ' · ' +
            (this.readOnly() ? 'Inspect the drawing; editing is disabled.' : 'Changes share one model and Undo history.')
        );
    }
    constructor() {
        afterRenderEffect(() => {
            if (this.selected()) this.inspectorCollapsed.set(false);
        });
        const remove = this.store.subscribeCommits(() => {
            this.snapshot.set(this.store.getSnapshot());
            this.revision.set(this.store.revision);
        });

        inject(DestroyRef).onDestroy(() => {
            remove();
            this.store.dispose();
            this.unregister();
            this.collection.dispose();
            this.registry.dispose();
        });
    }
}
