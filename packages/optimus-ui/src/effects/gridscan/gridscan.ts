import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useFx } from '@openng/optimus-ui/effects/core';
import { GRIDSCAN_SHADER } from './gridscan.shader';
import type { GridScanPassThrough } from '@openng/optimus-ui/types/gridscan';
import { GridScanStyle } from './style/gridscanstyle';

const GRIDSCAN_INSTANCE = new InjectionToken<GridScan>('GRIDSCAN_INSTANCE');

export type GridScanLineStyle = 'solid' | 'dashed' | 'dotted';
export type GridScanDirection = 'forward' | 'backward' | 'pingpong';

const MAX_SCANS = 8;

/** Used only when no stylesheet defines the tokens (unstyled mode). */
const FALLBACK_LINES: Rgb = [0.22, 0.18, 0.31];
const FALLBACK_SCAN: Rgb = [1, 0.62, 0.99];

/**
 * Perspective grid tunnel with a moving scan line, drawn with one fragment shader (WebGPU, WebGL2 fallback).
 * The grid tilts with the pointer or the device orientation and a scan can fire on click.
 * @group Components
 */
@Component({
    selector: 'p-gridscan',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [GridScanStyle, { provide: GRIDSCAN_INSTANCE, useExisting: GridScan }, { provide: PARENT_INSTANCE, useExisting: GridScan }]
})
export class GridScan extends BaseComponent<GridScanPassThrough> {
    componentName = 'GridScan';

    $pcGridScan: GridScan | undefined = inject(GRIDSCAN_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(GridScanStyle);

    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);

    /**
     * Tilt the grid with the pointer.
     * @group Props
     */
    readonly enablePointer = input(false);
    /**
     * Tilt the grid with the device orientation.
     * @group Props
     */
    readonly enableGyro = input(false);
    /**
     * Fire an extra scan on click.
     * @group Props
     */
    readonly scanOnClick = input(false);
    /**
     * Response of the tilt, 0 to 1.
     * @group Props
     */
    readonly sensitivity = input(0.55);
    /**
     * Line thickness in pixels.
     * @group Props
     */
    readonly lineThickness = input(1);
    /**
     * Grid line color, any CSS color. Defaults to the `--p-gridscan-grid-color` design token.
     * @group Props
     */
    readonly linesColor = input<string | undefined>(undefined);
    /**
     * Scan color, any CSS color. Defaults to the `--p-gridscan-scan-color` design token.
     * @group Props
     */
    readonly scanColor = input<string | undefined>(undefined);
    /**
     * Scan opacity, 0 to 1.
     * @group Props
     */
    readonly scanOpacity = input(0.4);
    /**
     * Grid cell size.
     * @group Props
     */
    readonly gridScale = input(0.1);
    /**
     * Line style.
     * @group Props
     */
    readonly lineStyle = input<GridScanLineStyle>('solid');
    /**
     * Wobble of the lines, 0 to 1.
     * @group Props
     */
    readonly lineJitter = input(0.1);
    /**
     * Scan direction.
     * @group Props
     */
    readonly scanDirection = input<GridScanDirection>('pingpong');
    /**
     * Glow around the grid lines, 0 to 1.
     * @group Props
     */
    readonly bloomIntensity = input(0);
    /**
     * Grain amount.
     * @group Props
     */
    readonly noiseIntensity = input(0.01);
    /**
     * Scan width.
     * @group Props
     */
    readonly scanGlow = input(0.5);
    /**
     * Scan edge softness.
     * @group Props
     */
    readonly scanSoftness = input(2);
    /**
     * Fraction of the scan travel used to fade in and out.
     * @group Props
     */
    readonly scanPhaseTaper = input(0.9);
    /**
     * Seconds one scan takes.
     * @group Props
     */
    readonly scanDuration = input(2);
    /**
     * Seconds between scans.
     * @group Props
     */
    readonly scanDelay = input(2);
    /**
     * Milliseconds after the pointer leaves before the grid eases back.
     * @group Props
     */
    readonly snapBackDelay = input(250);
    /**
     * Render scale, 0.25 to 1.
     * @group Props
     */
    readonly quality = input(1);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly destroyRef = inject(DestroyRef);
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private look: [number, number] = [0, 0];
    private lookTarget: [number, number] = [0, 0];
    private tilt = 0;
    private tiltTarget = 0;
    private clock = 0;
    private starts: number[] = [];
    private snapTimer: ReturnType<typeof setTimeout> | undefined;

