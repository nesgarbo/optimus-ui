import { ChangeDetectionStrategy, Component, computed, effect, input, signal, untracked, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { HighlighterAction, HighlighterBracket, shapePaths } from './highlighter-logic';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { HighlighterPassThrough } from '@openng/optimus-ui/types/highlighter';
import { HighlighterStyle } from './style/highlighterstyle';

const HIGHLIGHTER_INSTANCE = new InjectionToken<Highlighter>('HIGHLIGHTER_INSTANCE');

/**
 * Marker style annotation around inline text: highlight, underline, strike-through, box, circle, crossed-off or brackets.
 * Highlight, underline and strike-through use CSS gradients and follow line wraps. The rest draw an SVG over the element.
 * Reveals when scrolled into view.
 * @group Components
 */
@Component({
    selector: 'p-highlighter',
    standalone: true,
    imports: [BindModule],
    template: `<ng-content />@if (paths().length) {<svg [class]="cx('svg')" [pBind]="ptm('svg')" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                @for (d of paths(); track $index) {
                    <path [class]="cx('path')" [pBind]="ptm('path')" [attr.d]="d" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" />
                }
            </svg>
        }`,
    host: {
        '[class]': "cx('root')",
        '[attr.data-action]': 'action()',
        '[style.--highlighter-color]': 'color()',
        '[style.--highlighter-stroke]': 'strokeWidth() + "px"',
        '[style.--highlighter-duration]': 'duration() + "ms"',
        '[style.--highlighter-pad]': 'padding() + "px"'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [HighlighterStyle, { provide: HIGHLIGHTER_INSTANCE, useExisting: Highlighter }, { provide: PARENT_INSTANCE, useExisting: Highlighter }]
})
export class Highlighter extends BaseComponent<HighlighterPassThrough> {
    componentName = 'Highlighter';

    $pcHighlighter: Highlighter | undefined = inject(HIGHLIGHTER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(HighlighterStyle);

    /**
     * Annotation style.
     * @group Props
     */
    readonly action = input<HighlighterAction>('highlight');
    /**
     * Marker color, any CSS color. Defaults to the `--p-highlighter-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Line thickness in px (underline, strike-through and shapes).
     * @group Props
     */
    readonly strokeWidth = input(2);
    /**
     * Reveal duration in ms.
     * @group Props
     */
    readonly duration = input(600);
    /**
     * Extra space between the text and the annotation, in px.
     * @group Props
     */
    readonly padding = input(2);
    /**
     * Which sides to bracket, for `bracket`.
     * @group Props
     */
    readonly brackets = input<HighlighterBracket | HighlighterBracket[]>(['left', 'right']);
    /**
     * Animate the reveal when entering the viewport. When false the annotation is always shown.
     * @group Props
     */
    readonly animate = input(true);
    /**
     * Reveal only the first time. When false it hides again after leaving the viewport.
     * @group Props
     */
    readonly once = input(true);

    readonly paths = computed(() => {
        const b = this.brackets();
        return shapePaths(this.action(), Array.isArray(b) ? b : [b]);
    });
    readonly on = signal(false);
    private readonly visible = useVisibility();

    constructor() {
        super();
        effect(() => {
            const show = !this.animate() || this.visible() || prefersReducedMotion();
            untracked(() => {
                if (show) this.on.set(true);
                else if (!this.once()) this.on.set(false);
            });
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
