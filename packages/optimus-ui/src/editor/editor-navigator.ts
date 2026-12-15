import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, inject, NgZone, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import type { EditorPartPassThrough } from '@openng/optimus-ui/types/editor';
import { EditorRoot } from './editor';
import { NAVIGATOR_CONTEXT } from './editor-contexts';
import { EditorNavigatorMenuDef, EditorNavigatorTriggerDef } from './editor-defs';
import { anchorStyle, useAnchorTick, usePopoverKeys } from './editor-popover';

/**
 * The heading-outline minimap. Renderless itself: mounting it turns heading tracking on and hands
 * the outline to the trigger and the menu.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-navigator',
    standalone: true,
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [
        {
            provide: NAVIGATOR_CONTEXT,
            useFactory: () => {
                const navigator = inject(EditorNavigator);

                return {
                    headings: navigator.headings,
                    activeIndex: navigator.activeIndex,
                    menuOpen: navigator.menuOpen,
                    triggerEl: navigator.triggerEl,
                    openMenu: () => navigator.openMenu(),
                    closeMenu: () => navigator.closeMenu(),
                    scrollTo: (pos: number) => navigator.scrollTo(pos)
                };
            }
        }
    ],
    host: { class: 'p-editor-navigator-host', 'data-scope': 'editor' }
})
export class EditorNavigator extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorNavigator';

    private readonly root = inject(EditorRoot);

    private unregister?: () => void;

    private readonly open = signal(false);

    private readonly trigger = signal<HTMLElement | null>(null);

    private scrollTarget: HTMLElement | null = null;

    private readonly zone = inject(NgZone);

    private frame: number | null = null;

    private readonly onScroll = () => {
        if (this.frame !== null) return;

        const win = this.document.defaultView;

        if (!win) return;

        this.frame = win.requestAnimationFrame(() => {
            this.frame = null;
            this.root.onNavigatorScroll(this.root.headings());
        });
    };

    /**
     * The document's heading outline.
     */
    readonly headings = this.root.headings;

    /**
     * Index of the heading currently in view.
     */
    readonly activeIndex = this.root.activeHeadingIndex;

    /**
     * Whether the heading list is open.
     */
    readonly menuOpen = this.open.asReadonly();

    /**
     * The rail element the list anchors to.
     */
    readonly triggerEl = this.trigger.asReadonly();

    onInit(): void {
        this.unregister = this.root.registerPart('navigator');
    }

    onAfterViewInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        /* The active heading follows the scroll container the content actually lives in, which is
           the body part when it has a height and the page otherwise. */
        this.scrollTarget = this.root.getEditorElement()?.closest('.p-editor-body') ?? null;
        this.zone.runOutsideAngular(() => {
            this.scrollTarget?.addEventListener('scroll', this.onScroll, { passive: true });
            this.document.defaultView?.addEventListener('scroll', this.onScroll, { passive: true });
        });
    }

    onDestroy(): void {
        this.scrollTarget?.removeEventListener('scroll', this.onScroll);
        this.document.defaultView?.removeEventListener('scroll', this.onScroll);

        if (this.frame !== null) {
            this.document.defaultView?.cancelAnimationFrame(this.frame);
            this.frame = null;
        }

        this.unregister?.();
    }

    /**
     * Registers the rail element the popover anchors to.
     *
     * @internal
     */
    setTrigger(element: HTMLElement | null): void {
        this.trigger.set(element);
    }

    /**
     * Opens the heading list.
     */
    openMenu(): void {
        this.open.set(true);
    }

    /**
     * Closes the heading list.
     */
    closeMenu(): void {
        this.open.set(false);
    }

    /**
     * Scrolls the heading at the given position into view.
     */
    scrollTo(pos: number): void {
        this.root.scrollToHeading(pos);
        this.closeMenu();
    }
}

/**
 * The navigator rail: focusable, opens the heading list on hover, focus, Enter, Space or ArrowDown.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-navigator-trigger',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (triggerDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-editor-navigator',
        'data-scope': 'editor',
        role: 'button',
        tabindex: '0',
        'aria-haspopup': 'menu',
        '[attr.aria-expanded]': 'navigator.menuOpen()',
        '(mouseenter)': 'navigator.openMenu()',
        '(focus)': 'navigator.openMenu()',
        '(keydown)': 'onKeyDown($event)'
    }
})
export class EditorNavigatorTrigger extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorNavigatorTrigger';

    /**
     * The navigator this rail belongs to.
     */
    readonly navigator = inject(EditorNavigator);

    readonly triggerDef = contentChild(EditorNavigatorTriggerDef);

    /**
     * The slot surface handed to `pEditorNavigatorTriggerDef`.
     */
    readonly slotContext = computed(() => {
        const props = { headings: this.navigator.headings(), activeIndex: this.navigator.activeIndex() };

        return { ...props, $implicit: props };
    });

    onAfterViewInit(): void {
        this.navigator.setTrigger(this.el.nativeElement);
    }

    onDestroy(): void {
        this.navigator.setTrigger(null);
    }

    /**
     * Opens the heading list from the keyboard.
     */
    onKeyDown(event: KeyboardEvent): void {
        if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'ArrowDown') return;

        event.preventDefault();
        this.navigator.openMenu();
    }
}

/**
 * The heading list popover, anchored to the rail.
 *
 * @group Components
 */
@Component({
    selector: 'p-editor-navigator-menu',
    standalone: true,
    imports: [NgTemplateOutlet],
    template: `
        @if (menuDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: slotContext()" />
        } @else {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-editor-navigator-popover',
        'data-scope': 'editor',
        'data-part': 'navigator-menu',
        role: 'menu',
        tabindex: '-1',
        '[hidden]': '!navigator.menuOpen()',
        '[style]': 'anchor()',
        '(mouseleave)': 'navigator.closeMenu()'
    }
})
export class EditorNavigatorMenu extends BaseComponent<EditorPartPassThrough> {
    componentName = 'EditorNavigatorMenu';

    /**
     * The navigator this popover belongs to.
     */
    readonly navigator = inject(EditorNavigator);

    readonly menuDef = contentChild(EditorNavigatorMenuDef);

    /**
     * Where the popover sits, next to the rail.
     */
    private readonly tick = useAnchorTick(this.navigator.menuOpen);

    readonly anchor = computed(() => {
        this.tick();

        return anchorStyle(this.navigator.triggerEl(), { width: 240, height: 320 });
    });

    /**
     * The slot surface handed to `pEditorNavigatorMenuDef`.
     */
    readonly slotContext = computed(() => {
        const props = { headings: this.navigator.headings(), activeIndex: this.navigator.activeIndex(), scrollTo: (pos: number) => this.navigator.scrollTo(pos) };

        return { ...props, $implicit: props };
    });

    constructor() {
        super();
        usePopoverKeys({ open: this.navigator.menuOpen, onDismiss: () => this.navigator.closeMenu() });
    }
}
