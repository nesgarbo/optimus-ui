import { ChangeDetectionStrategy, Component, InjectionToken, inject, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useInView } from '@openng/optimus-ui/effects/core';
import type { BorderBeamPassThrough } from '@openng/optimus-ui/types/border-beam';
import { BorderBeamStyle } from './style/borderbeamstyle';

const BORDER_BEAM_INSTANCE = new InjectionToken<BorderBeam>('BORDER_BEAM_INSTANCE');

/**
 * A light beam that travels around the border of its content. Pure CSS (`offset-path`),
 * paused while off screen and disabled for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-border-beam',
    standalone: true,
    imports: [BindModule],
    template: `<div [class]="cx('border')" [pBind]="ptm('border')" aria-hidden="true"></div>
        <ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[attr.data-paused]': 'inView() ? null : ""',
        '[style.--border-beam-from]': 'colorFrom() || null',
        '[style.--border-beam-to]': 'colorTo() || null',
        '[style.--border-beam-radius]': 'borderRadius() || null',
        '[style.--border-beam-border]': 'borderColor() || null',
        '[style.--border-beam-duration]': 'duration() || null',
        '[style.--border-beam-size]': 'beamSize() || null'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [BorderBeamStyle, { provide: BORDER_BEAM_INSTANCE, useExisting: BorderBeam }, { provide: PARENT_INSTANCE, useExisting: BorderBeam }]
})
export class BorderBeam extends BaseComponent<BorderBeamPassThrough> {
    componentName = 'BorderBeam';

    $pcBorderBeam: BorderBeam | undefined = inject(BORDER_BEAM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(BorderBeamStyle);

    /**
     * Beam gradient start color, any CSS color. Defaults to the `--p-border-beam-gradient-from` design token.
     * @group Props
     */
    readonly colorFrom = input<string | undefined>(undefined);
    /**
     * Beam gradient end color, any CSS color. Defaults to the `--p-border-beam-gradient-to` design token.
     * @group Props
     */
    readonly colorTo = input<string | undefined>(undefined);
    /**
     * Corner radius as a CSS length. Defaults to the `--p-border-beam-border-radius` design token.
     * @group Props
     */
    readonly borderRadius = input<string | undefined>(undefined);
    /**
     * Static border color under the beam. Defaults to the `--p-border-beam-border-color` design token.
     * @group Props
     */
    readonly borderColor = input<string | undefined>(undefined);
    /**
     * Duration of one lap as a CSS time. Defaults to the `--p-border-beam-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);
    /**
     * Size of the beam box as a CSS length. Defaults to the `--p-border-beam-size` design token.
     * @group Props
     */
    readonly beamSize = input<string | undefined>(undefined);
    protected readonly inView = useInView();

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
