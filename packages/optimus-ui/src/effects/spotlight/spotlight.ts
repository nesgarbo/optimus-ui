import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, InjectionToken, input, NgZone, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { SpotlightPassThrough } from '@openng/optimus-ui/types/spotlight';
import { SpotlightStyle } from './style/spotlightstyle';

const SPOTLIGHT_INSTANCE = new InjectionToken<Spotlight>('SPOTLIGHT_INSTANCE');

/**
 * A soft spotlight beam in the top-left corner that eases in when the host scrolls into view.
 * Pure CSS gradient, no SVG blur filter. Shown statically for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-spotlight',
    standalone: true,
    imports: [BindModule],
    template: `<ng-content />
        <div [class]="cx('light')" [pBind]="ptm('light')" [class.p-spotlight-animate]="animated()" [class.p-spotlight-in]="seen()" aria-hidden="true"></div>`,
    host: { '[class]': "cx('root')", '[style.--sl-color]': 'color()', '[style.--sl-opacity]': 'opacity()', '[style.--sl-duration]': 'duration()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [SpotlightStyle, { provide: SPOTLIGHT_INSTANCE, useExisting: Spotlight }, { provide: PARENT_INSTANCE, useExisting: Spotlight }]
})
export class Spotlight extends BaseComponent<SpotlightPassThrough> {
    componentName = 'Spotlight';

    $pcSpotlight: Spotlight | undefined = inject(SPOTLIGHT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(SpotlightStyle);

    /**
     * Light color. Defaults to the `--p-spotlight-light-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Peak opacity, 0 to 1. Defaults to the `--p-spotlight-light-opacity` design token.
     * @group Props
     */
    readonly opacity = input<number | undefined>(undefined);
    /**
     * Play the entrance animation the first time the host is visible.
     * @group Props
     */
    readonly animated = input(true);
    /**
     * Entrance duration as a CSS time. Defaults to the `--p-spotlight-light-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);

    protected readonly seen = signal(false);

    constructor() {
        super();
        const el = this.el.nativeElement as HTMLElement;
        const zone = inject(NgZone);
        const destroyRef = inject(DestroyRef);
        afterNextRender(() =>
            zone.runOutsideAngular(() => {
                const io = new IntersectionObserver(([e]) => {
                    if (!e.isIntersecting) return;
                    zone.run(() => this.seen.set(true));
                    io.disconnect();
                });
                io.observe(el);
                destroyRef.onDestroy(() => io.disconnect());
            })
        );
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
