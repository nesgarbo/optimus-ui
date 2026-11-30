import { ChangeDetectionStrategy, Component, DestroyRef, inject, computed, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandButton,
    DiagramLabelListUI,
    DiagramLabelPropertiesUI,
    DiagramLayersUI,
    DiagramModule,
    DiagramOutputUI,
    DiagramPersistenceController,
    DiagramPersistenceUI,
    DiagramWorkspaceHost,
    createDiagramStore
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'label-inspector',
    pages: [{ id: 'page', name: 'Review' }],
    layers: [
        { id: 'layer', pageId: 'page', name: 'Main' },
        { id: 'upper', pageId: 'page', name: 'Upper' }
    ],
    nodes: [
        {
            id: 'request',
            type: 'rectangle',
            data: { title: '' },
            pageId: 'page',
            layerId: 'layer',
            bounds: { x: 40, y: 80, width: 170, height: 100 },
            rotation: 0,
            ports: [
                { id: 'request-allowed', position: { x: 170, y: 30 }, direction: 'output' },
                { id: 'request-blocked', position: { x: 170, y: 70 }, direction: 'output' }
            ],
            labels: [
                { id: 'title', text: 'Review request', position: { x: 0, y: 0 }, layout: 'centered-inside', align: 'center', verticalAlign: 'middle' },
                { id: 'reference', text: 'REQ-104', position: { x: 16, y: 24 }, align: 'start', verticalAlign: 'middle', font: { size: 11 } }
            ]
        },
        {
            id: 'approve',
            type: 'rectangle',
            data: { title: '' },
            pageId: 'page',
            layerId: 'upper',
            bounds: { x: 350, y: 150, width: 170, height: 100 },
            rotation: 0,
            ports: [{ id: 'approve-input', position: { x: 0, y: 50 }, direction: 'input' }],
            labels: [{ id: 'approve-title', text: 'Approve request', position: { x: 0, y: 0 }, layout: 'centered-inside', align: 'center', verticalAlign: 'middle' }]
        },
        { id: 'clip-parent', type: 'rectangle', data: { title: '' }, pageId: 'page', layerId: 'layer', bounds: { x: 40, y: 300, width: 200, height: 90 }, rotation: 0, ports: [], labels: [], container: { clip: true } },
        {
            id: 'clip-child',
            type: 'rectangle',
            data: { title: '' },
            pageId: 'page',
            layerId: 'layer',
            parentId: 'clip-parent',
            bounds: { x: 140, y: 15, width: 120, height: 60 },
            rotation: 15,
            ports: [],
            labels: [{ id: 'clip-caption', text: 'Clipped annotation', position: { x: 10, y: 20 }, stacking: 'layer' }]
        }
    ],
    connectors: [
        {
            id: 'flow',
            type: 'straight',
            pageId: 'page',
            layerId: 'layer',
            source: { kind: 'node', nodeId: 'request' },
            target: { kind: 'node', nodeId: 'approve' },
            waypoints: [],
            labels: [{ id: 'flow-label', text: 'Ready for review', position: { x: 0, y: 0 }, align: 'center', path: { fraction: 0.5, offset: -18, rotate: 'upright' } }],
            targetDecorator: { kind: 'arrow', size: 10 }
        }
    ]
};

