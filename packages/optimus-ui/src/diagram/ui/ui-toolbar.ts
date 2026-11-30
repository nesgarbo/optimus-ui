import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, untracked, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { DiagramAidOptions, DiagramConnectionPathType, DiagramSessionTool } from '@openng/optimus-ui/types/diagram';
import { commandIcon, DiagramContextPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramToolbarModel, injectDiagramToolbarModel } from './ui-toolbar-model';
import type { DiagramDrawingOption } from './ui-types';

const TOOLS: readonly { tool: Exclude<DiagramSessionTool, 'draw'>; icon: string; label: 'select' | 'pan' | 'connect' }[] = [
    { tool: 'select', icon: 'pi pi-arrow-up-left', label: 'select' },
    { tool: 'pan', icon: 'pi pi-arrows-alt', label: 'pan' },
    { tool: 'connect', icon: 'pi pi-link', label: 'connect' }
];

/**
 * A short row of command buttons: `commandIds` are command IDs of the root's registry. A button shows the label, the availability and the
 * reason the command gives, and runs it through the same gateway as a shortcut.
 * @group Components
 */
@Component({
    selector: 'p-diagram-command-group-ui',
    exportAs: 'pDiagramCommandGroupUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        <div class="p-diagram-group" role="group" [attr.aria-label]="label() ?? t().commands">
            @for (id of commandIds(); track id) {
                @let state = toolbar.state(id);
                <p-button
                    [icon]="icon(id)"
                    severity="secondary"
                    [text]="true"
                    [size]="size()"
                    [ariaLabel]="name(id, state.label)"
                    [pTooltip]="state.available ? name(id, state.label) : name(id, state.label) + ': ' + state.reason"
                    tooltipPosition="bottom"
                    [attr.data-command]="id"
                    [disabled]="!state.available"
                    (onClick)="toolbar.run(id)"
                />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-command-group-ui', 'data-scope': 'diagramui', 'data-part': 'command-group' }
})
export class DiagramCommandGroupUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    /**
     * The accessible name of the group.
     * @group Props
     */
    readonly label = input<string | undefined>(undefined);
    /**
     * The command IDs, in order.
     * @group Props
     */
    readonly commandIds = input<readonly string[]>(['undo', 'redo', 'fit']);
    /**
     * Size of the buttons; the standard size by default.
     * @group Props
     */
    readonly size = input<'small' | 'large' | undefined>(undefined);

    protected icon = commandIcon;

    protected name(id: string, fallback: string): string {
        return this.t().commandLabels[id] ?? fallback;
    }
}

/**
 * Select, Pan and Connect.
 * @group Components
 */
@Component({
    selector: 'p-diagram-tools-ui',
    exportAs: 'pDiagramToolsUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        <div class="p-diagram-group" role="group" [attr.aria-label]="t().tools">
            @for (item of tools; track item.tool) {
                @let active = toolbar.activeTool() === item.tool;
                @let state = toolbar.state(item.tool);
                <p-button
                    [icon]="item.icon"
                    size="small"
                    [text]="!active"
                    [outlined]="active"
                    [severity]="active ? 'primary' : 'secondary'"
                    [ariaLabel]="t()[item.label]"
                    [pTooltip]="state.available ? t()[item.label] : t()[item.label] + ': ' + state.reason"
                    tooltipPosition="bottom"
                    [attr.aria-pressed]="active"
                    [attr.data-tool]="item.tool"
                    [disabled]="!state.available"
                    (onClick)="toolbar.setTool(item.tool)"
                />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-tools-ui', 'data-scope': 'diagramui', 'data-part': 'tools' }
})
export class DiagramToolsUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    protected readonly tools = TOOLS;
}

/**
 * The path type of the connectors that are created from now on. It does not change existing connectors.
 * @group Components
 */
@Component({
    selector: 'p-diagram-connection-path-ui',
    exportAs: 'pDiagramConnectionPathUI',
    standalone: true,
    imports: [FormsModule, Select],
    template: ` <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [options]="choices()" [ngModel]="toolbar.connectionType()" [ariaLabel]="t().connectionPath" (onChange)="toolbar.setConnectionType($event.value)" /> `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-connection-path-ui', 'data-scope': 'diagramui', 'data-part': 'connection-path' }
})
export class DiagramConnectionPathUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    readonly choices = computed<{ label: string; value: DiagramConnectionPathType }[]>(() => [
        { label: this.t().pathStraight, value: 'straight' },
        { label: this.t().pathPolyline, value: 'polyline' },
        { label: this.t().pathOrthogonal, value: 'orthogonal' },
        { label: this.t().pathBezier, value: 'bezier' }
    ]);
}

/**
 * Chooses the shape the Draw tool creates. It renders nothing when it has no choices.
 * @group Components
 */
