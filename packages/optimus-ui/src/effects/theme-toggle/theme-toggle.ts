import { afterNextRender, ChangeDetectionStrategy, Component, effect, inject, InjectionToken, input, model, output, PLATFORM_ID, signal, ViewEncapsulation } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { ThemeToggleAnimation, ThemeTogglePassThrough } from '@openng/optimus-ui/types/themetoggle';
import { ThemeToggleStyle } from './style/themetogglestyle';

export type { ThemeToggleAnimation } from '@openng/optimus-ui/types/themetoggle';

const THEME_TOGGLE_INSTANCE = new InjectionToken<ThemeToggle>('THEME_TOGGLE_INSTANCE');

/**
 * Light/dark switch that reveals the new theme with the View Transitions API (circle grows from the button).
 * Binds a `dark` model and, optionally, toggles a class on a document element (default `html.dark`).
 * Falls back to an instant switch without View Transitions or with prefers-reduced-motion.
 * @group Components
 */
@Component({
    selector: 'p-theme-toggle',
    standalone: true,
    imports: [BindModule],
    template: `
        <button #button type="button" [class]="cx('button')" [pBind]="ptm('button')" role="switch" [attr.aria-checked]="dark()" [attr.aria-label]="label()" (click)="toggle()">
            <svg [class]="cx('icon')" [pBind]="ptm('icon')" viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <g [class]="cx('sun')" [pBind]="ptm('sun')">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </g>
                <path [class]="cx('moon')" [pBind]="ptm('moon')" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
        </button>
    `,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ThemeToggleStyle, { provide: THEME_TOGGLE_INSTANCE, useExisting: ThemeToggle }, { provide: PARENT_INSTANCE, useExisting: ThemeToggle }]
})
export class ThemeToggle extends BaseComponent<ThemeTogglePassThrough> {
    componentName = 'ThemeToggle';

    $pcThemeToggle: ThemeToggle | undefined = inject(THEME_TOGGLE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ThemeToggleStyle);

    /**
     * Whether dark mode is on. Two-way.
     * @group Props
     */
    readonly dark = model(false);
    /**
     * CSS selector of the element that receives the class. Null leaves the DOM alone.
     * @group Props
     */
    readonly selector = input<string | null>('html');
    /**
     * Class added to the element in dark mode.
     * @group Props
     */
    readonly darkClass = input('dark');
    /**
     * Reveal style.
     * @group Props
     */
    readonly animation = input<ThemeToggleAnimation>('circle');
    /**
     * Reveal length in ms.
     * @group Props
     */
    readonly duration = input(400);
    /**
     * localStorage key to persist the choice. Null disables persistence.
     * @group Props
     */
    readonly storageKey = input<string | null>(null);
    /**
     * Accessible name.
     * @group Props
     */
    readonly label = input('Toggle dark mode');
    /**
     * Emits after the theme changed from a click.
     * @group Emits
     */
    readonly toggled = output<boolean>();

    private get host(): HTMLElement {
        return this.el.nativeElement;
    }

    private readonly ready = signal(false);
    private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

    constructor() {
        super();
        afterNextRender(() => {
            const key = this.storageKey();
            const stored = key ? localStorage.getItem(key) : null;
            const sel = this.selector();
            if (stored === 'dark' || stored === 'light') this.dark.set(stored === 'dark');
            else if (sel && document.querySelector(sel)?.classList.contains(this.darkClass())) this.dark.set(true);
            this.ready.set(true);
        });
        effect(() => {
            const dark = this.dark();
            if (!this.ready()) return;
            const sel = this.selector();
            const cls = this.darkClass();
            if (this.browser && sel) this.applyClass(sel, cls, dark);
        });
    }

    private applyClass(selector: string, cls: string, dark: boolean): void {
        document.querySelector(selector)?.classList.toggle(cls, dark);
    }

    protected toggle(): void {
        const next = !this.dark();
        const commit = () => {
            this.dark.set(next);
            const sel = this.selector();
            // Write the class synchronously so the View Transition snapshots the new theme.
            if (sel) this.applyClass(sel, this.darkClass(), next);
            const key = this.storageKey();
            if (key) localStorage.setItem(key, next ? 'dark' : 'light');
            this.toggled.emit(next);
        };
        const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
        const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!doc.startViewTransition || reduce) return commit();
        const rect = this.host.querySelector('button')!.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const root = document.documentElement;
        root.classList.add('p-theme-switching');
        const vt = doc.startViewTransition(commit);
        vt.ready
            .then(() => {
                const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
                const frames: Record<ThemeToggleAnimation, Keyframe[]> = {
                    circle: [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${radius}px at ${x}px ${y}px)` }],
                    diagonal: [{ clipPath: 'polygon(0 0, 0 0, 0 0, 0 0)' }, { clipPath: 'polygon(0 0, 200% 0, 0 200%, 0 200%)' }],
                    wipe: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
                    fade: [{ opacity: 0 }, { opacity: 1 }]
                };
                root.animate(frames[this.animation()], { duration: this.duration(), easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' });
            })
            .catch(() => undefined);
        vt.finished.finally(() => root.classList.remove('p-theme-switching'));
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
