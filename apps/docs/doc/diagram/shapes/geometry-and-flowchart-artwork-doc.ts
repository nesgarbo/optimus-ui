import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, createDiagramFlowchartLibrary, createDiagramStore, createDiagramSymbolNode, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const decision = createDiagramFlowchartLibrary().symbols.find((symbol) => symbol.id === 'flowchart.decision')!;

function createStore() {
    const theme = createDiagramSymbolNode(decision, { id: 'themed', pageId: 'page', layerId: 'layer', bounds: { x: 220, y: 0, width: 160, height: 120 }, data: { title: 'Theme artwork' } });
    const painted = createDiagramSymbolNode(decision, { id: 'painted', pageId: 'page', layerId: 'layer', bounds: { x: 440, y: 0, width: 160, height: 120 }, config: { fill: '#dbeafe', stroke: '#1e40af' }, data: { title: 'Authored artwork' } });

    theme.labels = [{ id: 'theme-name', text: 'Theme', layout: 'centered-inside', position: { x: 0, y: 0 }, align: 'center', verticalAlign: 'middle' }];
    painted.labels = [{ id: 'painted-name', text: 'Authored', layout: 'centered-inside', position: { x: 0, y: 0 }, align: 'center', verticalAlign: 'middle', font: { color: '#1e3a8a' } }];
    const nodes: DiagramModel['nodes'] = [
        {
            id: 'geometry',
            type: 'diamond',
            pageId: 'page',
            layerId: 'layer',
            bounds: { x: 0, y: 0, width: 160, height: 120 },
            rotation: 0,
            ports: [],
            labels: [{ id: 'geometry-name', text: 'Geometry', layout: 'centered-inside', position: { x: 0, y: 0 }, align: 'center', verticalAlign: 'middle' }]
        },
        theme,
        painted
    ];
    const result = createDiagramStore({ schemaVersion: 1, id: 'shape-artwork', pages: [{ id: 'page', name: 'Symbols' }], layers: [{ id: 'layer', pageId: 'page', name: 'Artwork' }], nodes, connectors: [] });

    if (result.ok === false) throw new Error('Invalid symbol model.');

    return result.value;
}

@Component({
    selector: 'diagram-shapes-geometry-and-flowchart-artwork-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>The first node below uses diamond geometry. The next two use the flowchart Decision symbol, with the same displayed dimensions. The second follows the theme; the third has explicit authored paints.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Geometry and artwork controls">
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">The first diamond is basic geometry. The other two use the registered flowchart decision artwork; authored hex paints stay fixed when the theme changes.</p>
                    <ng-container *pDiagramNodeDef="'diamond'"></ng-container>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Geometry and artwork" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>createDiagramFlowchartLibrary()</i> comes from <i>&#64;openng/optimus-ui/diagram</i>. Find the definition you need, register it in a registry from <i>createDiagramSymbolRegistry()</i>, pass that registry to the root's
                <i>symbols</i> input, and create the node with <i>createDiagramSymbolNode()</i>.
            </p>
            <p>
                A symbol has an intrinsic drawing viewport (<i>width</i> and <i>height</i>) and a <i>boundary</i>. The drawing scales into the node's effective dimensions and is clipped to its intrinsic viewport. Picking and body docking use the
                declared rectangle, ellipse or diamond boundary. A path with notches or curves does not create an exact outline for picking: choose a conservative boundary and use ports for precise attachments.
            </p>
            <p>The libraries contain original illustrative drawings. A flowchart or electrical symbol does not install domain rules. See Symbols for the catalog, registration lifetime and an original reusable drawing.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShapesGeometryAndFlowchartArtworkDoc {
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(createStore());
    readonly feedback = signal('Theme and authored paints are shown side by side.');

    constructor() {
        this.registry.register(decision);
        inject(DestroyRef).onDestroy(() => {
            this.registry.dispose();
            this.store().dispose();
        });
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.feedback.set('Original model, history and view restored.');
    }
}
