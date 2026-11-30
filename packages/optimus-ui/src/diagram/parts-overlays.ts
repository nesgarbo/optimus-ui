import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, DestroyRef, Directive, effect, ElementRef, forwardRef, inject, InjectionToken, input, TemplateRef, untracked, ViewEncapsulation, viewChild, type Signal } from '@angular/core';
import type { DiagramCommandRegistry, DiagramCommandState, DiagramPoint, DiagramReadonly, DiagramSceneNode } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';
import { DIAGRAM_OVERLAYS } from './diagram-internal';

let counter = 0;

// ---- user handle ------------------------------------------------------------------------------------------------------

/** The payload of a user handle definition. */
export interface DiagramUserHandleContext {
    command: DiagramCommandState;
    node: DiagramReadonly<DiagramSceneNode> | null;
    /** Viewport pixels, or null for a hidden, clipped or rotated node. */
    position: DiagramPoint | null;
    execute: () => unknown;
}

export interface DiagramUserHandleTemplateContext extends DiagramUserHandleContext {
    $implicit: DiagramUserHandleContext;
    context: DiagramUserHandleContext;
}

export interface DiagramUserHandlePartContext {
    readonly command: Signal<DiagramCommandState>;
    readonly node: Signal<DiagramReadonly<DiagramSceneNode> | null>;
    readonly position: Signal<DiagramPoint | null>;
    readonly execute: () => unknown;
}

export const DIAGRAM_USER_HANDLE_CONTEXT = new InjectionToken<DiagramUserHandlePartContext>('DIAGRAM_USER_HANDLE_CONTEXT');

/** The content of a `p-diagram-user-handle`. Use it as `*pDiagramUserHandleDef="let handle"`. */
@Directive({ selector: '[pDiagramUserHandleDef]', standalone: true })
export class DiagramUserHandleDef {
    readonly template = inject<TemplateRef<DiagramUserHandleTemplateContext>>(TemplateRef);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramUserHandleDef, _context: unknown): _context is DiagramUserHandleTemplateContext {
        return true;
    }
}

/**
 * A control anchored over a node of the canvas that runs one command. It follows the node through pan and zoom at a constant size and
 * hides while the node is hidden, clipped or rotated. Place it inside the viewport.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-user-handle',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (position(); as pos) {
            <div class="p-diagram-user-handle" [style.left.px]="pos.x" [style.top.px]="pos.y" data-diagram-interactive>
                @if (definition(); as def) {
                    <ng-container *ngTemplateOutlet="def.template; context: templateContext()" />
                } @else {
                    <button type="button" class="p-diagram-user-handle-button" [disabled]="!command().available" [attr.title]="command().available ? null : command().reason" (click)="execute()">{{ command().label }}</button>
                }
                <ng-content />
            </div>
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [{ provide: DIAGRAM_USER_HANDLE_CONTEXT, useFactory: (handle: DiagramUserHandle) => handle.partContext, deps: [forwardRef(() => DiagramUserHandle)] }],
    host: { 'data-scope': 'diagram', 'data-part': 'user-handle' }
})
export class DiagramUserHandle {
    /**
     * The command the handle runs.
     * @group Props
     */
    readonly commandId = input.required<string>();
    /**
     * The node it sits over. By default the first selected node.
     * @group Props
     */
    readonly nodeId = input<string | undefined>(undefined);
    /**
     * Offset from the top center of the node, in screen pixels.
     * @group Props
     */
    readonly offset = input<{ x: number; y: number }>({ x: 0, y: -12 });

    private readonly ctx = inject(DIAGRAM_CONTEXT);
    protected readonly definition = contentChild(DiagramUserHandleDef);

    readonly command = computed<DiagramCommandState>(() => {
        this.ctx.interaction();
        this.ctx.model();

        return this.ctx.session().commands.state(this.commandId());
    });

    readonly node = computed<DiagramReadonly<DiagramSceneNode> | null>(() => {
        this.ctx.scene();

        const geometry = this.ctx.session().geometry;
        const id = this.nodeId() ?? this.ctx.interaction().selectedIds.find((s) => geometry.nodes.has(s));

        return (id ? geometry.nodes.get(id) : undefined) ?? null;
    });

    /** Viewport pixels of the handle, or null while its node is hidden, clipped or rotated. */
    readonly position = computed<DiagramPoint | null>(() => {
        const node = this.node();
        const view = this.ctx.interaction().viewport;

        if (!node || node.hidden || node.clip || Math.abs(node.transform.b) > 1e-9 || Math.abs(node.transform.c) > 1e-9) return null;

        const { x, y, width } = node.worldBounds;
        const { x: ox, y: oy } = this.offset();

        return { x: (x + width / 2) * view.zoom + view.x + ox, y: y * view.zoom + view.y + oy };
    });

    readonly execute = (): ReturnType<DiagramCommandRegistry['execute']> => this.ctx.session().commands.execute(this.commandId());

    /** @internal */
    readonly partContext: DiagramUserHandlePartContext = { command: this.command, node: this.node, position: this.position, execute: this.execute };

    private readonly value = computed<DiagramUserHandleContext>(() => ({ command: this.command(), node: this.node(), position: this.position(), execute: this.execute }));
    protected readonly templateContext = computed(() => ({ ...this.value(), $implicit: this.value(), context: this.value() }));
}

