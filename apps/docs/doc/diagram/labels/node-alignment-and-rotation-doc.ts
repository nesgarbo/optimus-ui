import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramLabelRecord, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'node-label-layout',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            {
                id: 'owner',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 250, height: 150 },
                rotation: 0,
                ports: [],
                labels: [{ id: 'positioned-label', text: 'Label at (125, 75)', position: { x: 125, y: 75 }, align: 'center', verticalAlign: 'middle', font: { size: 18, weight: 600 } }],
                data: { title: 'Review request' }
            }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-labels-node-alignment-and-rotation-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Alignment locates text around its anchor. Defaults are horizontal <i>start</i>, vertical <i>baseline</i>, zero rotation and a 16-world-unit font size.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Node label layout controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-label-align">Horizontal</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="node-label-align"
                                    ariaLabel="Horizontal label alignment"
                                    [options]="alignOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="align()"
                                    (ngModelChange)="align.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-label-vertical">Vertical</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="node-label-vertical"
                                    ariaLabel="Vertical label alignment"
                                    [options]="verticalOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="vertical()"
                                    (ngModelChange)="vertical.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="node-label-angle">Rotation</label
                                ><p-inputnumber inputId="node-label-angle" [ngModel]="angle()" (ngModelChange)="angle.set($event)" [useGrouping]="false" [inputStyle]="{ width: '6rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="apply(root)">Apply layout</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        The authored point stays at (125, 75). Alignment places text around that point, and rotation turns the label around its anchor. Apply creates one saved edit; Undo restores it.
                    </p>

                    <ng-container *pDiagramNodeDef="'task'"></ng-container>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Node label layout canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose horizontal and vertical alignment and a rotation, then <strong>Apply layout</strong>. The anchor remains <i>(125, 75)</i>. Compare centered text with text starting or ending at that point. <strong>Undo</strong> restores the
                saved layout. An empty or non-finite rotation is rejected by the example before it submits a command.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Values and effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>align</i></td>
                            <td><i>start</i>, <i>center</i>, <i>end</i>: text begins, centers or ends at the anchor</td>
                        </tr>
                        <tr>
                            <td><i>verticalAlign</i></td>
                            <td><i>baseline</i>, <i>top</i>, <i>middle</i>, <i>bottom</i>: anchor on that text edge or baseline</td>
                        </tr>
                        <tr>
                            <td><i>rotation</i></td>
                            <td>Degrees around the anchor, in addition to the owner's transform</td>
                        </tr>
                        <tr>
                            <td><i>font</i></td>
                            <td>Optional <i>family</i>, <i>size</i>, <i>weight</i> and explicit <i>color</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Text uses browser measurements when available and estimates before measurement. Explicit label colors accept opaque <i>#RGB</i> or <i>#RRGGBB</i>; otherwise the theme supplies the text paint. A font, color or layout edit replaces the
                same label record. The demo keeps its authored size and weight while changing alignment.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LabelsNodeAlignmentAndRotationDoc {
    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly align = signal<'start' | 'center' | 'end'>('center');
    readonly vertical = signal<'baseline' | 'top' | 'middle' | 'bottom'>('middle');
    readonly angle = signal<number | null>(0);
    readonly alignOptions = [
        { label: 'Start', value: 'start' },
        { label: 'Center', value: 'center' },
        { label: 'End', value: 'end' }
    ];
    readonly verticalOptions = [
        { label: 'Baseline', value: 'baseline' },
        { label: 'Top', value: 'top' },
        { label: 'Middle', value: 'middle' },
        { label: 'Bottom', value: 'bottom' }
    ];
    apply(root: DiagramRoot): void {
        const angle = this.angle();

        if (angle === null || !Number.isFinite(angle)) {
            this.feedback.set('Enter a finite rotation.');

            return;
        }

        const label = structuredClone(this.store().getSnapshot().nodes[0].labels[0]) as DiagramLabelRecord;
        const result = root.session().content.execute({ kind: 'label', ownerId: 'owner', label: { ...label, position: { ...label.position }, align: this.align(), verticalAlign: this.vertical(), rotation: angle } });

        this.feedback.set(result.diagnostics[0]?.message ?? `Layout: ${result.status}.`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.align.set('center');
        this.vertical.set('middle');
        this.angle.set(0);
        this.feedback.set('Original model, history and view restored.');
    }
}
