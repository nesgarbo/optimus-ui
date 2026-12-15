import { ChangeDetectionStrategy, Component, InjectionToken, inject, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useInView } from '@openng/optimus-ui/effects/core';
import type { ShineBorderPassThrough } from '@openng/optimus-ui/types/shine-border';
import { ShineBorderStyle } from './style/shineborderstyle';

const SHINE_BORDER_INSTANCE = new InjectionToken<ShineBorder>('SHINE_BORDER_INSTANCE');

/**
 * An animated shining gradient border. Pure CSS (`@property` + `conic-gradient`),
 * paused while off screen and static for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-shine-border',
    standalone: true,
    imports: [BindModule],
    template: `<ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[attr.data-paused]': 'inView() ? null : ""',
        '[style.--shine-border-from]': 'colorFrom() || null',
        '[style.--shine-border-middle]': 'colorMiddle() || null',
        '[style.--shine-border-to]': 'colorTo() || null',
        '[style.--shine-border-radius]': 'borderRadius() || null',
        '[style.--shine-border-border]': 'borderColor() || null',
        '[style.--shine-border-width]': 'borderWidth() || null',
        '[style.--shine-border-duration]': 'duration() || null'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ShineBorderStyle, { provide: SHINE_BORDER_INSTANCE, useExisting: ShineBorder }, { provide: PARENT_INSTANCE, useExisting: ShineBorder }]
})
export class ShineBorder extends BaseComponent<ShineBorderPassThrough> {
    componentName = 'ShineBorder';

    $pcShineBorder: ShineBorder | undefined = inject(SHINE_BORDER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ShineBorderStyle);

    /**
     * First gradient color, any CSS color. Defaults to the `--p-shine-border-gradient-from` design token.
     * @group Props
     */
    readonly colorFrom = input<string | undefined>(undefined);
    /**
     * Middle gradient color, any CSS color. Defaults to the `--p-shine-border-gradient-middle` design token.
     * @group Props
     */
    readonly colorMiddle = input<string | undefined>(undefined);
    /**
     * Last gradient color, any CSS color. Defaults to the `--p-shine-border-gradient-to` design token.
     * @group Props
     */
    readonly colorTo = input<string | undefined>(undefined);
    /**
     * Corner radius as a CSS length. Defaults to the `--p-shine-border-border-radius` design token.
     * @group Props
     */
    readonly borderRadius = input<string | undefined>(undefined);
    /**
     * Static border color under the shine. Defaults to the `--p-shine-border-border-color` design token.
     * @group Props
     */
    readonly borderColor = input<string | undefined>(undefined);
    /**
     * Border thickness as a CSS length. Defaults to the `--p-shine-border-border-width` design token.
     * @group Props
     */
    readonly borderWidth = input<string | undefined>(undefined);
    /**
     * Duration of one turn as a CSS time. Defaults to the `--p-shine-border-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);
    protected readonly inView = useInView();

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