// ---- context menu -----------------------------------------------------------------------------------------------------

/** The payload of a context menu definition. */
export interface DiagramMenuContext {
    commands: readonly DiagramCommandState[];
    execute: (id: string) => void;
    close: () => void;
}

export interface DiagramMenuTemplateContext extends DiagramMenuContext {
    $implicit: DiagramMenuContext;
    context: DiagramMenuContext;
}

export interface DiagramContextMenuPartContext {
    readonly commands: Signal<readonly DiagramCommandState[]>;
    readonly execute: (id: string) => void;
    readonly close: () => void;
}

export interface DiagramMenuAnchor {
    x: number;
    y: number;
    invoker: HTMLElement;
}

export const DIAGRAM_CONTEXT_MENU_CONTEXT = new InjectionToken<DiagramContextMenuPartContext>('DIAGRAM_CONTEXT_MENU_CONTEXT');

const DEFAULT_MENU = ['copy', 'cut', 'paste', 'duplicate', 'delete', 'forward', 'backward', 'front', 'back', 'select-all', 'fit'];

/** The content of a `p-diagram-context-menu`. Use it as `*pDiagramContextMenuDef="let menu"`. Keep `role="menuitem"` on the entries. */
@Directive({ selector: '[pDiagramContextMenuDef]', standalone: true })
export class DiagramContextMenuDef {
    readonly template = inject<TemplateRef<DiagramMenuTemplateContext>>(TemplateRef);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramContextMenuDef, _context: unknown): _context is DiagramMenuTemplateContext {
        return true;
    }
}

