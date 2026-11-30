import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCanvasUI,
    DiagramEditorUI,
    DiagramInspectorUI,
    DiagramModule,
    DiagramPaletteTarget,
    DiagramPaletteUI,
    type DiagramRoot,
    DiagramSidebarUI,
    DiagramToolbarUI,
    DiagramViewControlsUI,
    DiagramWorkspaceUI,
    createDiagramBasicLibrary,
    createDiagramLibraryPalette,
    createDiagramPaletteCollection,
    createDiagramStore,
    createDiagramSymbolRegistry,
    registerDiagramPaletteSymbols
} from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'editor-default-parts-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request', detail: 'Confirm scope' } },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid editor-default-parts-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-editor-composition-start-with-supplied-regions-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, ButtonDirective, DiagramEditorUI, DiagramSidebarUI, DiagramToolbarUI, DiagramPaletteUI, DiagramCanvasUI, DiagramInspectorUI, DiagramWorkspaceUI, DiagramViewControlsUI, DiagramPaletteTarget],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Insert a shape from the palette, select it and change its name or bounds in the inspector. Toolbar, palette and inspector all use the same root and history. Pages and Layers update host page and insertion-layer signals.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" [pageId]="page()" (commit)="revision.set($event.revision); feedback.set('')" [symbols]="registry" [aidOptions]="aids()">
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="demo-editor min-h-0! border-0! rounded-none!">
                        <p-diagram-toolbar-ui title="Request review">
                            <p-diagram-view-controls-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" />
                            <button pButton severity="secondary" type="button" [text]="true" (click)="reset()">Reset</button>
                        </p-diagram-toolbar-ui>
                        <p-diagram-workspace-ui [activeLayerId]="layer()" (layerChange)="layer.set($event)" (pageChange)="changePage($event)" />
                        <p-diagram-sidebar-ui diagramEditorStart title="Shapes" [collapsible]="narrow()" [collapsed]="shapesCollapsed()" (collapsedChange)="setPanel('shapes', $event)">
                            <p-diagram-palette-ui [collection]="collection" [registry]="registry" [target]="target" />
                        </p-diagram-sidebar-ui>
                        <p-diagram-canvas-ui hint="Insert a shape, select it, then edit its label or bounds."
                            ><p-diagram-viewport
                                class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                                pDiagramPaletteTarget
                                #target="pDiagramPaletteTarget"
                                [layerId]="layer()"
                                label="Supplied editor canvas"
                                [autoFit]="true"
                                [style.height.px]="360"
                        /></p-diagram-canvas-ui>
                        <p-diagram-sidebar-ui diagramEditorEnd title="Inspector" [collapsible]="narrow()" [collapsed]="inspectorCollapsed()" (collapsedChange)="setPanel('inspector', $event)"><p-diagram-inspector-ui /></p-diagram-sidebar-ui>
                    </p-diagram-editor-ui>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Import <i>DiagramModule</i> and the editor parts from <i>&#64;openng/optimus-ui/diagram</i>. The palette needs <i>DiagramPaletteTarget</i> on the viewport, and its collection and library factories come from the same entry. Register
                the collection's symbols in the root's symbol registry. Dispose the owned collection and registry on teardown.
            </p>
            <p>
                <i>DiagramEditorUI</i> is projection-only. It supplies no Diagram, workspace, palette or notation provider. Put it under a root. <i>DiagramWorkspaceUI</i> supplies its own workspace context to its Pages/Layers children; independently
                placed panels use DiagramWorkspaceHost instead.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Region</th>
                            <th>Attribute for custom content</th>
                            <th>Automatically matched part</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Toolbar</td>
                            <td><i>diagramEditorToolbar</i></td>
                            <td><i>p-diagram-toolbar-ui</i></td>
                        </tr>
                        <tr>
                            <td>Utilities</td>
                            <td><i>diagramEditorUtilities</i></td>
                            <td><i>p-diagram-persistence-ui</i>, optional <i>p-diagram-output-ui</i></td>
                        </tr>
                        <tr>
                            <td>Status</td>
                            <td><i>diagramEditorStatus</i></td>
                            <td><i>p-diagram-workspace-ui</i></td>
                        </tr>
                        <tr>
                            <td>Start</td>
                            <td><i>diagramEditorStart</i></td>
                            <td><i>p-diagram-palette-ui</i></td>
                        </tr>
                        <tr>
                            <td>Canvas</td>
                            <td><i>diagramEditorCanvas</i></td>
                            <td><i>p-diagram-canvas-ui</i></td>
                        </tr>
                        <tr>
                            <td>End</td>
                            <td><i>diagramEditorEnd</i></td>
                            <td><i>p-diagram-inspector-ui</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                There is no catch-all region. A sidebar, status part, command group or arbitrary section needs its matching attribute. Use one intended owner for each region; matching several parts does not create a tab or conditional replacement
                policy.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditorCompositionStartWithSuppliedRegionsDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();

        return state.selectedIds.length + ' selected · ' + (this.feedback() || 'Changes use the shared model and history.');
    }
    changePage(id: string): void {
        const model = this.snapshot();

        if (!model.pages.some((page) => page.id === id)) {
            this.feedback.set('Choose a saved page.');

            return;
        }

        this.page.set(id);
        const layers = model.layers.filter((layer) => layer.pageId === id);

        this.layer.set((layers.find((layer) => layer.visible !== false && !layer.locked) ?? layers[0])?.id ?? '');
    }
    readonly aids = signal<DiagramAidOptions>({});
    readonly layer = signal('layer');
    readonly page = signal('page');
    readonly registry = createDiagramSymbolRegistry();
    readonly collection = createDiagramPaletteCollection(createDiagramLibraryPalette([createDiagramBasicLibrary()]));
    private readonly unregister = registerDiagramPaletteSymbols(this.registry, this.collection.snapshot);
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly root = viewChild<DiagramRoot>('root');
    readonly narrow = signal(false);
    readonly shapesCollapsed = signal(false);
    readonly inspectorCollapsed = signal(false);
    setPanel(panel: 'shapes' | 'inspector', collapsed: boolean): void {
        (panel === 'shapes' ? this.shapesCollapsed : this.inspectorCollapsed).set(collapsed);
        if (!collapsed && this.narrow()) (panel === 'shapes' ? this.inspectorCollapsed : this.shapesCollapsed).set(true);
    }
    constructor() {
        const destroy = inject(DestroyRef);

        afterNextRender(() => {
            let initialized = false;
            let frame = 0;
            const observer = new ResizeObserver(([entry]) => {
                const narrow = entry.contentRect.width <= 600;

                if (initialized && narrow === this.narrow()) return;

                initialized = true;
                this.narrow.set(narrow);
                this.shapesCollapsed.set(narrow);
                this.inspectorCollapsed.set(narrow);
                cancelAnimationFrame(frame);
                frame = requestAnimationFrame(() => this.root()?.session().fit());
            });

            observer.observe(this.element.nativeElement);
            destroy.onDestroy(() => {
                observer.disconnect();
                cancelAnimationFrame(frame);
            });
        });
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
            this.unregister();
            this.collection.dispose();
            this.registry.dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.aids.set({});
        this.layer.set('layer');
        this.page.set('page');
        this.shapesCollapsed.set(this.narrow());
        this.inspectorCollapsed.set(this.narrow());
    }
}
