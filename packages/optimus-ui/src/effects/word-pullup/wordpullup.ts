import { ChangeDetectionStrategy, Component, computed, effect, input, signal, untracked, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { WordPullupPassThrough } from '@openng/optimus-ui/types/word-pullup';
import { WordPullupStyle } from './style/wordpullupstyle';

const WORD_PULLUP_INSTANCE = new InjectionToken<WordPullup>('WORD_PULLUP_INSTANCE');

/**
 * Words slide up (or down) out of a mask, one after another. CSS transitions only.
 * @group Components
 */
@Component({
    selector: 'p-word-pullup',
    standalone: true,
    imports: [BindModule],
    template: `@for (word of list(); track $index) {
        <span [class]="cx('mask')" [pBind]="ptm('mask')" aria-hidden="true"><span [class]="cx('word')" [pBind]="ptm('word')" [style.--word-pullup-i]="$index">{{ word }}</span></span
        ><ng-container>{{ ' ' }}</ng-container>
    }`,
    host: {
        '[class]': "cx('root')",
        '[attr.aria-label]': 'list().join(" ")',
        '[style.--word-pullup-duration]': 'duration() + "ms"',
        '[style.--word-pullup-stagger]': 'stagger() + "ms"'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [WordPullupStyle, { provide: WORD_PULLUP_INSTANCE, useExisting: WordPullup }, { provide: PARENT_INSTANCE, useExisting: WordPullup }]
})
export class WordPullup extends BaseComponent<WordPullupPassThrough> {
    componentName = 'WordPullup';

    $pcWordPullup: WordPullup | undefined = inject(WORD_PULLUP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(WordPullupStyle);

    /**
     * Text as a string (split on spaces) or an array of words.
     * @group Props
     */
    readonly words = input.required<string | string[]>();
    /**
     * Direction the words travel.
     * @group Props
     */
    readonly direction = input<'up' | 'down'>('up');
    /**
     * Duration of each word in ms.
     * @group Props
     */
    readonly duration = input(500);
    /**
     * Delay in ms between consecutive words.
     * @group Props
     */
    readonly stagger = input(100);
    /**
     * Wait until the element scrolls into view.
     * @group Props
     */
    readonly onView = input(true);
    /**
     * Animate only the first time. When false it resets after leaving the viewport.
     * @group Props
     */
    readonly once = input(true);

    protected readonly list = computed(() => {
        const w = this.words();
        return Array.isArray(w) ? w : w.split(/\s+/).filter(Boolean);
    });
    readonly shown = signal(false);
    private readonly visible = useVisibility();

    constructor() {
        super();
        effect(() => {
            const show = !this.onView() || this.visible() || prefersReducedMotion();
            untracked(() => {
                if (show) this.shown.set(true);
                else if (!this.once()) this.shown.set(false);
            });
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
