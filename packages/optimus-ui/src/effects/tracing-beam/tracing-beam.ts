import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { TracingBeamGradient, TracingBeamPassThrough } from '@openng/optimus-ui/types/tracingbeam';
import { TracingBeamStyle } from './style/tracingbeamstyle';

const TRACING_BEAM_INSTANCE = new InjectionToken<TracingBeam>('TRACING_BEAM_INSTANCE');

/**
 * A line that lights up beside long content while it scrolls through the viewport.
 * Pure CSS: a scroll-driven animation (`animation-timeline: view()`) moves the beam, no JS runs on scroll.
 * Browsers without scroll-driven animations show the beam fully lit.
 * @group Components
 */
@Component({
    selector: 'p-tracing-beam',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('rail')" [pBind]="ptm('rail')" aria-hidden="true">
            <span [class]="cx('dot')" [pBind]="ptm('dot')"><span [class]="cx('dotCore')" [pBind]="ptm('dotCore')"></span></span>
            <span [class]="cx('line')" [pBind]="ptm('line')"><span [class]="cx('glow')" [pBind]="ptm('glow')"></span></span>
        </div>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>
    `,
    host: {
        '[class]': "cx('root')",
        '[style.--beam-top]': 'gradient()?.[0]',
        '[style.--beam-mid]': 'gradient()?.[1]',
        '[style.--beam-bottom]': 'gradient()?.[2]',
        '[style.--beam-track]': 'trackColor()',
        '[style.--beam-active]': 'activeColor()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [TracingBeamStyle, { provide: TRACING_BEAM_INSTANCE, useExisting: TracingBeam }, { provide: PARENT_INSTANCE, useExisting: TracingBeam }]
})
export class TracingBeam extends BaseComponent<TracingBeamPassThrough> {
    componentName = 'TracingBeam';

    $pcTracingBeam: TracingBeam | undefined = inject(TRACING_BEAM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(TracingBeamStyle);

    /**
     * Beam gradient colors: top, middle, bottom. Defaults to the `--p-tracingbeam-gradient-*` design tokens.
     * @group Props
     */
    readonly gradient = input<TracingBeamGradient | undefined>(undefined);
    /**
     * Color of the unlit rail. Defaults to the `--p-tracingbeam-rail-color` design token.
     * @group Props
     */
    readonly trackColor = input<string | undefined>(undefined);
    /**
     * Color the dot takes once the beam starts. Defaults to the `--p-tracingbeam-dot-active-background` design token.
     * @group Props
     */
    readonly activeColor = input<string | undefined>(undefined);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
