import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, InjectionToken, input, NgZone, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { FadeDirection, FadePassThrough } from '@openng/optimus-ui/types/fade';
import { FadeEffectStyle } from './style/fadeeffectstyle';

const FADE_INSTANCE = new InjectionToken<Fade>('FADE_INSTANCE');

/**
 * Fades its content in (and optionally slides it) when it enters the viewport.
 * CSS transition driven by one IntersectionObserver. Content is visible when reduced motion is requested.
 * @group Components
 */
@Component({
    selector: 'p-fade',
    standalone: true,
    template: `<div [class]="cx('content')" [pBind]="ptm('content')" [attr.data-direction]="direction()" [style.transform]="customTransform() || null">
        <ng-content />
    </div>`,
    host: { '[class]': "cx('root')", '[style.--fade-duration]': 'duration() || null', '[style.--fade-easing]': 'easing() || null' },
    hostDirectives: [Bind],
    imports: [BindModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [FadeEffectStyle, { provide: FADE_INSTANCE, useExisting: Fade }, { provide: PARENT_INSTANCE, useExisting: Fade }]
})
export class Fade extends BaseComponent<FadePassThrough> {
    componentName = 'Fade';

    $pcFade: Fade | undefined = inject(FADE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(FadeEffectStyle);

    /**
     * Slide origin. Omit for a plain fade.
     * @group Props
     */
    readonly direction = input<FadeDirection | undefined>(undefined);
    /**
     * Animate only the first time the content becomes visible.
     * @group Props
     */
    readonly animateOnce = input(false);
    /**
     * Transition duration as a CSS time. Defaults to the `--p-fade-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);
    /**
     * Transition timing function. Defaults to the `--p-fade-easing` design token.
     * @group Props
     */
    readonly easing = input<string | undefined>(undefined);
    /**
     * Initial CSS transform that replaces the direction offset.
     * @group Props
     */
    readonly customTransform = input<string | undefined>(undefined);
    /**
     * Intersection ratio needed to show the content.
     * @group Props
     */
    readonly threshold = input(0);

    protected readonly shown = signal(false);

    constructor() {
        super();
        const el = this.el.nativeElement;
        const zone = inject(NgZone);
        const destroyRef = inject(DestroyRef);
        afterNextRender(() =>
            zone.runOutsideAngular(() => {
                const io = new IntersectionObserver(
                    ([e]) => {
                        if (e.isIntersecting === this.shown()) return;
                        if (!e.isIntersecting && this.animateOnce()) return;
                        zone.run(() => this.shown.set(e.isIntersecting));
                    },
                    { threshold: this.threshold() }
                );
                io.observe(el);
                destroyRef.onDestroy(() => io.disconnect());
            })
        );
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
