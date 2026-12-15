import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, InjectionToken, input, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';

import type { VortexPassThrough } from '@openng/optimus-ui/types/vortex';
import { VortexStyle } from './style/vortexstyle';

const VORTEX_INSTANCE = new InjectionToken<Vortex>('VORTEX_INSTANCE');

let nextId = 0;

/** Normalize a one or two color list to a gradient pair. */
export function gradientPair(colors: readonly string[]): [string, string] {
    if (colors.length < 1 || colors.length > 2) throw new Error('Gradient colors must be an array of one or two strings');
    return [colors[0], colors[1] ?? colors[0]];
}

/**
 * Swirling gradient waves in an SVG, animated with CSS only. Pauses off screen.
 * Project content inside it; it renders above the waves.
 * @group Components
 */
@Component({
    selector: 'p-vortex',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('background')" [pBind]="ptm('background')" aria-hidden="true">
            <svg [class]="cx('svg')" [pBind]="ptm('svg')" [class.p-vortex-animate]="visible()" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1200" preserveAspectRatio="xMidYMid slice">
                <defs>
                    <linearGradient [attr.id]="uid + '-g1'" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" [style.stop-color]="first()?.[0] ?? 'var(--vortex-waves-first-start)'" />
                        <stop offset="100%" [style.stop-color]="first()?.[1] ?? 'var(--vortex-waves-first-end)'" />
                    </linearGradient>
                    <linearGradient [attr.id]="uid + '-g2'" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" [style.stop-color]="second()?.[0] ?? 'var(--vortex-waves-second-start)'" />
                        <stop offset="100%" [style.stop-color]="second()?.[1] ?? 'var(--vortex-waves-second-end)'" />
                    </linearGradient>
                </defs>
                @for (w of waves(); track w.index) {
                    <path [class]="cx('wave')" [pBind]="ptm('wave')" [attr.d]="w.path" [attr.stroke]="'url(#' + uid + (w.index % 2 === 0 ? '-g2)' : '-g1)')" [style.animation-delay]="w.delay" />
                }
            </svg>
        </div>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>
    `,
    host: { '[class]': "cx('root')", '[style.--vortex-animation-duration]': 'animationDuration()', '[style.--vortex-waves-blur]': 'vortexBlur()', '[style.--vortex-waves-stroke]': 'strokeWidth()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [VortexStyle, { provide: VORTEX_INSTANCE, useExisting: Vortex }, { provide: PARENT_INSTANCE, useExisting: Vortex }]
})
export class Vortex extends BaseComponent<VortexPassThrough> {
    componentName = 'Vortex';

    $pcVortex: Vortex | undefined = inject(VORTEX_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(VortexStyle);

    /**
     * Duration of one wave rotation as a CSS time. Defaults to the `--p-vortex-animation-duration` design token.
     * @group Props
     */
    readonly animationDuration = input<string | undefined>(undefined);
    /**
     * Blur of the waves as a CSS length. Defaults to the `--p-vortex-waves-blur` design token.
     * @group Props
     */
    readonly vortexBlur = input<string | undefined>(undefined);
    /**
     * Stroke width of the waves as a CSS length. Defaults to the `--p-vortex-waves-stroke` design token.
     * @group Props
     */
    readonly strokeWidth = input<string | undefined>(undefined);
    /**
     * One or two CSS colors of the first gradient. Defaults to the `--p-vortex-waves-first-start|end` design tokens.
     * @group Props
     */
    readonly firstGradientColors = input<string[] | undefined>(undefined);
    /**
     * One or two CSS colors of the second gradient. Defaults to the `--p-vortex-waves-second-start|end` design tokens.
     * @group Props
     */
    readonly secondGradientColors = input<string[] | undefined>(undefined);
    /**
     * Number of waves.
     * @group Props
     */
    readonly waveAmount = input(24);

    protected readonly uid = `p-vortex-${nextId++}`;
    protected readonly visible = signal(false);
    protected readonly first = computed(() => {
        const colors = this.firstGradientColors();
        return colors ? gradientPair(colors) : undefined;
    });
    protected readonly second = computed(() => {
        const colors = this.secondGradientColors();
        return colors ? gradientPair(colors) : undefined;
    });
    protected readonly waves = computed(() => {
        const n = Math.max(1, Math.floor(this.waveAmount()));
        return Array.from({ length: n }, (_, i) => {
            const index = i + 1;
            const c = 100 + index * 20;
            return { index, path: `M0 600 C${c} ${c / 2} ${2000 - c} ${1200 - c / 2} 2000 600`, delay: `calc(-1 * var(--vortex-animation-duration) / ${n} * ${i} * 0.5)` };
        });
    });

    constructor() {
        super();
        const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof IntersectionObserver === 'undefined') return;
            const io = new IntersectionObserver(([e]) => this.visible.set(!!e?.isIntersecting));
            io.observe(el);
            destroyRef.onDestroy(() => io.disconnect());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