@Component({
    selector: 'p-diagram-drawing-ui',
    exportAs: 'pDiagramDrawingUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Select, Tooltip],
    template: `
        @if (drawingOptions().length) {
            <div class="p-diagram-group" role="group" [attr.aria-label]="t().drawing">
                <p-button
                    icon="pi pi-pencil"
                    size="small"
                    [text]="!drawing()"
                    [outlined]="drawing()"
                    [severity]="drawing() ? 'primary' : 'secondary'"
                    [ariaLabel]="t().draw"
                    [pTooltip]="t().draw"
                    tooltipPosition="bottom"
                    [attr.aria-pressed]="drawing()"
                    (onClick)="toggle()"
                />
                <p-select size="small" appendTo="body" optionLabel="label" optionValue="type" [options]="choices()" [ngModel]="toolbar.drawType()" [placeholder]="t().drawing" [ariaLabel]="t().drawing" (onChange)="choose($event.value)" />
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-drawing-ui', 'data-scope': 'diagramui', 'data-part': 'drawing' }
})
export class DiagramDrawingUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    /**
     * The shapes the Draw tool can create; each needs a unique `spec.type`.
     * @group Props
     */
    readonly drawingOptions = input<readonly DiagramDrawingOption[]>([]);
    readonly choices = computed(() => this.drawingOptions().map((option) => ({ label: option.label, type: option.spec.type })));
    readonly drawing = computed(() => this.toolbar.activeTool() === 'draw');

    constructor() {
        super();

        // Changed options reconcile the chosen shape without restarting an inactive tool.
        effect(() => {
            const options = this.drawingOptions();

            untracked(() => this.toolbar.reconcileDrawingOptions(options));
        });
    }

    choose(type: string | null): void {
        const option = this.drawingOptions().find((candidate) => candidate.spec.type === type);

        this.toolbar.setDrawing(option ? option.spec : null);
    }

    toggle(): void {
        if (this.drawing()) this.toolbar.setDrawing(null);
        else this.choose(this.toolbar.drawType() ?? this.drawingOptions()[0]?.spec.type ?? null);
    }
}

/**
 * Zoom out, the zoom level, zoom in and Fit.
 * @group Components
 */
@Component({
    selector: 'p-diagram-zoom-controls-ui',
    exportAs: 'pDiagramZoomControlsUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        <div class="p-diagram-group" role="group" [attr.aria-label]="t().zoomControls">
            <p-button
                icon="pi pi-search-minus"
                severity="secondary"
                size="small"
                [text]="true"
                [ariaLabel]="t().zoomOut"
                [pTooltip]="t().zoomOut"
                tooltipPosition="bottom"
                [disabled]="!toolbar.state('zoom-out').available"
                (onClick)="toolbar.run('zoom-out')"
            />
            <span class="p-diagram-zoom-level" role="status" [attr.aria-label]="fill(t().zoomLevel, { percent: percent() })">{{ percent() }}%</span>
            <p-button
                icon="pi pi-search-plus"
                severity="secondary"
                size="small"
                [text]="true"
                [ariaLabel]="t().zoomIn"
                [pTooltip]="t().zoomIn"
                tooltipPosition="bottom"
                [disabled]="!toolbar.state('zoom-in').available"
                (onClick)="toolbar.run('zoom-in')"
            />
            <p-button icon="pi pi-expand" severity="secondary" size="small" [text]="true" [ariaLabel]="t().fit" [pTooltip]="t().fit" tooltipPosition="bottom" [disabled]="!toolbar.state('fit').available" (onClick)="toolbar.run('fit')" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-zoom-controls-ui', 'data-scope': 'diagramui', 'data-part': 'zoom-controls' }
})
export class DiagramZoomControlsUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    readonly percent = computed(() => Math.round(this.toolbar.zoom() * 100));
}

/**
 * Grid, Snap and Rulers: local preferences of the view. Bind the options back to the root's `aidOptions`; they are never saved with the model.
 * @group Components
 */
@Component({
    selector: 'p-diagram-aids-ui',
    exportAs: 'pDiagramAidsUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        <div class="p-diagram-group" role="group" [attr.aria-label]="t().aids">
            @for (aid of aids; track aid.key) {
                @let on = aidOptions()[aid.key] === true;
                <p-button
                    [icon]="aid.icon"
                    size="small"
                    [text]="!on"
                    [outlined]="on"
                    [severity]="on ? 'primary' : 'secondary'"
                    [ariaLabel]="t()[aid.key]"
                    [pTooltip]="t()[aid.key]"
                    tooltipPosition="bottom"
                    [attr.aria-pressed]="on"
                    [attr.data-aid]="aid.key"
                    (onClick)="toggle(aid.key)"
                />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-aids-ui', 'data-scope': 'diagramui', 'data-part': 'aids' }
})
export class DiagramAidsUI extends DiagramContextPart {
    /**
     * The aid preferences. Supports `[(aidOptions)]`.
     * @group Props
     */
    readonly aidOptions = model.required<DiagramAidOptions>();
    protected readonly aids: readonly { key: 'grid' | 'snap' | 'rulers'; icon: string }[] = [
        { key: 'grid', icon: 'pi pi-th-large' },
        { key: 'snap', icon: 'pi pi-bullseye' },
        { key: 'rulers', icon: 'pi pi-sliders-h' }
    ];

    toggle(key: 'grid' | 'snap' | 'rulers'): void {
        this.aidOptions.update((options) => ({ ...options, [key]: options[key] !== true }));
    }
}

/**
 * Zoom controls and aids together.
 * @group Components
 */
@Component({
    selector: 'p-diagram-view-controls-ui',
    exportAs: 'pDiagramViewControlsUI',
    standalone: true,
    imports: [DiagramZoomControlsUI, DiagramAidsUI],
    template: `
        <p-diagram-zoom-controls-ui [messages]="messages()" />
        <p-diagram-aids-ui [aidOptions]="aidOptions()" (aidOptionsChange)="aidOptions.set($event)" [messages]="messages()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, DiagramToolbarModel],
    host: { class: 'p-diagram-view-controls-ui', 'data-scope': 'diagramui', 'data-part': 'view-controls' }
})
export class DiagramViewControlsUI extends DiagramContextPart {
    readonly toolbar = inject(DiagramToolbarModel);
    /**
     * The aid preferences. Supports `[(aidOptions)]`.
     * @group Props
     */
    readonly aidOptions = model.required<DiagramAidOptions>();
    readonly zoom = this.toolbar.zoom;

