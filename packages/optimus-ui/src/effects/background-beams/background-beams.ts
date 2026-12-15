import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, InjectionToken, input, viewChild, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { prefersReducedMotion, useInView } from '@openng/optimus-ui/effects/core';
import type { BackgroundBeamsPassThrough } from '@openng/optimus-ui/types/backgroundbeams';
import { beamPaths, beamTimings } from './background-beams.logic';
import { BackgroundBeamsStyle } from './style/backgroundbeamsstyle';

const BACKGROUNDBEAMS_INSTANCE = new InjectionToken<BackgroundBeams>('BACKGROUNDBEAMS_INSTANCE');

let nextId = 0;

/**
 * Many thin curved lines with light pulses running along them. SVG with SMIL-animated gradients
 * (no JS loop), paused while off screen and for reduced motion.
 * @group Components
 */
@Component({
    selector: 'p-background-beams',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('background')" [pBind]="ptm('background')" aria-hidden="true">
            <svg #svg [class]="cx('svg')" [pBind]="ptm('svg')" width="100%" height="100%" viewBox="0 0 696 316" fill="none">
                @for (b of beams(); track $index) {
                    <path [class]="cx('path')" [pBind]="ptm('path')" [attr.d]="b.d" stroke-width="0.5" />
                    <path [attr.d]="b.d" [attr.stroke]="'url(#' + uid + '-' + $index + ')'" stroke-width="0.5" />
                }
                <defs>
                    @for (b of beams(); track $index) {
                        <linearGradient [attr.id]="uid + '-' + $index" x1="0%" x2="0%" y1="0%" y2="0%">
                            <animate attributeName="x1" values="0%;100%" [attr.dur]="b.t.duration + 's'" [attr.begin]="b.t.delay + 's'" repeatCount="indefinite" />
                            <animate attributeName="x2" values="0%;95%" [attr.dur]="b.t.duration + 's'" [attr.begin]="b.t.delay + 's'" repeatCount="indefinite" />
                            <animate attributeName="y1" values="0%;100%" [attr.dur]="b.t.duration + 's'" [attr.begin]="b.t.delay + 's'" repeatCount="indefinite" />
                            <animate attributeName="y2" [attr.values]="'0%;' + b.t.y2 + '%'" [attr.dur]="b.t.duration + 's'" [attr.begin]="b.t.delay + 's'" repeatCount="indefinite" />
                            <stop class="p-backgroundbeams-stop-first" stop-opacity="0" />
                            <stop class="p-backgroundbeams-stop-first" />
                            <stop class="p-backgroundbeams-stop-second" offset="32.5%" />
                            <stop class="p-backgroundbeams-stop-third" offset="100%" stop-opacity="0" />
                        </linearGradient>
                    }
                </defs>
            </svg>
        </div>
        <ng-content />
    `,
    host: { '[class]': "cx('root')", '[style.--bb-path]': 'pathColor()', '[style.--bb-first]': 'gradientColors()?.[0]', '[style.--bb-second]': 'gradientColors()?.[1]', '[style.--bb-third]': 'gradientColors()?.[2]' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [BackgroundBeamsStyle, { provide: BACKGROUNDBEAMS_INSTANCE, useExisting: BackgroundBeams }, { provide: PARENT_INSTANCE, useExisting: BackgroundBeams }]
})
export class BackgroundBeams extends BaseComponent<BackgroundBeamsPassThrough> {
    componentName = 'BackgroundBeams';

    $pcBackgroundBeams: BackgroundBeams | undefined = inject(BACKGROUNDBEAMS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(BackgroundBeamsStyle);

    /**
     * Three gradient stops of the light pulses. Defaults to the `--p-backgroundbeams-pulse-first|second|third` design tokens.
     * @group Props
     */
    readonly gradientColors = input<[string, string, string] | undefined>(undefined);
    /**
     * Color of the base lines. Defaults to the `--p-backgroundbeams-beam-color` design token.
     * @group Props
     */
    readonly pathColor = input<string | undefined>(undefined);
    /**
     * Number of lines.
     * @group Props
     */
    readonly pathQuantity = input(50);

    protected readonly uid = `p-bb-${nextId++}`;
    protected readonly inView = useInView();
    protected readonly beams = computed(() => {
        const t = beamTimings(this.pathQuantity());
        return beamPaths(this.pathQuantity()).map((d, i) => ({ d, t: t[i] }));
    });
    private readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');

    constructor() {
        super();
        effect(() => {
            this.beams();
            const svg = this.svg().nativeElement;
            if (typeof svg.pauseAnimations !== 'function') return;
            if (this.inView() && !prefersReducedMotion()) svg.unpauseAnimations();
            else svg.pauseAnimations();
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
