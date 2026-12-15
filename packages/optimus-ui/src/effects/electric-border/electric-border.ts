import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, NgZone, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { prefersReducedMotion, useInView } from '@openng/optimus-ui/effects/core';
import type { ElectricBorderPassThrough } from '@openng/optimus-ui/types/electric-border';
import { ElectricBorderStyle } from './style/electricborderstyle';

const ELECTRIC_BORDER_INSTANCE = new InjectionToken<ElectricBorder>('ELECTRIC_BORDER_INSTANCE');

let nextId = 0;

/**
 * A crackling electric border. An SVG turbulence displacement filter (SMIL animated, no JS loop)
 * distorts the border layers. SMIL is paused while off screen and for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-electric-border',
    standalone: true,
    template: `
        <svg #svg [class]="cx('svg')" [pBind]="ptm('svg')" aria-hidden="true" focusable="false">
            <defs>
                <filter [attr.id]="filterId" color-interpolation-filters="sRGB" x="-200%" y="-200%" width="500%" height="500%">
                    <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="10" result="noise1" seed="1" />
                    <feOffset in="noise1" dx="0" dy="0" result="o1"><animate attributeName="dy" [attr.values]="size().h + '; 0'" [attr.dur]="dur()" repeatCount="indefinite" calcMode="linear" /></feOffset>
                    <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="10" result="noise2" seed="1" />
                    <feOffset in="noise2" dx="0" dy="0" result="o2"><animate attributeName="dy" [attr.values]="'0; -' + size().h" [attr.dur]="dur()" repeatCount="indefinite" calcMode="linear" /></feOffset>
                    <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="10" result="noise3" seed="2" />
                    <feOffset in="noise3" dx="0" dy="0" result="o3"><animate attributeName="dx" [attr.values]="size().w + '; 0'" [attr.dur]="dur()" repeatCount="indefinite" calcMode="linear" /></feOffset>
                    <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="10" result="noise4" seed="2" />
                    <feOffset in="noise4" dx="0" dy="0" result="o4"><animate attributeName="dx" [attr.values]="'0; -' + size().w" [attr.dur]="dur()" repeatCount="indefinite" calcMode="linear" /></feOffset>
                    <feComposite in="o1" in2="o2" result="part1" />
                    <feComposite in="o3" in2="o4" result="part2" />
                    <feBlend in="part1" in2="part2" mode="color-dodge" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" [attr.scale]="30 * chaos()" xChannelSelector="R" yChannelSelector="B" />
                </filter>
            </defs>
        </svg>
        <div [class]="cx('layers')" [pBind]="ptm('layers')" aria-hidden="true">
            <div [class]="cx('stroke')" [pBind]="ptm('stroke')" [style.filter]="'url(#' + filterId + ')'"></div>
            <div [class]="cx('glowInner')" [pBind]="ptm('glowInner')"></div>
            <div [class]="cx('glowOuter')" [pBind]="ptm('glowOuter')"></div>
            <div [class]="cx('backgroundGlow')" [pBind]="ptm('backgroundGlow')"></div>
        </div>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>
    `,
    host: { '[class]': "cx('root')", '[style.--electric-border-color]': 'color() || null', '[style.--electric-border-width]': 'thickness() == null ? null : thickness() + "px"' },
    hostDirectives: [Bind],
    imports: [BindModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ElectricBorderStyle, { provide: ELECTRIC_BORDER_INSTANCE, useExisting: ElectricBorder }, { provide: PARENT_INSTANCE, useExisting: ElectricBorder }]
})
export class ElectricBorder extends BaseComponent<ElectricBorderPassThrough> {
    componentName = 'ElectricBorder';

    $pcElectricBorder: ElectricBorder | undefined = inject(ELECTRIC_BORDER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ElectricBorderStyle);

    /**
     * Border and glow color, any CSS color. Defaults to the `--p-electric-border-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Animation speed multiplier.
     * @group Props
     */
    readonly speed = input(1);
    /**
     * Distortion strength multiplier.
     * @group Props
     */
    readonly chaos = input(1);
    /**
     * Border width in px. Defaults to the `--p-electric-border-border-width` design token.
     * @group Props
     */
    readonly thickness = input<number | undefined>(undefined);

    protected readonly filterId = `p-eb-filter-${nextId++}`;
    protected readonly size = signal({ w: 400, h: 300 });
    protected readonly inView = useInView();
    protected dur(): string {
        return `${6 / Math.max(0.01, this.speed())}s`;
    }
    private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');

    constructor() {
        super();
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const zone = inject(NgZone);
        const destroyRef = inject(DestroyRef);
        let ready = false;
        afterNextRender(() => {
            ready = true;
            this.sync();
            zone.runOutsideAngular(() => {
                const ro = new ResizeObserver(() => {
                    const w = Math.round(host.clientWidth) || 1;
                    const h = Math.round(host.clientHeight) || 1;
                    if (w !== this.size().w || h !== this.size().h) zone.run(() => this.size.set({ w, h }));
                });
                ro.observe(host);
                destroyRef.onDestroy(() => ro.disconnect());
            });
        });
        effect(() => {
            this.inView();
            if (ready) this.sync();
        });
    }

    private sync(): void {
        const svg = this.svg().nativeElement;
        if (this.inView() && !prefersReducedMotion()) svg.unpauseAnimations?.();
        else svg.pauseAnimations?.();
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
