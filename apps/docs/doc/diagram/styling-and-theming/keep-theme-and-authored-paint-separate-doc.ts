import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'theme-tokens-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            {
                id: 'request',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 45, y: 90, width: 170, height: 96 },
                rotation: 0,
                ports: [],
                labels: [{ id: 'authored-caption', text: 'Authored label', layout: 'centered-inside', position: { x: 0, y: 0 }, rotation: 0, font: { color: '#92400e' } }],
                data: { title: 'Review request', detail: 'Confirm scope' }
            },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid theme-tokens-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-styling-and-theming-keep-theme-and-authored-paint-separate-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>This focused example retains an explicit saved label color. Change the local roles, then select/focus the decision and switch the showcase light/dark mode.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root
                    [navigationOptions]="{ fitMaxZoom: 1.15 }"
                    #root="pDiagramRoot"
                    [store]="current"
                    pageId="page"
                    (commit)="revision.set($event.revision); feedback.set('')"
                    [style.--p-diagram-node-background]="colors().fill"
                    [style.--p-diagram-node-border-color]="colors().stroke"
                    [style.--p-diagram-connector-color]="colors().stroke"
                    [style.--p-diagram-selection-color]="colors().selection"
                >
                    <div class="controls px-4 pt-4 pb-0 flex flex-wrap items-end gap-4 min-w-0" role="group" aria-label="Theme roles and authored color controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Theme roles and authored color choices">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="themetokens-control-1"
                                ><span id="themetokens-control-1-label">Local roles</span
                                ><p-select
                                    ariaLabelledBy="themetokens-control-1-label"
                                    inputId="themetokens-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Local theme roles"
                                    [options]="themes"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="theme()"
                                    (ngModelChange)="theme.set($event)"
                                    appendTo="body" /></label
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['decision']); root.session().focus('decision')">Select and focus decision</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose local role overrides, then compare the surrounding showcase light/dark theme. The request label has a saved explicit color; it stays the same while theme roles change. Its local label surface keeps that author color
                        readable.
                    </p>
                    <p-diagram-viewport class="theme-canvas w-full min-h-[320px]! text-sm leading-[1.4] max-[600px]:min-h-[280px]!" label="Theme tokens canvas" [autoFit]="true" />
                    <p class="feedback px-4 pt-3 pb-4 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                An omitted label color inherits <i>--p-diagram-node-color</i>. A saved <i>font.color: '#92400e'</i> remains that authored foreground, including in a dark theme. This example supplies a scoped pale label surface to keep it readable;
                that CSS background is not a saved label field. Saved font family/size/weight also take their rendering precedence over inherited text styling.
            </p>
            <p>
                Symbols resolve semantic <i>nodeFill</i> and <i>currentColor</i> against theme roles; explicit supported hexadecimal paint stays authored. CSS changes never update saved symbol paint, label color, node bounds or connection geometry.
                Avoid using <i>!important</i> to erase intentional authored color when the model should retain it. After font changes that alter metrics, invalidate measurements.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            theme-tokens-demo .theme-canvas .p-diagram-label-text {
                background: #fff7ed;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class StylingAndThemingKeepThemeAndAuthoredPaintSeparateDoc {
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
    readonly theme = signal('default');
    readonly themes = [
        { label: 'Preset roles', value: 'default' },
        { label: 'Blue review roles', value: 'blue' },
        { label: 'Green review roles', value: 'green' }
    ];
    readonly colors = computed(() =>
        this.theme() === 'blue'
            ? { fill: 'light-dark(#eff6ff,#172554)', stroke: 'light-dark(#1e40af,#93c5fd)', selection: 'light-dark(#1d4ed8,#bfdbfe)' }
            : this.theme() === 'green'
              ? { fill: 'light-dark(#ecfdf5,#052e16)', stroke: 'light-dark(#065f46,#6ee7b7)', selection: 'light-dark(#047857,#a7f3d0)' }
              : { fill: null, stroke: null, selection: null }
    );
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.theme.set('default');
    }
}
