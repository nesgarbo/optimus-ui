import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { useVisibility } from '@openng/optimus-ui/effects/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { CircularTextPassThrough } from '@openng/optimus-ui/types/circular-text';
import { CircularTextStyle } from './style/circulartextstyle';

const CIRCULAR_TEXT_INSTANCE = new InjectionToken<CircularText>('CIRCULAR_TEXT_INSTANCE');

/**
 * Text laid out on a circle that slowly spins. CSS transforms only, paused off screen.
 * @group Components
 */
@Component({
    selector: 'p-circular-text',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('sr')" [pBind]="ptm('sr')">{{ ariaLabel() ?? text() }}</span
        ><span [class]="cx('ring')" [pBind]="ptm('ring')" aria-hidden="true">
            @for (c of letters(); track $index) {<span [class]="cx('letter')" [pBind]="ptm('letter')" [style.transform]="'translateX(-50%) rotate(' + $index * step() + 'deg)'">{{ c === ' ' ? ' ' : c }}</span>}
        </span>`,
    host: {
        '[class]': "cx('root')",
        '[style.--circular-text-size]': 'size()',
        '[style.--circular-text-duration]': 'spinDuration() + "s"'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [CircularTextStyle, { provide: CIRCULAR_TEXT_INSTANCE, useExisting: CircularText }, { provide: PARENT_INSTANCE, useExisting: CircularText }]
})
export class CircularText extends BaseComponent<CircularTextPassThrough> {
    componentName = 'CircularText';

    $pcCircularText: CircularText | undefined = inject(CIRCULAR_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(CircularTextStyle);

    /**
     * Text to place on the circle. Add a trailing separator such as " • " for a smooth loop.
     * @group Props
     */
    readonly text = input.required<string>();
    /**
     * Seconds per full turn.
     * @group Props
     */
    readonly spinDuration = input(20);
    /**
     * Circle diameter as a CSS length.
     * @group Props
     */
    readonly size = input('10rem');
    /**
     * Text read by screen readers instead of `text`. Useful when `text` has decorative separators.
     * @group Props
     */
    readonly ariaLabel = input<string | undefined>(undefined);
    /**
     * Spin direction.
     * @group Props
     */
    readonly direction = input<'clockwise' | 'counterclockwise'>('clockwise');

    protected readonly letters = computed(() => Array.from(this.text()));
    protected readonly step = computed(() => 360 / Math.max(this.letters().length, 1));
    readonly visible = useVisibility();

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
