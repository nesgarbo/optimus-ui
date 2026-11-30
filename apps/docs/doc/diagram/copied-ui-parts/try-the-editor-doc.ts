import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import {
    createDiagramBasicLibrary,
    createDiagramLibraryPalette,
    createDiagramPaletteCollection,
    createDiagramSymbolRegistry,
    DiagramCanvasUI,
    DiagramEditorUI,
    DiagramInspectorUI,
    DiagramModule,
    DiagramPaletteTarget,
    DiagramPaletteUI,
    DiagramSidebarUI,
    DiagramToolbarUI,
    DiagramViewControlsUI,
    registerDiagramPaletteSymbols
} from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'ui-parts-editor',
    pages: [{ id: 'page', name: 'Request review' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
    nodes: [
        { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 70, width: 170, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
        { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 330, y: 70, width: 170, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } }
    ],
    connectors: [
        { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
    ]
};

@Component({
    selector: 'diagram-copied-ui-parts-try-the-editor-doc',
    standalone: true,
    imports: [DiagramModule, DiagramEditorUI, DiagramToolbarUI, DiagramViewControlsUI, DiagramSidebarUI, DiagramPaletteUI, DiagramPaletteTarget, DiagramCanvasUI, DiagramInspectorUI, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Insert a shape from the palette, select it, then change its name or position in the inspector. Undo restores the edit. The toolbar, the palette, the canvas and the inspector all share one Diagram root, so they edit one model and one
                history. Every part here is a component of the library, built from its own button, select and input components.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root #root="pDiagramRoot" [value]="model" pageId="page" [symbols]="registry" [aidOptions]="aids()" [navigationOptions]="{ fitMaxZoom: 1.15 }">
                <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="border-0! rounded-none!">
                    <p-diagram-toolbar-ui title="Request review">
                        <p-diagram-view-controls-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" />
                    </p-diagram-toolbar-ui>
                    <p-diagram-sidebar-ui diagramEditorStart title="Shapes">
                        <p-diagram-palette-ui [collection]="collection" [registry]="registry" [target]="target" />
                    </p-diagram-sidebar-ui>
                    <p-diagram-canvas-ui hint="Insert a shape, select it, then edit its name or position.">
                        <p-diagram-viewport pDiagramPaletteTarget #target="pDiagramPaletteTarget" class="w-full min-h-[360px]! text-sm leading-[1.4]" layerId="layer" label="Editor parts canvas" [autoFit]="true" />
                    </p-diagram-canvas-ui>
                    <p-diagram-sidebar-ui diagramEditorEnd title="Inspector"><p-diagram-inspector-ui /></p-diagram-sidebar-ui>
                </p-diagram-editor-ui>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The palette needs a <i>DiagramPaletteTarget</i> on the viewport and a collection and a symbol registry that you create and dispose with the component. The shell, the sidebars and the canvas part only project content; the toolbar, the
                palette and the inspector read the store and the session of the root they sit under.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsTryTheEditorDoc {
    readonly model = model;
    readonly aids = signal<DiagramAidOptions>({});
    readonly registry = createDiagramSymbolRegistry();
    readonly collection = createDiagramPaletteCollection(createDiagramLibraryPalette([createDiagramBasicLibrary()]));
    private readonly unregister = registerDiagramPaletteSymbols(this.registry, this.collection.snapshot);

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.unregister();
            this.collection.dispose();
            this.registry.dispose();
        });
    }
}