/**
 * The context menu of the canvas: it opens on right click, `ContextMenu` or `Shift+F10`, in the top layer, with the commands of the root.
 * Arrow keys, Home and End move between entries, Escape closes and returns the focus to where it was, Tab closes.
 * Place it inside the viewport.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-context-menu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (request(); as r) {
            <div
                #menu
                popover="manual"
                role="menu"
                class="p-diagram-context-menu"
                [attr.aria-label]="label() || ctx.wording().contextMenu"
                [attr.data-default-presentation]="defaultPresentation()"
                [style.left.px]="left()"
                [style.top.px]="top()"
                (keydown)="onKey($event)"
            >
                @if (definition(); as def) {
                    <ng-container *ngTemplateOutlet="def.template; context: templateContext()" />
                } @else {
                    @for (command of commands(); track command.id) {
                        <button
                            type="button"
                            role="menuitem"
                            tabindex="-1"
                            class="p-diagram-context-menu-item"
                            [attr.aria-disabled]="command.available ? null : 'true'"
                            [attr.title]="command.available ? null : command.reason"
                            (click)="execute(command.id)"
                        >
                            {{ command.label }}
                        </button>
                    }
                }
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [{ provide: DIAGRAM_CONTEXT_MENU_CONTEXT, useFactory: (menu: DiagramContextMenu) => menu.partContext, deps: [forwardRef(() => DiagramContextMenu)] }],
    host: { 'data-scope': 'diagram', 'data-part': 'context-menu' }
})
export class DiagramContextMenu {
    /**
     * Set false when the definition draws its own surface, padding and typography.
     * @group Props
     */
    readonly defaultPresentation = input(true);
    /**
     * The commands the menu lists. Empty means the usual editing commands.
     * @group Props
     */
    readonly commandIds = input<readonly string[]>([]);
    /**
     * The accessible name of the menu.
     * @group Props
     */
    readonly label = input('Diagram commands');

    protected readonly ctx = inject(DIAGRAM_CONTEXT);
    private readonly overlays = inject(DIAGRAM_OVERLAYS);
    protected readonly definition = contentChild(DiagramContextMenuDef);
    private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    protected readonly request = this.overlays.menuRequest;

    protected readonly left = computed(() => this.clamp(this.request()?.x ?? 0, 'innerWidth'));
    protected readonly top = computed(() => this.clamp(this.request()?.y ?? 0, 'innerHeight'));

    protected readonly commands = computed<readonly DiagramCommandState[]>(() => {
        this.request();
        this.ctx.interaction();
        this.ctx.model();

        const ids = this.commandIds();

        return this.ctx.session().commands.list(ids.length ? ids : DEFAULT_MENU);
    });

    /** Runs the command now and closes the menu. The registry checks the policy again. */
    readonly execute = (id: string): void => {
        const invoker = this.request()?.invoker;

        this.ctx.session().commands.execute(id);
        this.close();
        invoker?.focus({ preventScroll: true });
    };

    /** Closes the menu and gives the focus back to what opened it. */
    readonly close = (): void => {
        const invoker = this.request()?.invoker;

        this.overlays.closeMenu();
        invoker?.focus({ preventScroll: true });
    };

    /** @internal */
    readonly partContext: DiagramContextMenuPartContext = { commands: this.commands, execute: this.execute, close: this.close };

    private readonly value = computed<DiagramMenuContext>(() => ({ commands: this.commands(), execute: this.execute, close: this.close }));
    protected readonly templateContext = computed(() => ({ ...this.value(), $implicit: this.value(), context: this.value() }));

    constructor() {
        this.overlays.menus.update((n) => n + 1);
        inject(DestroyRef).onDestroy(() => this.overlays.menus.update((n) => n - 1));

        // The menu opens in the top layer and takes the focus; a press outside closes it.
        effect((onCleanup) => {
            const element = this.menu()?.nativeElement;

            if (!element) return;

            untracked(() => {
                if (typeof element.showPopover === 'function') {
                    try {
                        element.showPopover();
                    } catch {
                        // Already open.
                    }
                }

                const first = element.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? element.querySelector<HTMLElement>('[role="menuitem"]');

                first?.focus({ preventScroll: true });

                const outside = (e: Event) => {
                    if (!element.contains(e.target as Node)) this.overlays.closeMenu();
                };

                document.addEventListener('pointerdown', outside, true);
                onCleanup(() => document.removeEventListener('pointerdown', outside, true));
            });
        });

        void this.element;
    }

    private clamp(value: number, axis: 'innerWidth' | 'innerHeight'): number {
        const limit = typeof window === 'undefined' ? value + 240 : window[axis];

        return Math.max(4, Math.min(value, limit - 240));
    }

    protected onKey(e: KeyboardEvent): void {
        const items = [...(this.menu()?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
        const index = items.indexOf(document.activeElement as HTMLElement);

        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            this.close();
        } else if (e.key === 'Tab') {
            // Focus continues in its normal order from where the menu was opened.
            const invoker = this.request()?.invoker;

            this.overlays.closeMenu();
            invoker?.focus({ preventScroll: true });
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            items[(index + 1) % items.length]?.focus();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            items[(index <= 0 ? items.length : index) - 1]?.focus();
        } else if (e.key === 'Home') {
            e.preventDefault();
            items[0]?.focus();
        } else if (e.key === 'End') {
            e.preventDefault();
            items[items.length - 1]?.focus();
        } else {
            e.stopPropagation();
        }
    }
}

// ---- tooltip -----------------------------------------------------------------------------------------------------------

export interface DiagramTooltipContext {
    text: string;
}

export interface DiagramTooltipTemplateContext extends DiagramTooltipContext {
    $implicit: DiagramTooltipContext;
    context: DiagramTooltipContext;
}

export interface DiagramTooltipPartContext {
    readonly text: Signal<string>;
}

export const DIAGRAM_TOOLTIP_CONTEXT = new InjectionToken<DiagramTooltipPartContext>('DIAGRAM_TOOLTIP_CONTEXT');

