import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, InjectionToken, input, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';

import type { FloodlightPassThrough } from '@openng/optimus-ui/types/floodlight';
import { FloodlightStyle } from './style/floodlightstyle';

const FLOODLIGHT_INSTANCE = new InjectionToken<Floodlight>('FLOODLIGHT_INSTANCE');

/**
 * Two angled stage-light beams that sweep in from the top corners. Pure CSS, the only script is
 * an IntersectionObserver that starts the sweep when the element scrolls into view.
 * Project content inside it; the beams render above it and never take pointer events.
 * @group Components
 */
@Component({
    selector: 'p-floodlight',
    standalone: true,
    imports: [BindModule],
    template: `
        <ng-content />
        @for (side of sides; track side) {
            <div [class]="cx('side') + ' p-floodlight-' + side" [pBind]="ptm('side')" [class.p-floodlight-static]="!animate()" [class.p-floodlight-play]="play()" aria-hidden="true">
                <div [class]="cx('beam') + ' p-floodlight-main'" [pBind]="ptm('beam')"></div>
                <div [class]="cx('beam') + ' p-floodlight-small1'" [pBind]="ptm('beam')"></div>
                <div [class]="cx('beam') + ' p-floodlight-small2'" [pBind]="ptm('beam')"></div>
            </div>
        }
    `,
    host: {
        '[class]': "cx('root')",
        '[style.--floodlight-beams-first]': 'gradientFirst()',
        '[style.--floodlight-beams-second]': 'gradientSecond()',
        '[style.--floodlight-beams-third]': 'gradientThird()',
        '[style.--floodlight-animation-duration]': 'duration()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [FloodlightStyle, { provide: FLOODLIGHT_INSTANCE, useExisting: Floodlight }, { provide: PARENT_INSTANCE, useExisting: Floodlight }]
})
export class Floodlight extends BaseComponent<FloodlightPassThrough> {
    componentName = 'Floodlight';

    $pcFloodlight: Floodlight | undefined = inject(FLOODLIGHT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(FloodlightStyle);

    /**
     * Sweep the beams in. When false they are shown in place.
     * @group Props
     */
    readonly animate = input(true);
    /**
     * Keep the beams after the first sweep instead of replaying when scrolled back into view.
     * @group Props
     */
    readonly animateOnlyOnce = input(false);
    /**
     * CSS background of the main beam, usually a gradient. Defaults to the `--p-floodlight-beams-first` design token.
     * @group Props
     */
    readonly gradientFirst = input<string | undefined>(undefined);
    /**
     * CSS background of the first small beam. Defaults to the `--p-floodlight-beams-second` design token.
     * @group Props
     */
    readonly gradientSecond = input<string | undefined>(undefined);
    /**
     * CSS background of the second small beam. Defaults to the `--p-floodlight-beams-third` design token.
     * @group Props
     */
    readonly gradientThird = input<string | undefined>(undefined);
    /**
     * Sweep duration as a CSS time, for example `2s`. Defaults to the `--p-floodlight-animation-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);

    protected readonly sides = ['left', 'right'];
    private readonly visible = signal(false);
    private readonly played = signal(false);
    protected readonly play = computed(() => this.animate() && (this.visible() || (this.animateOnlyOnce() && this.played())));

    constructor() {
        super();
        const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof IntersectionObserver === 'undefined') return;
            const io = new IntersectionObserver(([e]) => {
                this.visible.set(!!e?.isIntersecting);
                if (e?.isIntersecting) this.played.set(true);
            });
            io.observe(el);
            destroyRef.onDestroy(() => io.disconnect());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
