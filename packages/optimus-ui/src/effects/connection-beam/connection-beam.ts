import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, InjectionToken, input, NgZone, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { prefersReducedMotion, useInView } from '@openng/optimus-ui/effects/core';
import type { ConnectionBeamPassThrough } from '@openng/optimus-ui/types/connection-beam';
import { BeamGeometry, beamGradient, beamPath } from './connection-beam.logic';
import { ConnectionBeamStyle } from './style/connectionbeamstyle';

const CONNECTION_BEAM_INSTANCE = new InjectionToken<ConnectionBeam>('CONNECTION_BEAM_INSTANCE');

export type BeamTarget = HTMLElement | ElementRef<HTMLElement> | null | undefined;

const el = (t: BeamTarget): HTMLElement | null => (t instanceof ElementRef ? t.nativeElement : (t ?? null));

let nextId = 0;

/**
 * An animated beam of light travelling along a path between two elements inside the host.
 * SVG with a SMIL-animated gradient (no JS loop). Geometry is re-measured with a ResizeObserver.
 * @group Components
 */
@Component({
    selector: 'p-connection-beam',
    standalone: true,
    template: `
        <svg #svg [class]="cx('svg')" [pBind]="ptm('svg')" fill="none" aria-hidden="true" [attr.width]="geo().width" [attr.height]="geo().height" [attr.viewBox]="'0 0 ' + geo().width + ' ' + geo().height">
            <path [class]="cx('path')" [pBind]="ptm('path')" [attr.d]="geo().path" [attr.stroke-width]="pathWidth()" stroke-linecap="round" />
            <path [class]="cx('beam')" [pBind]="ptm('beam')" [attr.d]="geo().path" [attr.stroke-width]="pathWidth()" [attr.stroke]="'url(#' + id + ')'" stroke-linecap="round" />
            <defs>
                <linearGradient [attr.id]="id" gradientUnits="userSpaceOnUse" [attr.x1]="first(grad().x1)" [attr.x2]="first(grad().x2)" [attr.y1]="first(grad().y1)" [attr.y2]="first(grad().y2)">
                    <animate attributeName="x1" [attr.values]="grad().x1" [attr.dur]="duration() + 's'" [attr.begin]="delay() + 's'" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.16 1 0.3 1" />
                    <animate attributeName="x2" [attr.values]="grad().x2" [attr.dur]="duration() + 's'" [attr.begin]="delay() + 's'" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.16 1 0.3 1" />
                    <animate attributeName="y1" [attr.values]="grad().y1" [attr.dur]="duration() + 's'" [attr.begin]="delay() + 's'" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.16 1 0.3 1" />
                    <animate attributeName="y2" [attr.values]="grad().y2" [attr.dur]="duration() + 's'" [attr.begin]="delay() + 's'" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.16 1 0.3 1" />
                    <stop style="stop-color: var(--connection-beam-start)" stop-opacity="0" />
                    <stop style="stop-color: var(--connection-beam-start)" />
                    <stop offset="32.5%" style="stop-color: var(--connection-beam-stop)" />
                    <stop offset="100%" style="stop-color: var(--connection-beam-stop)" stop-opacity="0" />
                </linearGradient>
            </defs>
        </svg>
        <ng-content />
    `,
    host: {
        '[class]': "cx('root')",
        '[style.--connection-beam-path-color]': 'pathColor() || null',
        '[style.--connection-beam-path-opacity]': 'pathOpacity() ?? null',
        '[style.--connection-beam-start]': 'gradientStartColor() || null',
        '[style.--connection-beam-stop]': 'gradientStopColor() || null'
    },
    hostDirectives: [Bind],
    imports: [BindModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [ConnectionBeamStyle, { provide: CONNECTION_BEAM_INSTANCE, useExisting: ConnectionBeam }, { provide: PARENT_INSTANCE, useExisting: ConnectionBeam }]
})
export class ConnectionBeam extends BaseComponent<ConnectionBeamPassThrough> {
    componentName = 'ConnectionBeam';

    $pcConnectionBeam: ConnectionBeam | undefined = inject(CONNECTION_BEAM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(ConnectionBeamStyle);

    /**
     * Element the beam starts at (element or ElementRef, normally a template reference).
     * @group Props
     */
    readonly from = input<BeamTarget>(undefined);
    /**
     * Element the beam ends at.
     * @group Props
     */
    readonly to = input<BeamTarget>(undefined);
    /**
     * Curve bend in px, 0 for a straight line.
     * @group Props
     */
    readonly curvature = input(0);
    /**
     * Travel from `to` toward `from`.
     * @group Props
     */
    readonly reverse = input(false);
    /**
     * Color of the static path, any CSS color. Defaults to the `--p-connection-beam-path-color` design token.
     * @group Props
     */
    readonly pathColor = input<string | undefined>(undefined);
    /**
     * Width of the paths in px.
     * @group Props
     */
    readonly pathWidth = input(2);
    /**
     * Opacity of the static path, 0 to 1. Defaults to the `--p-connection-beam-path-opacity` design token.
     * @group Props
     */
    readonly pathOpacity = input<number | undefined>(undefined);
    /**
     * Gradient start color, any CSS color. Defaults to the `--p-connection-beam-gradient-start` design token.
     * @group Props
     */
    readonly gradientStartColor = input<string | undefined>(undefined);
    /**
     * Gradient end color, any CSS color. Defaults to the `--p-connection-beam-gradient-stop` design token.
     * @group Props
     */
    readonly gradientStopColor = input<string | undefined>(undefined);
    /**
     * Start delay in seconds.
     * @group Props
     */
    readonly delay = input(0);
    /**
     * Duration of one pass in seconds.
     * @group Props
     */
    readonly duration = input(5);
    /**
     * Horizontal offset of the start point in px.
     * @group Props
     */
    readonly startXOffset = input(0);
    /**
     * Vertical offset of the start point in px.
     * @group Props
     */
    readonly startYOffset = input(0);
    /**
     * Horizontal offset of the end point in px.
     * @group Props
     */
    readonly endXOffset = input(0);
    /**
     * Vertical offset of the end point in px.
     * @group Props
     */
    readonly endYOffset = input(0);

    protected readonly id = `p-cb-${nextId++}`;
    protected readonly inView = useInView();
    private readonly measured = signal<{ width: number; height: number; sx: number; sy: number; ex: number; ey: number }>({ width: 0, height: 0, sx: 0, sy: 0, ex: 0, ey: 0 });
    protected readonly geo = computed<BeamGeometry>(() => {
        const m = this.measured();
        const { path, vertical } = beamPath(m.sx + this.startXOffset(), m.sy + this.startYOffset(), m.ex + this.endXOffset(), m.ey + this.endYOffset(), this.curvature());
        return { width: m.width, height: m.height, path, vertical };
    });
    protected readonly grad = computed(() => beamGradient(this.geo().vertical, this.reverse()));
    protected first = (v: string) => v.split(';')[0];
    private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');

    constructor() {
        super();
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const zone = inject(NgZone);
        const destroyRef = inject(DestroyRef);
        let ro: ResizeObserver | undefined;
        let ready = false;
        const measure = () => {
            const a = el(this.from());
            const b = el(this.to());
            if (!a || !b) return;
            const c = host.getBoundingClientRect();
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            const next = { width: c.width, height: c.height, sx: ra.left - c.left + ra.width / 2, sy: ra.top - c.top + ra.height / 2, ex: rb.left - c.left + rb.width / 2, ey: rb.top - c.top + rb.height / 2 };
            const p = this.measured();
            if (Object.keys(next).some((k) => Math.abs((next as any)[k] - (p as any)[k]) > 0.5)) zone.run(() => this.measured.set(next));
        };
        afterNextRender(() => {
            ready = true;
            this.sync();
            zone.runOutsideAngular(() => {
                ro = new ResizeObserver(measure);
                ro.observe(host);
                destroyRef.onDestroy(() => ro?.disconnect());
            });
            measure();
        });
        effect(() => {
            const a = el(this.from());
            const b = el(this.to());
            if (!ready || !ro) return;
            ro.disconnect();
            ro.observe(host);
            if (a) ro.observe(a);
            if (b) ro.observe(b);
            measure();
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
