import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramLabelRecord, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'connector-labels',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'source', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 120, height: 70 }, rotation: 0, ports: [], labels: [], data: { title: 'Source' } },
            { id: 'target', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 440, y: 40, width: 120, height: 70 }, rotation: 0, ports: [], labels: [], data: { title: 'Target' } }
        ],
        connectors: [
            {
                id: 'route',
                type: 'bezier',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source' },
                target: { kind: 'node', nodeId: 'target' },
                waypoints: [],
                controls: { control1: { x: 190, y: 200 }, control2: { x: 350, y: -50 } },
                labels: [{ id: 'route-name', text: 'Review route', position: { x: 0, y: 0 }, align: 'center', verticalAlign: 'middle', path: { fraction: 0.5, offset: 18, tangentOffset: 0, rotate: 'upright' } }]
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-labels-connector-path-placement-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>A connector label can follow a routed path. <i>path.fraction</i> locates the anchor by approximate arc length, so <i>0.5</i> means halfway along the route rather than halfway between its endpoint coordinates.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Connector labels controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="path-label-placement">Placement</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="path-label-placement"
                                    ariaLabel="Path label placement"
                                    [options]="placementOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="placement()"
                                    (ngModelChange)="placement.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="path-label-orientation">Orientation</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="path-label-orientation"
                                    ariaLabel="Path label orientation"
                                    [options]="orientationOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="orientation()"
                                    (ngModelChange)="orientation.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="apply(root)">Apply path label</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="move(root)">Move target down</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Choose a fraction/offset preset and orientation, then Apply. Move the target to see the label follow the route. Undo restores model changes; selector choices stay local.</p>

                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Connector labels canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose a placement and orientation, then <strong>Apply path label</strong>. <strong>Move target down</strong> changes the connector's route and the label follows it. <strong>Undo</strong> restores either saved operation. The choice
                fields remain local until Apply.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Path field</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>fraction</i></td>
                            <td>A fraction from <i>0</i> to <i>1</i> along the connector path</td>
                        </tr>
                        <tr>
                            <td><i>offset</i></td>
                            <td>Signed distance along the path normal, in world units; default zero</td>
                        </tr>
                        <tr>
                            <td><i>tangentOffset</i></td>
                            <td>Signed distance along the path tangent, in world units; default zero</td>
                        </tr>
                        <tr>
                            <td><i>rotate</i></td>
                            <td>Omitted or <i>none</i>: horizontal; <i>tangent</i>: follow direction; <i>upright</i>: follow direction and flip reversed text</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Normal direction is <i>(-tangent.y, tangent.x)</i>. The label's <i>position</i> adds an owner-local displacement in path mode; use <i>(0, 0)</i> when the fraction and offsets should supply the entire placement. Label
                <i>rotation</i> adds to the chosen path orientation. A zero-length path uses its available start point and a horizontal fallback tangent. Node-only <i>centered-inside</i> layout does not supply connector path placement.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LabelsConnectorPathPlacementDoc {
    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly placement = signal('middle');
    readonly orientation = signal<'none' | 'tangent' | 'upright'>('upright');
    readonly placementOptions = [
        { label: 'Middle +18 normal', value: 'middle' },
        { label: 'Quarter −18 normal', value: 'quarter' },
        { label: 'Middle +40 tangent', value: 'tangent' }
    ];
    readonly orientationOptions = [
        { label: 'Horizontal', value: 'none' },
        { label: 'Along tangent', value: 'tangent' },
        { label: 'Upright tangent', value: 'upright' }
    ];
    apply(root: DiagramRoot): void {
        const label = structuredClone(this.store().getSnapshot().connectors[0].labels[0]) as DiagramLabelRecord;
        const placement = this.placement();
        const path = { fraction: placement === 'quarter' ? 0.25 : 0.5, offset: placement === 'tangent' ? 0 : placement === 'quarter' ? -18 : 18, tangentOffset: placement === 'tangent' ? 40 : 0, rotate: this.orientation() };
        const result = root.session().content.execute({ kind: 'label', ownerId: 'route', label: { ...label, position: { ...label.position }, path } });

        this.feedback.set(result.diagnostics[0]?.message ?? `Path label: ${result.status}.`);
    }
    move(root: DiagramRoot): void {
        const result = root.session().edit({ kind: 'move', delta: { x: 0, y: 50 } }, ['target']);

        this.feedback.set(result.diagnostics[0]?.message ?? `Move: ${result.status}.`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.placement.set('middle');
        this.orientation.set('upright');
        this.feedback.set('Original model, history and view restored.');
    }
}
