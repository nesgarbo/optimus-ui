import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation, InjectionToken, inject } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { GradientTextPassThrough } from '@openng/optimus-ui/types/gradient-text';
import { GradientTextStyle } from './style/gradienttextstyle';

const GRADIENT_TEXT_INSTANCE = new InjectionToken<GradientText>('GRADIENT_TEXT_INSTANCE');

/**
 * Text filled with a gradient that can slowly flow. Pure CSS, the text stays real text.
 * Use `text` or project content.
 * @group Components
 */
@Component({
    selector: 'p-gradient-text',
    standalone: true,
    imports: [BindModule],
    template: `{{ text() }}<ng-content />`,
    host: { '[class]': "cx('root')", '[style.--gradient-text-fill]': 'fill()', '[style.--gradient-text-duration]': 'duration() + "s"' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [GradientTextStyle, { provide: GRADIENT_TEXT_INSTANCE, useExisting: GradientText }, { provide: PARENT_INSTANCE, useExisting: GradientText }]
})
export class GradientText extends BaseComponent<GradientTextPassThrough> {
    componentName = 'GradientText';

    $pcGradientText: GradientText | undefined = inject(GRADIENT_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(GradientTextStyle);

    /**
     * Text to show. Content projection works too.
     * @group Props
     */
    readonly text = input('');
    /**
     * Gradient colors, any CSS color. The first one repeats at the end for a seamless loop. Defaults to the `--p-gradient-text-colors-first|second|third` design tokens.
     * @group Props
     */
    readonly colors = input<string[] | undefined>(undefined);
    /**
     * Gradient angle in degrees.
     * @group Props
     */
    readonly angle = input(90);
    /**
     * Flow the gradient.
     * @group Props
     */
    readonly animated = input(true);
    /**
     * Seconds per flow cycle.
     * @group Props
     */
    readonly duration = input(6);

    protected readonly fill = computed(() => {
        const c = this.colors()?.length ? this.colors()! : ['var(--gradient-text-first)', 'var(--gradient-text-second)', 'var(--gradient-text-third)'];
        const stops = this.animated() ? [...c, c[0]] : c;
        return `linear-gradient(${this.angle()}deg, ${stops.join(', ')})`;
    });

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