@Component({
    selector: 'diagram-inspector-composition-edit-one-of-several-saved-labels-doc',
    imports: [AppCode, AppDocSectionText, DiagramWorkspaceHost, DiagramLayersUI, DiagramPersistenceUI, DiagramOutputUI, DiagramModule, DiagramCommandButton, DiagramLabelListUI, DiagramLabelPropertiesUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramLabelListUI</i> and <i>DiagramLabelPropertiesUI</i> share the selection model of their <i>DiagramInspectorUI</i> host. Clicking canvas text selects its owner and exact label. The list chooses a saved label by ID; properties
                edit that label rather than always editing the first one. Use these parts instead of <i>DiagramLabelUI</i> when an application needs multiple-label controls. The existing generic inspector keeps its simpler name/first-label form.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" diagramWorkspace [activeLayerId]="layer()" (layerChange)="layer.set($event)" [editingOptions]="editingOptions()" [navigationOptions]="{ fitMaxZoom: 1.15 }">
                <ng-container *pDiagramNodeDef></ng-container>
                <div class="flex flex-wrap items-end gap-3 p-4" role="group" aria-label="Label inspection choices">
                    <button pButton type="button" (click)="root.session().select(['request']); view.frame('request')">Inspect shape labels</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" (click)="root.session().select(['flow']); view.frame('flow')">Inspect connector label</button>
                    <button pButton severity="secondary" [outlined]="true" type="button" [attr.aria-pressed]="readOnly()" (click)="readOnly.set(!readOnly())">Read only: {{ readOnly() ? 'on' : 'off' }}</button>
                    <button pButton severity="secondary" [outlined]="true" type="button" [attr.aria-pressed]="labelRestricted()" (click)="labelRestricted.set(!labelRestricted())">
                        Reference label: {{ labelRestricted() ? 'locked' : 'editable' }}
                    </button>
                    <button pButton severity="secondary" [outlined]="true" type="button" [attr.aria-pressed]="portRestricted()" (click)="portRestricted.set(!portRestricted())">Second port: {{ portRestricted() ? 'blocked' : 'allowed' }}</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" pDiagramCommand="undo">Undo</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" pDiagramCommand="redo">Redo</button>
                    <button pButton type="button" severity="secondary" [outlined]="true" pDiagramCommand="fit">Fit</button>
                </div>
                <p class="px-4 pb-4 m-0">Choose a shape or connector, then edit one saved label. The request has two labels; changing one preserves the other.</p>
                <div class="grid min-w-0 lg:h-[640px] lg:grid-cols-[minmax(0,1fr)_18rem] border-y border-surface">
                    <p-diagram-viewport class="min-w-0 lg:h-full lg:min-h-0! min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Label inspector canvas" #view="pDiagramViewport" [initialFrame]="{ targetId: 'request' }" />
                    <aside class="min-w-0 min-h-0 lg:overflow-y-auto p-4 border-t lg:border-t-0 lg:border-s border-surface" aria-label="Saved label properties">
                        @if (!root.interaction().selectedIds.length) {
                            <p class="m-0 text-sm text-muted-color">Select a shape or connector to inspect its labels.</p>
                        }
                        <div class="diagram-inspector-body p-0!">
                            <p-diagram-label-list-ui #labels="pDiagramLabelListUI" />
                            <p-diagram-label-properties-ui />
                        </div>
                        <p-diagram-layers-ui />
                        <p-diagram-persistence-ui [store]="store" [controller]="persistence" [loader]="loader" [saver]="saver" [readOnly]="readOnly()" />
                        <p-diagram-output-ui filename="label-inspector" />
                        <p class="mt-4 mb-0 text-sm text-muted-color" role="status" aria-live="polite">{{ labels.inspector.status() }}</p>
                    </aside>
                </div>
                <p-diagram-context-menu />
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Both shapes and connectors expose text, alignment, rotation, stacking and font family, size, weight and color. X/Y edit the saved owner-local coordinates; centered-inside layout disables these fields because layout owns placement.
                Connector path fraction and normal/tangent offsets remain separate from X/Y. Clear an optional font field to inherit the theme, or use <strong>Use theme color</strong>. The component interface keeps Geist; a saved label family uses
                resources that your application registers and does not load or embed fonts automatically. Text and number fields save when you leave the field; choices save when selected. Create or remove labels through the public content editor when
                your application needs those actions. No selected record or no saved labels produces an empty state.
            </p>
            <p>
                The root's content editor owns validation, permissions, history and controlled approval. Fields remain canonical while an edit awaits approval or is rejected. Changing selection does not carry an edit into another record. Display the
                shared model's <i>status()</i> alongside a custom composition so users can understand outcomes.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InspectorCompositionEditOneOfSeveralSavedLabelsDoc {
    readonly store = this.createStore();
    readonly persistence = new DiagramPersistenceController(this.store);
    private saved = JSON.stringify(model);
    readonly saver = async (text: string) => {
        this.saved = text;
    };
    readonly loader = async () => this.saved;
    readonly readOnly = signal(false);
    readonly labelRestricted = signal(false);
    readonly portRestricted = signal(true);
    readonly layer = signal('layer');
    readonly editingOptions = computed(() => ({
        readOnly: this.readOnly(),
        constraints: new Map([
            ['reference', { labels: !this.labelRestricted() }],
            ['request-blocked', { connect: !this.portRestricted() }]
        ])
    }));
    private createStore() {
        const result = createDiagramStore(model);

        if (result.ok === false) throw Error('Invalid label inspector example: ' + JSON.stringify(result.diagnostics));

        return result.value;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.persistence.dispose();
            this.store.dispose();
        });
    }
}
