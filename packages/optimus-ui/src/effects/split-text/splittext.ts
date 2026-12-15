import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, untracked, ViewEncapsulation, InjectionToken } from '@angular/core';
import { prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { SplitBy, splitText } from './split-text-logic';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { SplitTextPassThrough } from '@openng/optimus-ui/types/split-text';
import { SplitTextStyle } from './style/splittextstyle';

const SPLIT_TEXT_INSTANCE = new InjectionToken<SplitText>('SPLIT_TEXT_INSTANCE');

/**
 * Reveals text piece by piece (characters, words or lines) when it scrolls into view.
 * Web Animations API, no GSAP. `from` and `to` are keyframes, any animatable CSS property works.
 * @group Components
 */
@Component({
    selector: 'p-split-text',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('sr')" [pBind]="ptm('sr')">{{ text() }}</span>@for (g of groups(); track $index) {<span [class]="cx('group', { line: g.line })" [pBind]="ptm('group')" aria-hidden="true">
                @for (u of g.units; track $index) {<span [class]="cx('unit')" [pBind]="ptm('unit')">{{ u }}</span>}
            </span>@if (!g.line && !$last) {<ng-container>{{ ' ' }}</ng-container>
            }
        }`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [SplitTextStyle, { provide: SPLIT_TEXT_INSTANCE, useExisting: SplitText }, { provide: PARENT_INSTANCE, useExisting: SplitText }]
})
export class SplitText extends BaseComponent<SplitTextPassThrough> {
    componentName = 'SplitText';

    $pcSplitText: SplitText | undefined = inject(SPLIT_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(SplitTextStyle);

    /**
     * Text to split.
     * @group Props
     */
    readonly text = input.required<string>();
    /**
     * Piece size. `lines` splits on newlines.
     * @group Props
     */
    readonly splitBy = input<SplitBy>('chars');
    /**
     * Delay in ms between consecutive pieces.
     * @group Props
     */
    readonly stagger = input(40);
    /**
     * Duration of each piece in ms.
     * @group Props
     */
    readonly duration = input(700);
    /**
     * Any CSS easing, for example `cubic-bezier(0.34, 1.56, 0.64, 1)`.
     * @group Props
     */
    readonly easing = input('cubic-bezier(0.22, 1, 0.36, 1)');
    /**
     * Start keyframe.
     * @group Props
     */
    readonly from = input<Keyframe>({ opacity: 0, transform: 'translateY(20px)' });
    /**
     * End keyframe.
     * @group Props
     */
    readonly to = input<Keyframe>({ opacity: 1, transform: 'translateY(0)' });
    /**
     * Play only the first time. When false it rewinds after leaving the viewport.
     * @group Props
     */
    readonly once = input(true);

    protected readonly groups = computed(() => splitText(this.text(), this.splitBy()));
    private animations: Animation[] = [];
    private played = false;
    private readonly visible = useVisibility(undefined, (v) => {
        if (v) {
            this.played = true;
            this.animations.forEach((a) => a.play());
        } else if (!this.once()) {
            this.played = false;
            this.animations.forEach((a) => ((a.currentTime = 0), a.pause()));
        }
    });

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => this.animations.forEach((a) => a.cancel()));
        afterRenderEffect(() => {
            this.groups();
            const [stagger, duration, easing, from, to] = [this.stagger(), this.duration(), this.easing(), this.from(), this.to()];
            untracked(() => {
                this.animations.forEach((a) => a.cancel());
                const units = Array.from((this.el.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.p-split-text-unit'));
                if (prefersReducedMotion()) return (this.animations = []);
                this.animations = units.map((el, i) => {
                    const a = el.animate([from, to], { duration, delay: i * stagger, easing, fill: 'both' });
                    if (this.visible() || this.played) a.play();
                    else a.pause();
                    return a;
                });
            });
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
