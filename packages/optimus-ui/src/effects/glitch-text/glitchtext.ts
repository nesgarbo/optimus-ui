import { ChangeDetectionStrategy, Component, input, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { useVisibility } from '@openng/optimus-ui/effects/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { GlitchTextPassThrough } from '@openng/optimus-ui/types/glitch-text';
import { GlitchTextStyle } from './style/glitchtextstyle';

const GLITCH_TEXT_INSTANCE = new InjectionToken<GlitchText>('GLITCH_TEXT_INSTANCE');

/**
 * Glitching text made of two clipped copies that jitter in opposite directions. Pure CSS, paused off screen.
 * @group Components
 */
@Component({
    selector: 'p-glitch-text',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('base')" [pBind]="ptm('base')">{{ text() }}<ng-content /></span><span [class]="cx('layerFirst')" [pBind]="ptm('layerFirst')" aria-hidden="true">{{ text() }}</span
        ><span [class]="cx('layerSecond')" [pBind]="ptm('layerSecond')" aria-hidden="true">{{ text() }}</span>`,
    host: {
        '[class]': "cx('root')",
        '[style.--glitch-text-a-duration]': 'speed() * 3 + "s"',
        '[style.--glitch-text-b-duration]': 'speed() * 2 + "s"',
        '[style.--glitch-text-first-shadow]': 'shadows() ? firstShadow() : "none"',
        '[style.--glitch-text-second-shadow]': 'shadows() ? secondShadow() : "none"',
        '[style.--glitch-text-background]': 'backgroundColor()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [GlitchTextStyle, { provide: GLITCH_TEXT_INSTANCE, useExisting: GlitchText }, { provide: PARENT_INSTANCE, useExisting: GlitchText }]
})
export class GlitchText extends BaseComponent<GlitchTextPassThrough> {
    componentName = 'GlitchText';

    $pcGlitchText: GlitchText | undefined = inject(GLITCH_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(GlitchTextStyle);

    /**
     * Text to show. Content projection works too.
     * @group Props
     */
    readonly text = input('');
    /**
     * Time multiplier: larger is slower.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Draw the colored offset shadows.
     * @group Props
     */
    readonly shadows = input(true);
    /**
     * CSS text-shadow of the first layer. Defaults to the `--p-glitch-text-shadows-first` design token.
     * @group Props
     */
    readonly firstShadow = input<string | undefined>(undefined);
    /**
     * CSS text-shadow of the second layer. Defaults to the `--p-glitch-text-shadows-second` design token.
     * @group Props
     */
    readonly secondShadow = input<string | undefined>(undefined);
    /**
     * Solid color behind the glitch layers, any CSS color. Defaults to the `--p-glitch-text-layers-background` design token (the content background). Match the surface the text sits on.
     * @group Props
     */
    readonly backgroundColor = input<string | undefined>(undefined);

    readonly visible = useVisibility();

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
