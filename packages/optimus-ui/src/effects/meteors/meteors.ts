import { ChangeDetectionStrategy, Component, computed, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useInView } from '@openng/optimus-ui/effects/core';
import type { MeteorsPassThrough } from '@openng/optimus-ui/types/meteors';
import { meteorSpecs } from './meteors.logic';
import { MeteorsStyle } from './style/meteorsstyle';

const METEORS_INSTANCE = new InjectionToken<Meteors>('METEORS_INSTANCE');

/**
 * Falling meteors background. Pure CSS animation, one element per meteor,
 * paused while off screen and hidden for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-meteors',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('field')" [pBind]="ptm('field')" aria-hidden="true">
            @for (m of specs(); track $index) {
                <span [class]="cx('meteor')" [pBind]="ptm('meteor')" [style.left.%]="m.left" [style.animation-delay.s]="m.delay" [style.animation-duration.s]="m.duration"><i [class]="cx('tail')" [pBind]="ptm('tail')"></i></span>
            }
        </div>
        <ng-content />
    `,
    host: { '[class]': "cx('root')", '[attr.data-paused]': 'inView() ? null : ""', '[style.--mt-color]': 'color()', '[style.--mt-angle]': 'angle()', '[style.--mt-distance]': 'distance()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [MeteorsStyle, { provide: METEORS_INSTANCE, useExisting: Meteors }, { provide: PARENT_INSTANCE, useExisting: Meteors }]
})
export class Meteors extends BaseComponent<MeteorsPassThrough> {
    componentName = 'Meteors';

    $pcMeteors: Meteors | undefined = inject(METEORS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(MeteorsStyle);

    /**
     * Number of meteors.
     * @group Props
     */
    readonly count = input(30);
    /**
     * Meteor color. Defaults to the `--p-meteors-meteor-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Travel direction as a CSS angle.
     * @group Props
     */
    readonly angle = input('215deg');
    /**
     * Travel distance as a CSS length.
     * @group Props
     */
    readonly distance = input('500px');
    /**
     * Shortest fall duration in seconds.
     * @group Props
     */
    readonly minDuration = input(2);
    /**
     * Longest fall duration in seconds.
     * @group Props
     */
    readonly maxDuration = input(9);
    protected readonly inView = useInView();
    protected readonly specs = computed(() => meteorSpecs(this.count(), this.minDuration(), this.maxDuration()));

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
