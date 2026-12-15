import { ChangeDetectionStrategy, Component, input, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { ShinyTextPassThrough } from '@openng/optimus-ui/types/shiny-text';
import { ShinyTextStyle } from './style/shinytextstyle';

const SHINY_TEXT_INSTANCE = new InjectionToken<ShinyText>('SHINY_TEXT_INSTANCE');

/**
 * Text with a light sweep passing over it. Pure CSS (background-position), real text kept.
 * @group Components
 */
@Component({
    selector: 'p-shiny-text',
    standalone: true,
    imports: [BindModule],
    template: `{{ text() }}<ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[style.--shiny-text-color]': 'textColor()',
        '[style.--shiny-text-shimmer]': 'shimmerColor()',
        '[style.--shiny-text-width]': 'shimmerWidth() + "%"',
        '[style.--shiny-text-duration]': 'duration() + "s"'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ShinyTextStyle, { provide: SHINY_TEXT_INSTANCE, useExisting: ShinyText }, { provide: PARENT_INSTANCE, useExisting: ShinyText }]
})
export class ShinyText extends BaseComponent<ShinyTextPassThrough> {
    componentName = 'ShinyText';

    $pcShinyText: ShinyText | undefined = inject(SHINY_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ShinyTextStyle);

    /**
     * Text to show. Content projection works too.
     * @group Props
     */
    readonly text = input('');
    /**
     * Base text color, any CSS color. Defaults to the `--p-shiny-text-color` design token.
     * @group Props
     */
    readonly textColor = input<string | undefined>(undefined);
    /**
     * Color of the sweeping light, any CSS color. Defaults to the `--p-shiny-text-shimmer-color` design token.
     * @group Props
     */
    readonly shimmerColor = input<string | undefined>(undefined);
    /**
     * Width of the light band, in percent of the text.
     * @group Props
     */
    readonly shimmerWidth = input(20);
    /**
     * Seconds per sweep.
     * @group Props
     */
    readonly duration = input(3);
    /**
     * Stop the sweep.
     * @group Props
     */
    readonly disabled = input(false);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
