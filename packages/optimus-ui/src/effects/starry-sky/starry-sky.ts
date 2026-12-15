import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, InjectionToken, input, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { resolveCssColor, Rgb, useCanvasLoop } from '@openng/optimus-ui/effects/core';
import type { StarrySkyPassThrough } from '@openng/optimus-ui/types/starrysky';
import { Star, ShootingStarOptions, StarFieldOptions, createStars, starOpacity } from './starry-sky.logic';
import { StarrySkyStyle } from './style/starryskystyle';

const STARRYSKY_INSTANCE = new InjectionToken<StarrySky>('STARRYSKY_INSTANCE');

interface Shot {
    x: number;
    y: number;
    angle: number;
    speed: number;
}

const rgb = ([r, g, b]: Rgb) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;

/**
 * Twinkling stars with occasional shooting stars on one Canvas2D. Typed star list,
 * single rAF loop, DPR capped, paused off screen, a static sky for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-starry-sky',
    standalone: true,
    imports: [BindModule],
    template: `<canvas #canvas [class]="cx('canvas')" [pBind]="ptm('canvas')" aria-hidden="true"></canvas><ng-content />`,
    host: { '[class]': "cx('root')", '[style.--ss-bottom]': 'skyColor()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [StarrySkyStyle, { provide: STARRYSKY_INSTANCE, useExisting: StarrySky }, { provide: PARENT_INSTANCE, useExisting: StarrySky }]
})
export class StarrySky extends BaseComponent<StarrySkyPassThrough> {
    componentName = 'StarrySky';

    $pcStarrySky: StarrySky | undefined = inject(STARRYSKY_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(StarrySkyStyle);

    /**
     * Bottom color of the sky gradient. Defaults to the `--p-starrysky-sky-bottom` design token.
     * @group Props
     */
    readonly skyColor = input<string | undefined>(undefined);
    /**
     * Star field settings.
     * @group Props
     */
    readonly stars = input<StarFieldOptions>({});
    /**
     * Shooting star settings. Colors default to the `--p-starrysky-shootingstar-*` design tokens.
     * @group Props
     */
    readonly shootingStars = input<ShootingStarOptions>({});
    /**
     * Turn shooting stars off.
     * @group Props
     */
    readonly disableShootingStars = input(false);

    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    private field: Star[] = [];
    private shot: Shot | null = null;
    private nextShot = 0;
    /** Bumped when the page theme changes, so token colors are read again. */
    private readonly themeVersion = signal(0);
    private colors = { star: '#fff', head: '#cd8ef8', trail: '#80dffa' };

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        const loop = useCanvasLoop({
            canvas: () => this.canvas().nativeElement,
            resize: (w, h) => (this.field = createStars(w, h, this.stars())),
            draw: ({ ctx, width: w, height: h, dt, time }) => {
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = this.colors.star;
                for (const s of this.field) {
                    ctx.globalAlpha = starOpacity(s, time);
                    ctx.beginPath();
                    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
                if (dt > 0 && !this.disableShootingStars()) this.drawShot(ctx, w, h, dt, time);
            }
        });
        afterNextRender(() => {
            const observer = new MutationObserver(() => this.themeVersion.update((v) => v + 1));
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-p-theme'] });
            destroyRef.onDestroy(() => observer.disconnect());
            this.themeVersion.update((v) => v + 1);
        });
        effect(() => {
            if (!this.themeVersion()) return;
            this.skyColor();
            const host = this.el.nativeElement as HTMLElement;
            const style = getComputedStyle(host);
            const read = (n: string, fb: Rgb) => rgb(resolveCssColor(host, style.getPropertyValue(n), fb));
            this.colors = { star: read('--ss-star', [1, 1, 1]), head: read('--ss-head', [0.8, 0.56, 0.97]), trail: read('--ss-trail', [0.5, 0.87, 0.98]) };
            loop.redraw();
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    private drawShot(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, time: number): void {
        const o = this.shootingStars();
        const [minS, maxS, minD, maxD] = [o.minSpeed ?? 10, o.maxSpeed ?? 30, o.minDelay ?? 1200, o.maxDelay ?? 4200];
        if (!this.shot && time >= this.nextShot) {
            const side = Math.floor(Math.random() * 4);
            const off = Math.random();
            const starts = [
                { x: off * w, y: 0, angle: 45 },
                { x: w, y: off * h, angle: 135 },
                { x: off * w, y: h, angle: 225 },
                { x: 0, y: off * h, angle: 315 }
            ];
            this.shot = { ...starts[side], speed: minS + Math.random() * (maxS - minS) };
            this.nextShot = time + (minD + Math.random() * (maxD - minD)) / 1000;
        }
        const s = this.shot;
        if (!s) return;
        const rad = (s.angle * Math.PI) / 180;
        const step = s.speed * dt * 60;
        s.x += Math.cos(rad) * step;
        s.y += Math.sin(rad) * step;
        if (s.x < -50 || s.x > w + 50 || s.y < -50 || s.y > h + 50) {
            this.shot = null;
            return;
        }
        const len = o.trailLength ?? 60;
        const tx = s.x - Math.cos(rad) * len;
        const ty = s.y - Math.sin(rad) * len;
        const g = ctx.createLinearGradient(tx, ty, s.x, s.y);
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.7, o.trailColor ?? this.colors.trail);
        g.addColorStop(1, o.starColor ?? this.colors.head);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
    }
}