/** The content of a `p-diagram-tooltip`. Use it as `*pDiagramTooltipDef="let tooltip"`. */
@Directive({ selector: '[pDiagramTooltipDef]', standalone: true })
export class DiagramTooltipDef {
    readonly template = inject<TemplateRef<DiagramTooltipTemplateContext>>(TemplateRef);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_dir: DiagramTooltipDef, _context: unknown): _context is DiagramTooltipTemplateContext {
        return true;
    }
}

/**
 * The one tooltip renderer of a root. The elements marked with `[pDiagramTooltip]` ask it to show their text on hover or focus, and
 * Escape hides it. Mount a single one per root.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-tooltip',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (state(); as s) {
            <div #surface popover="manual" role="tooltip" class="p-diagram-tooltip" [id]="id" [attr.data-default-presentation]="defaultPresentation()" [style.left.px]="left()" [style.top.px]="top()" [style.transform]="'translateX(-50%)'">
                @if (definition(); as def) {
                    <ng-container *ngTemplateOutlet="def.template; context: templateContext()" />
                } @else {
                    {{ s.text }}
                }
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [{ provide: DIAGRAM_TOOLTIP_CONTEXT, useFactory: (tooltip: DiagramTooltip) => tooltip.partContext, deps: [forwardRef(() => DiagramTooltip)] }],
    host: { 'data-scope': 'diagram', 'data-part': 'tooltip' }
})
export class DiagramTooltip {
    /** Set false when the definition draws its own surface, padding and typography. */
    readonly defaultPresentation = input(true);
    /** The ID the triggers describe themselves with. */
    readonly id = `p-diagram-tooltip-${counter++}`;

    private readonly overlays = inject(DIAGRAM_OVERLAYS);
    protected readonly definition = contentChild(DiagramTooltipDef);
    private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
    protected readonly state = this.overlays.tooltip;

    protected readonly left = computed(() => {
        const rect = this.state()?.anchor.getBoundingClientRect();

        return rect ? Math.max(8, Math.min(rect.left + rect.width / 2, (typeof window === 'undefined' ? 1e6 : window.innerWidth) - 8)) : 0;
    });
    protected readonly top = computed(() => {
        const rect = this.state()?.anchor.getBoundingClientRect();

        return rect ? rect.bottom + 6 : 0;
    });

    readonly text = computed(() => this.state()?.text ?? '');

    /** @internal */
    readonly partContext: DiagramTooltipPartContext = { text: this.text };

    private readonly value = computed<DiagramTooltipContext>(() => ({ text: this.text() }));
    protected readonly templateContext = computed(() => ({ ...this.value(), $implicit: this.value(), context: this.value() }));

    constructor() {
        this.overlays.tooltipId.set(this.id);
        inject(DestroyRef).onDestroy(() => {
            if (this.overlays.tooltipId() === this.id) this.overlays.tooltipId.set(null);
        });

        effect(() => {
            const element = this.surface()?.nativeElement;

            if (element && typeof element.showPopover === 'function') {
                try {
                    element.showPopover();
                } catch {
                    // Already open.
                }
            }
        });
    }
}

/**
 * Asks the tooltip of the root to show this text while the element is hovered or focused. The element is described by the tooltip while
 * it is visible. Do not leave an essential instruction only in a tooltip.
 *
 * @group Components
 */
@Directive({
    selector: '[pDiagramTooltip]',
    standalone: true,
    host: {
        '[attr.aria-describedby]': 'describedBy()',
        '(mouseenter)': 'show()',
        '(focusin)': 'show()',
        '(mouseleave)': 'hide()',
        '(focusout)': 'hide()',
        '(keydown.escape)': 'hide()'
    }
})
export class DiagramTooltipTrigger {
    /**
     * The text to show. An empty text shows nothing.
     * @group Props
     */
    readonly pDiagramTooltip = input.required<string>();

    private readonly overlays = inject(DIAGRAM_OVERLAYS);
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    protected readonly describedBy = computed(() => (this.overlays.tooltip()?.anchor === this.element ? this.overlays.tooltipId() : null));

    constructor() {
        inject(DestroyRef).onDestroy(() => this.hide());
    }

    protected show(): void {
        const text = this.pDiagramTooltip();

        if (!text || this.overlays.menuRequest()) return;

        this.overlays.tooltip.set({ text, anchor: this.element });
    }

    protected hide(): void {
        if (this.overlays.tooltip()?.anchor === this.element) this.overlays.tooltip.set(null);
    }
}