    /** Whether a command is available now. */
    can(id: string): boolean {
        return this.toolbar.state(id).available;
    }

    run(id: string): void {
        this.toolbar.run(id);
    }

    toggle(key: 'grid' | 'snap' | 'rulers'): void {
        this.aidOptions.update((options) => ({ ...options, [key]: options[key] !== true }));
    }
}

/**
 * The toolbar: a title, history, the tools, the path of new links and the shapes to draw; projected content is appended.
 * It provides the toolbar model to its controls, so they share one outcome and one drawing choice.
 * @group Components
 */
@Component({
    selector: 'p-diagram-toolbar-ui',
    exportAs: 'pDiagramToolbarUI',
    standalone: true,
    imports: [Message, DiagramCommandGroupUI, DiagramToolsUI, DiagramConnectionPathUI, DiagramDrawingUI],
    template: `
        <div class="p-diagram-toolbar" role="toolbar" [attr.aria-label]="title() ?? t().toolbar">
            <h2 class="p-diagram-title">{{ title() ?? t().toolbarTitle }}</h2>
            <p-diagram-command-group-ui [commandIds]="['undo', 'redo']" [label]="t().commands" [size]="'small'" [messages]="messages()" />
            <p-diagram-tools-ui [messages]="messages()" />
            <p-diagram-connection-path-ui [messages]="messages()" />
            <p-diagram-drawing-ui [drawingOptions]="drawingOptions()" [messages]="messages()" />
            <ng-content />
        </div>
        <div role="status" aria-live="polite" class="p-diagram-live">
            @if (toolbar.feedback()) {
                <p-message size="small" variant="simple" severity="warn" [text]="toolbar.feedback()" />
            } @else if (toolbar.pending(); as pending) {
                <p-message size="small" variant="simple" severity="secondary" [text]="pending.label + ': ' + t().pending" />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, DiagramToolbarModel],
    host: { class: 'p-diagram-toolbar-ui', 'data-scope': 'diagramui', 'data-part': 'toolbar' }
})
export class DiagramToolbarUI extends DiagramContextPart {
    readonly toolbar = inject(DiagramToolbarModel);
    /**
     * The title of the toolbar.
     * @group Props
     */
    readonly title = input<string | undefined>(undefined);
    /**
     * The shapes the Draw tool can create.
     * @group Props
     */
    readonly drawingOptions = input<readonly DiagramDrawingOption[]>([]);

    readonly feedback = this.toolbar.feedback;
    readonly activeTool = this.toolbar.activeTool;
    readonly connectionType = this.toolbar.connectionType;
    readonly selectedCount = this.toolbar.selectedCount;
    readonly pathTypes = this.toolbar.pathTypes;
    readonly drawType = this.toolbar.drawType;

    state = (id: string) => this.toolbar.state(id);
    run = (id: string) => this.toolbar.run(id);
    setConnectionType = (type: DiagramConnectionPathType) => this.toolbar.setConnectionType(type);
    setDrawing = (spec: Parameters<DiagramToolbarModel['setDrawing']>[0]) => this.toolbar.setDrawing(spec);
}
