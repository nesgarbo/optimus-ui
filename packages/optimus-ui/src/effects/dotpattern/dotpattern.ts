import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { DotpatternPassThrough } from '@openng/optimus-ui/types/dotpattern';
import { DotpatternStyle } from './style/dotpatternstyle';

const DOTPATTERN_INSTANCE = new InjectionToken<Dotpattern>('DOTPATTERN_INSTANCE');

/**
 * Dotted background with a radial fade. Pure CSS, no DOM nodes per dot.
 * @group Components
 */
@Component({
    selector: 'p-dotpattern',
    standalone: true,
    imports: [BindModule],
    template: `<div [class]="cx('pattern')" [pBind]="ptm('pattern')" aria-hidden="true"></div>
        <ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[style.--dp-color]': 'color()',
        '[style.--dp-gap]': 'gap() == null ? null : gap() + "px"',
        '[style.--dp-radius]': 'radius() == null ? null : radius() + "px"',
        '[style.--dp-fade]': 'fadeRadius()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DotpatternStyle, { provide: DOTPATTERN_INSTANCE, useExisting: Dotpattern }, { provide: PARENT_INSTANCE, useExisting: Dotpattern }]
})
export class Dotpattern extends BaseComponent<DotpatternPassThrough> {
    componentName = 'Dotpattern';

    $pcDotpattern: Dotpattern | undefined = inject(DOTPATTERN_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(DotpatternStyle);

    /**
     * Dot color. Defaults to the `--p-dotpattern-dot-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Distance between dots in px. Defaults to the `--p-dotpattern-dot-gap` design token.
     * @group Props
     */
    readonly gap = input<number | undefined>(undefined);
    /**
     * Dot radius in px. Defaults to the `--p-dotpattern-dot-radius` design token.
     * @group Props
     */
    readonly radius = input<number | undefined>(undefined);
    /**
     * Radius of the central area where dots are visible, as a CSS length. Defaults to the `--p-dotpattern-fade-radius` design token.
     * @group Props
     */
    readonly fadeRadius = input<string | undefined>(undefined);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
