import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramAidsUI,
    DiagramCommandButton,
    DiagramCommandGroupUI,
    DiagramEditorUI,
    DiagramModule,
    DiagramNodeContentUI,
    type DiagramRoot,
    DiagramSidebarUI,
    DiagramToolsUI,
    DiagramZoomControlsUI,
    createDiagramStore
} from '@openng/optimus-ui/diagram';
import type { DiagramAidOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'design-systems-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'workflow', pageId: 'page', name: 'Workflow' }],
        nodes: [
            {
                id: 'request',
                type: 'task',
                pageId: 'page',
                layerId: 'workflow',
                bounds: { x: 40, y: 165, width: 190, height: 120 },
                rotation: 0,
                ports: [{ id: 'out', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output' }],
                labels: [],
                data: { title: 'Review request', detail: 'Confirm scope and owner', owner: 'Product team', status: 'In review' }
            },
            { id: 'decision', type: 'diamond', pageId: 'page', layerId: 'workflow', bounds: { x: 315, y: 160, width: 140, height: 130 }, rotation: 0, ports: [], labels: [], data: { title: 'Ready?' } },
            {
                id: 'approve',
                type: 'task',
                pageId: 'page',
                layerId: 'workflow',
                bounds: { x: 545, y: 45, width: 190, height: 120 },
                rotation: 0,
                ports: [],
                labels: [],
                data: { title: 'Approve release', detail: 'Share the decision', owner: 'Release lead', status: 'Next step' }
            },
            {
                id: 'revise',
                type: 'task',
                pageId: 'page',
                layerId: 'workflow',
                bounds: { x: 545, y: 305, width: 190, height: 120 },
                rotation: 0,
                ports: [],
                labels: [],
                data: { title: 'Revise scope', detail: 'Resolve open questions', owner: 'Product team', status: 'Follow-up' }
            }
        ],
        connectors: [
            {
                id: 'review',
                type: 'orthogonal',
                pageId: 'page',
                layerId: 'workflow',
                source: { kind: 'node', nodeId: 'request', portId: 'out' },
                target: { kind: 'node', nodeId: 'decision' },
                waypoints: [],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 10 }
            },
            {
                id: 'approved',
                type: 'orthogonal',
                pageId: 'page',
                layerId: 'workflow',
                source: { kind: 'node', nodeId: 'decision' },
                target: { kind: 'node', nodeId: 'approve' },
                waypoints: [],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 10 }
            },
            {
                id: 'follow-up',
                type: 'orthogonal',
                pageId: 'page',
                layerId: 'workflow',
                source: { kind: 'node', nodeId: 'decision' },
                target: { kind: 'node', nodeId: 'revise' },
                waypoints: [],
                labels: [],
                strokeDash: [7, 4],
                lineCap: 'butt',
                targetDecorator: { kind: 'arrow', size: 10 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid design-systems-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-styling-and-theming-coordinate-a-design-system-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, DiagramEditorUI, DiagramSidebarUI, DiagramToolsUI, DiagramCommandGroupUI, DiagramZoomControlsUI, DiagramAidsUI, DiagramNodeContentUI, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                A visual system combines surfaces, foregrounds, focus, node content and controls. The following designs use the same saved workflow, routes, ports and interaction commands. Switching designs preserves selection, moved geometry and
                history. <strong>Reset diagram</strong> restores the fixture while retaining the chosen design.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="diagram-design-demo" [attr.data-design]="design()">
                <header class="design-heading flex flex-wrap items-center justify-between gap-4 p-5 max-[600px]:p-4">
                    <div>
                        <h3 class="m-0 mb-1.5 text-lg font-semibold leading-[1.35]">{{ activeDesign().title }}</h3>
                        <p>{{ activeDesign().description }}</p>
                    </div>
                    <div class="design-options flex flex-wrap items-center gap-2 max-[600px]:w-full [&>button]:max-[600px]:flex-1" role="group" aria-label="Diagram design">
                        @for (option of designs; track option.id) {
                            <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-pressed]="design() === option.id" (click)="design.set(option.id)">{{ option.label }}</button>
                        }
                    </div>
                </header>
                @for (current of [store()]; track current) {
                    <p-diagram-root #root="pDiagramRoot" [store]="current" pageId="page" [aidOptions]="aids()" [navigationOptions]="{ fitMaxZoom: 1 }" (commit)="revision.set($event.revision)">
                        <p-diagram-node-content-ui *pDiagramNodeDef="'task'; let node = node" [align]="design() === 'blueprint' ? 'center' : 'start'">
                            <strong diagramNodeHeader class="design-node-title">{{ node.data?.['title'] }}</strong>
                            <span diagramNodeBody class="design-node-detail">{{ node.data?.['detail'] }}</span>
                            <span diagramNodeFooter class="design-node-meta"
                                ><span>{{ node.data?.['owner'] }}</span
                                ><span class="design-node-status">{{ node.data?.['status'] }}</span></span
                            >
                        </p-diagram-node-content-ui>
                        <strong *pDiagramNodeDef="'diamond'; let node = node" class="design-decision">{{ node.data?.['title'] }}</strong>
                        <p class="px-4 pb-3 m-0 text-sm">Use Expand Workflow steps at the canvas edge to choose a step. On a narrow canvas, choosing a step closes the panel.</p>
                        <p-diagram-editor-ui>
                            <div diagramEditorToolbar class="design-toolbar flex flex-wrap items-center gap-2 px-4 py-3">
                                <p-diagram-tools-ui /><p-diagram-command-group-ui label="Workflow history" [commandIds]="['undo', 'redo']" />
                                <button pButton type="button" severity="secondary" [outlined]="true" pDiagramCommand="fit">Fit workflow</button>
                                <button pButton type="button" severity="secondary" [text]="true" (click)="reset()">Reset diagram</button>
                            </div>
                            <div diagramEditorCanvas class="design-canvas-region flex flex-col min-w-0 min-h-0">
                                <p-diagram-viewport class="design-canvas flex-1 min-h-0" label="Design systems workflow canvas" [autoFit]="true" />
                                <div class="design-view-controls flex flex-wrap items-center justify-between gap-2 px-3 py-2"><p-diagram-zoom-controls-ui /><p-diagram-aids-ui [aidOptions]="aids()" (aidOptionsChange)="aids.set($event)" /></div>
                            </div>
                            <p-diagram-sidebar-ui diagramEditorEnd title="Workflow steps" [collapsible]="true" [(collapsed)]="workflowCollapsed">
                                <div class="design-sidebar-body grid gap-2">
                                    <p>Select a step here or on the canvas. Drag to move; use a handle to resize or rotate.</p>
                                    @for (step of steps; track step.id) {
                                        <button pButton type="button" severity="secondary" [text]="true" [attr.aria-pressed]="root.interaction().selectedIds.includes(step.id)" (click)="select(root, step.id)">{{ step.label }}</button>
                                    }
                                    <dl class="design-changes">
                                        <dt>Local tokens</dt>
                                        <dd>{{ activeDesign().tokens }}</dd>
                                        <dt>Content treatment</dt>
                                        <dd>{{ activeDesign().markup }}</dd>
                                    </dl>
                                </div>
                            </p-diagram-sidebar-ui>
                        </p-diagram-editor-ui>
                        <p class="design-feedback" role="status" aria-live="polite">{{ summary(root) }}</p>
                    </p-diagram-root>
                }
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Design</th>
                            <th>Token decisions</th>
                            <th>Markup decisions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Review</td>
                            <td>Warm neutral canvas, blue interaction color, amber follow-up path.</td>
                            <td>Start-aligned title, description and ownership footer.</td>
                        </tr>
                        <tr>
                            <td>Blueprint</td>
                            <td>Blue canvas and outlines, cyan focus, smaller panel/content insets and control radius.</td>
                            <td>Centered title and technical metadata; the description is hidden.</td>
                        </tr>
                        <tr>
                            <td>Dispatch</td>
                            <td>Green working surfaces, clear focus, coral follow-up path and tighter control groups.</td>
                            <td>Start-aligned content with separate status surfaces.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Try <strong>Workflow steps</strong>, drag a node, use <strong>Undo</strong>, toggle <strong>Grid/Rulers</strong>, collapse the sidebar and switch the surrounding showcase color mode. Selection and connector handles retain the same
                behavior in every design. The dashed follow-up path is saved connector data; only its ordinary color is local CSS. The diamond is saved shape geometry; the custom task content is HTML.
            </p>
            <p>Define application tokens and map coordinated roles on the <strong>same scope</strong>:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                CSS aliases resolve where they are declared. The global theme's selection role references primary, but changing only a descendant's primary does not recompute that inherited selection value. Likewise, changing node-fill alone does not
                recompute inherited adornment-surface. Map dependent roles locally when changing a complete design. This also keeps nested or separate instances predictable: redeclare the roles that differ on the inner instance, and its siblings
                retain the outer theme. Avoid unscoped <i>button</i> or <i>p-diagram-viewport</i> rules in global styles or a demo using <i>ViewEncapsulation.None</i>.
            </p>
        </app-docsectiontext>
    `,
    styles: `
        .diagram-design-demo {
            --design-surface: light-dark(#fffdf8, #201e1a);
            --design-panel: light-dark(#f5f2ea, #28251f);
            --design-canvas: light-dark(#f9f7f0, #181714);
            --design-border: light-dark(#d7d1c4, #524c40);
            --design-text: light-dark(#292a30, #f4f0e7);
            --design-muted: light-dark(#615e55, #c2bbaa);
            --design-accent: light-dark(#3759a1, #afc5ff);
            --design-node: light-dark(#fffdf8, #302c24);
            --design-stroke: light-dark(#79715f, #d2c7b4);
            --design-follow-up: light-dark(#9a4d10, #ffd09f);
            --design-follow-up-fill: light-dark(#fff0da, #3a291b);
            --p-diagram-background: var(--design-surface);
            --p-content-background: var(--design-surface);
            --p-diagram-panel-background: var(--design-panel);
            --p-diagram-toolbar-background: var(--design-panel);
            --p-diagram-canvas-background: var(--design-canvas);
            --p-diagram-border-color: var(--design-border);
            --p-diagram-panel-border-color: var(--design-border);
            --p-diagram-color: var(--design-text);
            --p-text-color: var(--design-text);
            --p-text-muted-color: var(--design-muted);
            --p-primary-color: var(--design-accent);
            --p-diagram-selection-focus-color: var(--design-accent);
            --p-content-hover-background: color-mix(in srgb, var(--design-accent) 9%, var(--design-surface));
            --p-highlight-background: color-mix(in srgb, var(--design-accent) 16%, var(--design-surface));

            --p-button-primary-background: var(--design-accent);
            --p-button-primary-border-color: var(--design-accent);
            --p-button-primary-color: var(--design-surface);
            --p-button-primary-hover-background: color-mix(in srgb, var(--design-accent) 92%, var(--design-text));
            --p-button-primary-hover-border-color: var(--design-accent);
            --p-button-primary-hover-color: var(--design-surface);
            --p-button-primary-active-background: var(--design-accent);
            --p-button-primary-active-border-color: var(--design-accent);
            --p-button-primary-active-color: var(--design-surface);
            --p-button-primary-focus-ring-color: var(--design-accent);
            --p-button-secondary-focus-ring-color: var(--design-accent);
            --p-button-text-primary-color: var(--design-accent);
            --p-button-text-primary-hover-background: var(--p-content-hover-background);
            --p-button-text-primary-active-background: var(--p-highlight-background);
            --p-button-text-secondary-color: var(--design-muted);
            --p-button-text-secondary-hover-background: var(--p-content-hover-background);
            --p-button-text-secondary-active-background: var(--p-highlight-background);
            --p-button-outlined-secondary-color: var(--design-muted);
            --p-button-outlined-secondary-border-color: var(--design-border);
            --p-button-outlined-secondary-hover-background: var(--p-content-hover-background);
            --p-button-outlined-secondary-active-background: var(--p-highlight-background);
            --p-diagram-node-background: var(--design-node);
            --p-diagram-node-border-color: var(--design-stroke);
            --p-diagram-connector-color: var(--design-stroke);
            --p-diagram-node-color: var(--design-text);
            --p-diagram-connector-adornment-background: var(--design-node);
            --p-diagram-overlay-background: var(--design-surface);
            --p-diagram-selection-color: var(--design-accent);
            --p-diagram-guide-color: var(--design-accent);
            --p-diagram-canvas-grid-color: var(--design-stroke);
            --p-diagram-selection-background: color-mix(in srgb, var(--design-accent) 12%, transparent);
            --p-diagram-node-content-padding: 0.875rem;

            --diagram-editor-height: 32rem;
            --diagram-editor-canvas-height: 27rem;
            --diagram-inspector-width: 14rem;
            color: var(--design-text);
            background: var(--design-surface);
            min-width: 0;
        }
        .diagram-design-demo[data-design='blueprint'] {
            --design-surface: light-dark(#f8fcff, #112a3b);
            --design-panel: light-dark(#eaf3f8, #153245);
            --design-canvas: light-dark(#f0f7fc, #0b2030);
            --design-border: light-dark(#b6ccd9, #436174);
            --design-text: light-dark(#12354b, #e5f4fd);
            --design-muted: light-dark(#456579, #afcbdc);
            --design-accent: light-dark(#00648a, #79deff);
            --design-node: light-dark(#ffffff, #163b51);
            --design-stroke: light-dark(#316580, #94c9e5);
            --design-follow-up: light-dark(#865218, #ffcf94);
            --design-follow-up-fill: light-dark(#fff5e5, #382e21);
            --p-diagram-border-radius: 0.25rem;
            --p-content-border-radius: 0.25rem;
            --p-diagram-node-content-padding: 0.625rem;
            --p-diagram-panel-padding: 0.875rem;
        }
        .diagram-design-demo[data-design='dispatch'] {
            --design-surface: light-dark(#f7fcfa, #12251f);
            --design-panel: light-dark(#e7f1ed, #1a332a);
            --design-canvas: light-dark(#edf5f1, #0d1e18);
            --design-border: light-dark(#b5cdc0, #446456);
            --design-text: light-dark(#17392b, #e1f6e9);
            --design-muted: light-dark(#436353, #adcebb);
            --design-accent: light-dark(#006840, #81e8b4);
            --design-node: light-dark(#dcf4e5, #204835);
            --design-stroke: light-dark(#2b7550, #91d2ac);
            --design-follow-up: light-dark(#933b30, #ffbbae);
            --design-follow-up-fill: light-dark(#fce9e4, #452822);

            --p-diagram-panel-gap: 0.5rem;
        }
        .diagram-design-demo .design-heading p {
            margin: 0;
            max-width: 48ch;
            color: var(--design-muted);
            font-size: 0.875rem;
        }
        .diagram-design-demo .design-toolbar {
            background: var(--design-surface);
        }
        .diagram-design-demo .design-options .p-button {
            min-height: 2.25rem;
        }
        .diagram-design-demo :is(.design-options, .design-toolbar, .design-sidebar-body) .p-button[aria-pressed='true'] {
            background: var(--p-highlight-background);
            color: var(--design-accent);
            border-color: var(--design-accent);
        }
        .diagram-design-demo .design-view-controls {
            background: var(--design-surface);
            border-block-start: 1px solid var(--design-border);
        }
        .diagram-design-demo .design-node-title {
            font-size: 15px;
            font-weight: 650;
            line-height: 1.3;
        }
        .diagram-design-demo .design-node-detail {
            color: var(--design-muted);
            font-size: 12px;
            line-height: 1.35;
        }
        .diagram-design-demo .design-node-meta {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 0.25rem;
            color: var(--design-muted);
            font-size: 10px;
            line-height: 1.3;
        }
        .diagram-design-demo .design-node-status {
            color: var(--design-accent);
            font-weight: 600;
        }
        .diagram-design-demo .design-decision {
            display: block;
            text-align: center;
            color: var(--design-text);
            font-size: 15px;
        }
        .diagram-design-demo [data-node-id='revise'] {
            --p-diagram-node-background: var(--design-follow-up-fill);
            --p-diagram-node-border-color: var(--design-follow-up);
        }
        .diagram-design-demo [data-node-id='revise'] .design-node-status {
            color: var(--design-follow-up);
        }
        .diagram-design-demo [data-connector-id='follow-up'] {
            --p-diagram-connector-color: var(--design-follow-up);
        }
        .diagram-design-demo[data-design='blueprint'] .design-node-meta {
            font-family: ui-monospace, monospace;
            font-variant-numeric: tabular-nums;
        }
        .diagram-design-demo[data-design='blueprint'] .design-node-detail {
            display: none;
        }
        .diagram-design-demo[data-design='dispatch'] .design-node-status {
            background: var(--design-surface);
            padding: 0.125rem 0.25rem;
            border-radius: 0.25rem;
        }
        .diagram-design-demo .design-sidebar-body {
            padding: var(--p-diagram-panel-padding);
        }
        .diagram-design-demo .design-sidebar-body > p {
            margin: 0 0 0.5rem;
            color: var(--design-muted);
            font-size: 0.8125rem;
            line-height: 1.5;
        }
        .diagram-design-demo .design-sidebar-body > button {
            justify-content: start;
            min-height: 2.25rem;
            white-space: normal;
            text-align: start;
        }
        .diagram-design-demo .design-changes {
            margin: 0.75rem 0 0;
            padding-block-start: 1rem;
            border-block-start: 1px solid var(--design-border);
            font-size: 0.8125rem;
            line-height: 1.5;
        }
        .diagram-design-demo .design-changes dt {
            font-weight: 600;
            margin-block: 0.75rem 0.25rem;
        }
        .diagram-design-demo .design-changes dt:first-child {
            margin-block-start: 0;
        }
        .diagram-design-demo .design-changes dd {
            margin: 0;
            color: var(--design-muted);
            overflow-wrap: anywhere;
        }
        .diagram-design-demo .design-feedback {
            margin: 0;
            padding: 0.75rem 1rem;
            color: var(--design-muted);
            font-size: 0.8125rem;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class StylingAndThemingCoordinateADesignSystemDoc {
    code1 = {
        scss: `.product-diagram {
    --product-surface: light-dark(#fffdf8, #201e1a);
    --product-text: light-dark(#292a30, #f4f0e7);
    --product-accent: light-dark(#3759a1, #afc5ff);

    --p-diagram-background: var(--product-surface);
    --p-content-background: var(--product-surface);
    --p-primary-color: var(--product-accent);
    --p-diagram-selection-focus-color: var(--product-accent);
    --p-content-hover-background: color-mix(in srgb, var(--product-accent) 9%, var(--product-surface));
    --p-highlight-background: color-mix(in srgb, var(--product-accent) 16%, var(--product-surface));
    --p-diagram-color: var(--product-text);
    --p-text-color: var(--product-text);
    --p-diagram-node-color: var(--product-text);
    --p-diagram-selection-color: var(--product-accent);
    --p-diagram-guide-color: var(--product-accent);
    --p-diagram-selection-background: color-mix(in srgb, var(--product-accent) 12%, transparent);
    --p-diagram-overlay-background: var(--product-surface);
}`
    };

    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    readonly workflowCollapsed = signal(true);
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly aids = signal<DiagramAidOptions>({ grid: true, snap: true, rulers: false, gridSize: 20 });
    readonly design = signal('review');
    readonly designs = [
        {
            id: 'review',
            label: 'Review',
            title: 'A calm space for decisions',
            description: 'Warm surfaces, clear ownership and a separate follow-up path.',
            tokens: 'Warm canvas, blue focus, amber follow-up.',
            markup: 'Title, description and ownership footer.'
        },
        {
            id: 'blueprint',
            label: 'Blueprint',
            title: 'Trace the flow precisely',
            description: 'Crisp blue outlines and compact content for a technical workbench.',
            tokens: 'Blue canvas, cyan focus, smaller insets and control radius.',
            markup: 'Centered title, metadata only; description hidden.'
        },
        {
            id: 'dispatch',
            label: 'Dispatch',
            title: 'Make the next action visible',
            description: 'Green working surfaces and contrasting follow-up feedback.',
            tokens: 'Green node fill, high-contrast focus, coral follow-up.',
            markup: 'Start-aligned content, compact groups and status surfaces.'
        }
    ];
    readonly steps = [
        { id: 'request', label: 'Review request' },
        { id: 'decision', label: 'Ready?' },
        { id: 'approve', label: 'Approve release' },
        { id: 'revise', label: 'Revise scope' }
    ];
    readonly activeDesign = computed(() => this.designs.find((option) => option.id === this.design()) ?? this.designs[0]);
    select(root: DiagramRoot, id: string): void {
        root.session().select([id]);
        root.session().focus(id);
        root.session().reveal(id);
        if (this.narrow()) this.workflowCollapsed.set(true);
    }
    summary(root: DiagramRoot): string {
        this.revision();

        return root.interaction().selectedIds.length + ' selected · ' + this.store().historySize + ' history entries · Switching designs preserves the model.';
    }
    private narrow(): boolean {
        return this.element.nativeElement.clientWidth <= 600;
    }
    constructor() {
        afterNextRender(() => this.workflowCollapsed.set(this.narrow()));
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.workflowCollapsed.set(this.narrow());
    }
}
