import { ChangeDetectionStrategy, Component, input, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { NeonUnderlinePassThrough } from '@openng/optimus-ui/types/neon-underline';
import { NeonUnderlineStyle } from './style/neonunderlinestyle';

const NEON_UNDERLINE_INSTANCE = new InjectionToken<NeonUnderline>('NEON_UNDERLINE_INSTANCE');

/**
 * Text with a glowing neon underline that fades out at the sides. Pure CSS.
 * @group Components
 */
@Component({
    selector: 'p-neon-underline',
    standalone: true,
    imports: [BindModule],
    template: `{{ text() }}<ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[style.--neon-underline-middle]': 'middleColor()',
        '[style.--neon-underline-side]': 'sideColor()',
        '[style.--neon-underline-width]': 'width()',
        '[style.--neon-underline-thickness]': 'thickness() + "px"'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [NeonUnderlineStyle, { provide: NEON_UNDERLINE_INSTANCE, useExisting: NeonUnderline }, { provide: PARENT_INSTANCE, useExisting: NeonUnderline }]
})
export class NeonUnderline extends BaseComponent<NeonUnderlinePassThrough> {
    componentName = 'NeonUnderline';

    $pcNeonUnderline: NeonUnderline | undefined = inject(NEON_UNDERLINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(NeonUnderlineStyle);

    /**
     * Text to show. Content projection works too.
     * @group Props
     */
    readonly text = input('');
    /**
     * Color at the center of the line, any CSS color. Defaults to the `--p-neon-underline-line-middle` design token.
     * @group Props
     */
    readonly middleColor = input<string | undefined>(undefined);
    /**
     * Color toward the ends of the line, any CSS color. Defaults to the `--p-neon-underline-line-side` design token.
     * @group Props
     */
    readonly sideColor = input<string | undefined>(undefined);
    /**
     * Line width as a CSS length.
     * @group Props
     */
    readonly width = input('100%');
    /**
     * Line thickness in px.
     * @group Props
     */
    readonly thickness = input(2);
    /**
     * Make the glow breathe.
     * @group Props
     */
    readonly pulse = input(false);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