    private readonly sc = useFx(
        () => this.canvas().nativeElement,
        GRIDSCAN_SHADER,
        () => ({ scale: this.quality(), maxPixelRatio: 2 }),
        (sc) => {
            const el = this.host;
            el.addEventListener(
                'pointermove',
                (e) => {
                    if (!this.enablePointer()) return;
                    clearTimeout(this.snapTimer);
                    const r = el.getBoundingClientRect();
                    this.lookTarget = [((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1];
                },
                { passive: true }
            );
            el.addEventListener(
                'pointerleave',
                () => {
                    if (!this.enablePointer()) return;
                    this.snapTimer = setTimeout(
                        () => {
                            this.lookTarget = [0, 0];
                            this.tiltTarget = 0;
                        },
                        Math.max(0, this.snapBackDelay())
                    );
                },
                { passive: true }
            );
            el.addEventListener('click', () => {
                if (!this.scanOnClick()) return;
                this.starts = [...this.starts.filter((s) => this.clock - s < this.scanDuration()), this.clock].slice(-MAX_SCANS);
                sc.set('uScanCount', this.starts.length);
                const padded = [...this.starts, ...new Array(MAX_SCANS - this.starts.length).fill(0)];
                sc.set('uScanStarts0', padded.slice(0, 4));
                sc.set('uScanStarts1', padded.slice(4));
            });
            sc.onFrame = (dt) => {
                this.clock += dt;
                const s = Math.min(1, Math.max(0, this.sensitivity()));
                const k = 1 - Math.exp(-dt / ((0.45 + (0.12 - 0.45) * s) / 2));
                this.look = [this.look[0] + (this.lookTarget[0] - this.look[0]) * k, this.look[1] + (this.lookTarget[1] - this.look[1]) * k];
                this.tilt += (this.tiltTarget - this.tilt) * k;
                const skewScale = 0.06 + (0.2 - 0.06) * s;
                const yBoost = 1.2 + (1.6 - 1.2) * s;
                sc.set('uSkew', [this.look[0] * skewScale, -this.look[1] * yBoost * skewScale]);
                sc.set('uTilt', this.tilt * (0.12 + (0.3 - 0.12) * s));
            };
        }
    );

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
        });
        this.destroyRef.onDestroy(() => clearTimeout(this.snapTimer));
        effect((onCleanup) => {
            if (!this.enableGyro() || typeof window === 'undefined') return;
            const handler = (e: DeviceOrientationEvent) => {
                const gamma = e.gamma ?? 0;
                const beta = e.beta ?? 0;
                this.lookTarget = [Math.max(-1, Math.min(1, gamma / 45)), Math.max(-1, Math.min(1, -beta / 30))];
                this.tiltTarget = ((gamma * Math.PI) / 180) * 0.4;
            };
            window.addEventListener('deviceorientation', handler);
            onCleanup(() => window.removeEventListener('deviceorientation', handler));
        });
        effect(() => {
            const sc = this.sc();
            this.themeVersion();
            const [lines, scan] = [this.linesColor(), this.scanColor()];
            if (!sc) return;
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            sc.set('uLineThickness', this.lineThickness());
            sc.set('uLinesColor', resolveCssColor(host, lines || style.getPropertyValue('--gridscan-grid-color'), FALLBACK_LINES));
            sc.set('uScanColor', resolveCssColor(host, scan || style.getPropertyValue('--gridscan-scan-color'), FALLBACK_SCAN));
            sc.set('uGridScale', this.gridScale());
            sc.set('uLineStyle', { solid: 0, dashed: 1, dotted: 2 }[this.lineStyle()]);
            sc.set('uLineJitter', this.lineJitter());
            sc.set('uScanOpacity', this.scanOpacity());
            sc.set('uScanDirection', { forward: 0, backward: 1, pingpong: 2 }[this.scanDirection()]);
            sc.set('uNoise', this.noiseIntensity());
            sc.set('uBloom', this.bloomIntensity());
            sc.set('uScanGlow', this.scanGlow());
            sc.set('uScanSoftness', this.scanSoftness());
            sc.set('uPhaseTaper', this.scanPhaseTaper());
            sc.set('uScanDuration', this.scanDuration());
            sc.set('uScanDelay', this.scanDelay());
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
