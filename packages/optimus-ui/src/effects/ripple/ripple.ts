import { ChangeDetectionStrategy, Component, computed, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useInView } from '@openng/optimus-ui/effects/core';
import type { RippleEffectPassThrough } from '@openng/optimus-ui/types/rippleeffect';
import { RippleEffectStyle } from './style/rippleeffectstyle';

const RIPPLEEFFECT_INSTANCE = new InjectionToken<RippleEffect>('RIPPLEEFFECT_INSTANCE');

/**
 * Concentric pulsing circles. Pure CSS, paused while off screen and static for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-ripple',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('rings')" [pBind]="ptm('rings')" aria-hidden="true">
            @for (r of rings(); track r.index) {
                <div [class]="cx('ring')" [pBind]="ptm('ring')" [style.width.px]="r.size" [style.height.px]="r.size" [style.opacity]="r.opacity" [style.animation-delay.s]="r.delay"></div>
            }
        </div>
        <ng-content />
    `,
    host: {
        '[class]': "cx('root')",
        '[attr.data-paused]': 'inView() ? null : ""',
        '[style.--rp-color]': 'color()',
        '[style.--rp-border]': 'borderColor()',
        '[style.--rp-duration]': 'duration()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [RippleEffectStyle, { provide: RIPPLEEFFECT_INSTANCE, useExisting: RippleEffect }, { provide: PARENT_INSTANCE, useExisting: RippleEffect }]
})
export class RippleEffect extends BaseComponent<RippleEffectPassThrough> {
    componentName = 'RippleEffect';

    $pcRippleEffect: RippleEffect | undefined = inject(RIPPLEEFFECT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(RippleEffectStyle);

    /**
     * Number of rings.
     * @group Props
     */
    readonly count = input(8);
    /**
     * Diameter of the innermost ring in px.
     * @group Props
     */
    readonly baseSize = input(210);
    /**
     * Diameter growth between rings in px.
     * @group Props
     */
    readonly step = input(70);
    /**
     * Ring fill color. Defaults to the `--p-rippleeffect-ring-background` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Ring border color. Defaults to the `--p-rippleeffect-ring-border` design token.
     * @group Props
     */
    readonly borderColor = input<string | undefined>(undefined);
    /**
     * Pulse duration as a CSS time. Defaults to the `--p-rippleeffect-ring-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);
    protected readonly inView = useInView();
    protected readonly rings = computed(() => {
        const n = Math.max(0, Math.floor(this.count()));
        return Array.from({ length: n }, (_, i) => ({ index: i, size: this.baseSize() + i * this.step(), opacity: 0.24 * (1 - i / n), delay: i * 0.06 }));
    });

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
