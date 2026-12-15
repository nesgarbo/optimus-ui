import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, InjectionToken, input, NgZone, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { prefersReducedMotion, useInView } from '@openng/optimus-ui/effects/core';
import type { HaloPassThrough } from '@openng/optimus-ui/types/halo';
import { HaloStyle } from './style/halostyle';

const HALO_INSTANCE = new InjectionToken<Halo>('HALO_INSTANCE');

export type HaloPosition = 'center' | 'top-center' | 'top-left' | 'top-right' | 'bottom-center' | 'bottom-left' | 'bottom-right' | 'left-center' | 'right-center';

/** Build the three-layer halo shadow for a given circle size. */
export function haloShadow(size: number, colors: readonly [string, string, string]): string {
    const a = (size * 60) / 300;
    const b = (size * 80) / 300;
    const c = (size * 120) / 300;
    return `${-a}px ${-a}px ${a}px ${colors[0]}, 0 0 ${b}px ${colors[1]}, ${c}px ${c}px ${c}px ${colors[2]}`;
}

/**
 * A blurred colorful glow that drifts on its own and follows the pointer with easing.
 * The drift is a CSS animation; pointer easing runs on one rAF loop only while it moves.
 * @group Components
 */
@Component({
    selector: 'p-halo',
    standalone: true,
    imports: [BindModule],
    template: `<div [class]="cx('background')" [pBind]="ptm('background')" [attr.data-position]="position()" aria-hidden="true"><div #circle [class]="cx('circle')" [pBind]="ptm('circle')" [class.p-halo-drift]="animate() && inView()"></div></div>
        <ng-content />`,
    host: { '[class]': "cx('root')", '[style.--halo-size]': 'size() + "px"', '[style.--halo-gradient]': 'colors()', '[style.--halo-shadow]': 'shadow()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [HaloStyle, { provide: HALO_INSTANCE, useExisting: Halo }, { provide: PARENT_INSTANCE, useExisting: Halo }]
})
export class Halo extends BaseComponent<HaloPassThrough> {
    componentName = 'Halo';

    $pcHalo: Halo | undefined = inject(HALO_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(HaloStyle);

    /**
     * Where the glow sits inside the host.
     * @group Props
     */
    readonly position = input<HaloPosition>('center');
    /**
     * Drift animation.
     * @group Props
     */
    readonly animate = input(true);
    /**
     * Follow the pointer.
     * @group Props
     */
    readonly interactive = input(true);
    /**
     * Circle diameter in px.
     * @group Props
     */
    readonly size = input(300);
    /**
     * Radial gradient color stops, CSS syntax. Defaults to the `--p-halo-glow-first|second|third` design tokens.
     * @group Props
     */
    readonly colors = input<string | undefined>(undefined);
    /**
     * Three glow shadow colors. Defaults to the `--p-halo-shadow-first|second|third` design tokens.
     * @group Props
     */
    readonly shadowColors = input<[string, string, string] | undefined>(undefined);

    protected readonly inView = useInView();
    protected readonly shadow = computed(() => {
        const c = this.shadowColors();
        return c ? haloShadow(this.size(), c) : null;
    });
    private readonly circle = viewChild.required<ElementRef<HTMLElement>>('circle');

    constructor() {
        super();
        const host = this.el.nativeElement as HTMLElement;
        const zone = inject(NgZone);
        const destroyRef = inject(DestroyRef);
        afterNextRender(() =>
            zone.runOutsideAngular(() => {
                if (prefersReducedMotion()) return;
                const circle = this.circle().nativeElement;
                let tx = 0;
                let ty = 0;
                let x = 0;
                let y = 0;
                let raf = 0;
                const frame = () => {
                    x += (tx - x) * 0.05;
                    y += (ty - y) * 0.05;
                    host.style.setProperty('--halo-x', `${x / 10 + 50}%`);
                    host.style.setProperty('--halo-y', `${y / 10 + 50}%`);
                    circle.style.transform = `translate(${x / 10}px, ${y / 10}px)`;
                    if (Math.abs(x - tx) < 0.05 && Math.abs(y - ty) < 0.05) {
                        raf = 0;
                        if (tx === 0 && ty === 0) {
                            circle.style.transform = '';
                            if (this.animate() && this.inView()) circle.classList.add('p-halo-drift');
                        }
                        return;
                    }
                    raf = requestAnimationFrame(frame);
                };
                const kick = () => raf || (raf = requestAnimationFrame(frame));
                const move = (e: PointerEvent) => {
                    if (!this.interactive()) return;
                    const r = host.getBoundingClientRect();
                    tx = e.clientX - r.left - r.width / 2;
                    ty = e.clientY - r.top - r.height / 2;
                    circle.classList.remove('p-halo-drift');
                    kick();
                };
                const leave = () => {
                    tx = 0;
                    ty = 0;
                    circle.classList.remove('p-halo-drift');
                    kick();
                };
                host.addEventListener('pointermove', move, { passive: true });
                host.addEventListener('pointerleave', leave);
                destroyRef.onDestroy(() => {
                    cancelAnimationFrame(raf);
                    host.removeEventListener('pointermove', move);
                    host.removeEventListener('pointerleave', leave);
                });
            })
        );
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
