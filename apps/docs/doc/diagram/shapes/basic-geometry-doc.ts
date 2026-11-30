import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createDocument(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'basic-shapes',
        pages: [{ id: 'page', name: 'Shapes' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Geometry' }],
        nodes: [
            { id: 'rectangle', type: 'rectangle', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 25, width: 160, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Rectangle' } },
            { id: 'ellipse', type: 'ellipse', pageId: 'page', layerId: 'layer', bounds: { x: 220, y: 25, width: 160, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Ellipse' } },
            { id: 'diamond', type: 'diamond', pageId: 'page', layerId: 'layer', bounds: { x: 440, y: 0, width: 150, height: 150 }, rotation: 0, ports: [], labels: [], data: { title: 'Diamond' } }
        ],
        connectors: []
    };
}

@Component({
    selector: 'diagram-shapes-basic-geometry-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                This example compares the three <i>DiagramShape</i> variants. Choose <strong>Grow shapes 10%</strong> to change their authored dimensions, or <strong>Rotate diamond 15°</strong> to rotate the diamond and its content together.
                <strong>Undo</strong> restores the previous edit.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [value]="model()" pageId="page" (commit)="revision.set($event.revision)">
                <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Shape geometry">
                    <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                        <button pButton class="demo-action" type="button" (click)="grow(root)">Grow shapes 10%</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="rotate(root)">Rotate diamond 15°</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Compare the three picking boundaries. Grow changes authored dimensions; rotation keeps the diamond's outline and content together.</p>

                <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="let node = node"
                    ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                >

                <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Rectangle, ellipse and diamond" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ dimensions(root) }} · {{ feedback() }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                A node's <i>bounds</i> describe its position and dimensions in its parent's local coordinate space. Without <i>parentId</i>, they use page world coordinates. <i>rotation</i> is a local angle in degrees. In the default scene,
                <i>type: 'ellipse'</i> and <i>type: 'diamond'</i> select those boundaries; other node types use a rectangle unless a supplied shape or resolved symbol overrides it.
            </p>
            <p>Include the node in a <i>DiagramModel</i> whose pages and layers contain the referenced IDs; the demo's code tab includes that complete setup and the node content part.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Geometry</th>
                            <th>Boundary</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>rectangle</i></td>
                            <td>The full local width and height</td>
                        </tr>
                        <tr>
                            <td><i>ellipse</i></td>
                            <td>An ellipse inscribed in those dimensions</td>
                        </tr>
                        <tr>
                            <td><i>diamond</i></td>
                            <td>Four points at the middle of each side of those dimensions</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Positive dimensions determine the shape's proportions: equal ellipse dimensions produce a circle; unequal dimensions produce an oval. For resize handles, numeric dimensions, limits and rotated anchors, continue with Resize.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShapesBasicGeometryDoc {
    readonly model = signal(createDocument());
    readonly revision = signal(0);
    readonly feedback = signal('Theme paints follow the active theme.');

    dimensions(root: DiagramRoot): string {
        this.revision();
        const diamond = root
            .store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'diamond')!;

        return `Diamond ${diamond.bounds.width.toFixed(0)} × ${diamond.bounds.height.toFixed(0)}, ${diamond.rotation}°`;
    }

    grow(root: DiagramRoot): void {
        const result = root.session().edit({ kind: 'resize', scaleX: 1.1, scaleY: 1.1, anchor: 'center' }, ['rectangle', 'ellipse', 'diamond']);

        this.feedback.set(result.diagnostics[0]?.message ?? `Grow: ${result.status}.`);
    }

    rotate(root: DiagramRoot): void {
        const result = root.session().edit({ kind: 'rotate', degrees: 15 }, ['diamond']);

        this.feedback.set(result.diagnostics[0]?.message ?? `Rotate: ${result.status}.`);
    }

    reset(): void {
        this.model.set(createDocument());
        this.revision.set(0);
        this.feedback.set('Restored original geometry and view.');
    }
}
