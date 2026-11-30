import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, ViewEncapsulation } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import type { MenuItem } from '@openng/optimus-ui/api';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Message } from '@openng/optimus-ui/message';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { DiagramBounds } from '@openng/optimus-ui/types/diagram';
import { commandIcon, DiagramContextPart, DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramToolbarModel, injectDiagramToolbarModel } from './ui-toolbar-model';

/**
 * A floating row of command buttons over the selection: by default Duplicate. Place it inside the viewport; it is positioned in viewport
 * coordinates from the geometry of the selected shapes and follows pan and zoom. It hides while a gesture is in progress.
 * @group Components
 */
@Component({
    selector: 'p-diagram-selection-actions-ui',
    exportAs: 'pDiagramSelectionActionsUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        @if (anchor(); as at) {
            <div class="p-diagram-selection-actions" role="toolbar" [attr.aria-label]="t().selectionActions" [style.left.px]="at.x" [style.top.px]="at.y">
                @for (id of commandIds(); track id) {
                    @let state = toolbar.state(id);
                    <p-button
                        [icon]="icon(id)"
                        severity="secondary"
                        size="small"
                        [rounded]="true"
                        [text]="true"
                        [ariaLabel]="t().commandLabels[id] ?? state.label"
                        [pTooltip]="state.available ? (t().commandLabels[id] ?? state.label) : state.reason"
                        tooltipPosition="top"
                        [disabled]="!state.available"
                        (onClick)="toolbar.run(id)"
                    />
                }
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-selection-actions-ui', 'data-scope': 'diagramui', 'data-part': 'selection-actions' }
})
export class DiagramSelectionActionsUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    /**
     * The command IDs of the buttons.
     * @group Props
     */
    readonly commandIds = input<readonly string[]>(['duplicate']);

    protected icon = commandIcon;

    /** The viewport point above the top-start corner of the selection. */
    readonly anchor = computed(() => {
        const state = this.diagram.interaction();

        this.diagram.geometryVersion();
        this.diagram.model();

        if (!state.selectedIds.length || state.interacting) return null;

        const session = this.diagram.session();
        const boxes = session.editor.selectionGeometry(state.selectedIds).map((node) => node.worldBounds);

        if (!boxes.length) return null;

        const frame = boxes.reduce<DiagramBounds>(
            (acc, box) => {
                const x = Math.min(acc.x, box.x);
                const y = Math.min(acc.y, box.y);

                return { x, y, width: Math.max(acc.x + acc.width, box.x + box.width) - x, height: Math.max(acc.y + acc.height, box.y + box.height) - y };
            },
            { ...boxes[0] }
        );
        const point = session.worldToScreen({ x: frame.x, y: frame.y });

        return { x: Math.max(0, point.x), y: Math.max(0, point.y - 40) };
    });
}

/**
 * The context menu of the viewport it is placed in: right-click or the Context Menu key opens the commands, and an unavailable command stays
 * with its reason. The menu uses the browser top layer through the library context menu.
 * @group Components
 */
@Component({
    selector: 'p-diagram-context-actions-ui',
    exportAs: 'pDiagramContextActionsUI',
    standalone: true,
    imports: [ContextMenu],
    template: `
        @if (target(); as host) {
            <p-contextmenu [model]="items()" [target]="host" appendTo="body" [ariaLabel]="label() ?? t().quickActions" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-context-actions-ui', 'data-scope': 'diagramui', 'data-part': 'context-actions' }
})
export class DiagramContextActionsUI extends DiagramContextPart {
    readonly toolbar = injectDiagramToolbarModel();
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    /**
     * The accessible name of the menu.
     * @group Props
     */
    readonly label = input<string | undefined>(undefined);
    /**
     * The command IDs of the menu items.
     * @group Props
     */
    readonly commandIds = input<readonly string[]>(['duplicate', 'delete', 'front', 'back', 'copy', 'cut', 'paste', 'undo', 'redo', 'fit']);

    /** The element the menu listens on: the viewport that holds this part. */
    readonly target = signal<HTMLElement | null>(null);
    readonly items = computed<MenuItem[]>(() =>
        this.commandIds().map((id) => {
            const state = this.toolbar.state(id);

            return { label: this.t().commandLabels[id] ?? state.label, icon: commandIcon(id), disabled: !state.available, title: state.available ? undefined : state.reason, command: () => void this.toolbar.run(id) };
        })
    );

    constructor() {
        super();

        afterNextRender(() => this.target.set(this.host.nativeElement.closest('p-diagram-viewport') ?? this.host.nativeElement.parentElement));
    }
}

/**
 * The selection actions and the context menu together, with their combined defaults.
 * @group Components
 */
@Component({
    selector: 'p-diagram-quick-actions-ui',
    exportAs: 'pDiagramQuickActionsUI',
    standalone: true,
    imports: [DiagramSelectionActionsUI, DiagramContextActionsUI],
    template: `
        <p-diagram-selection-actions-ui [commandIds]="selectionCommandIds()" [messages]="messages()" />
        <p-diagram-context-actions-ui [commandIds]="menuCommandIds()" [label]="menuLabel()" [messages]="messages()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, DiagramToolbarModel],
    host: { class: 'p-diagram-quick-actions-ui', 'data-scope': 'diagramui', 'data-part': 'quick-actions' }
})
export class DiagramQuickActionsUI extends DiagramUIPart {
    readonly selectionCommandIds = input<readonly string[]>(['duplicate']);
    readonly menuCommandIds = input<readonly string[]>(['duplicate', 'delete', 'front', 'back', 'copy', 'cut', 'paste', 'undo', 'redo', 'fit']);
    readonly menuLabel = input<string | undefined>(undefined);
}

/**
 * A status line: a message, a spinner while work is pending, and diagnostics.
 * @group Components
 */
@Component({
    selector: 'p-diagram-status-ui',
    exportAs: 'pDiagramStatusUI',
    standalone: true,
    imports: [ProgressSpinner, Message],
    template: `
        <div class="p-diagram-status" role="status" aria-live="polite">
            @if (pending()) {
                <p-progressspinner class="p-diagram-status-spinner" strokeWidth="6" [attr.aria-hidden]="true" />
            }
            <span class="p-diagram-status-message">{{ message() ?? t().statusReady }}</span>
        </div>
        @for (item of diagnostics(); track $index) {
            <p-message size="small" severity="warn" variant="simple" [text]="item" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-status-ui', 'data-scope': 'diagramui', 'data-part': 'status' }
})
export class DiagramStatusUI extends DiagramUIPart {
    /**
     * The message; the "Ready" text of the messages by default.
     * @group Props
     */
    readonly message = input<string | undefined>(undefined);
    /**
     * Shows a spinner while work is pending.
     * @group Props
     */
    readonly pending = input(false, { transform: booleanAttribute });
    /**
     * Diagnostics shown below the message.
     * @group Props
     */
    readonly diagnostics = input<readonly string[]>([]);
}
