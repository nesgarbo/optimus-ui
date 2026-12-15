import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { AnimatedTimelineEntryPassThrough, AnimatedTimelineGradient, AnimatedTimelinePassThrough } from '@openng/optimus-ui/types/animatedtimeline';
import { AnimatedTimelineEntryStyle } from './style/animatedtimelineentrystyle';
import { AnimatedTimelineStyle } from './style/animatedtimelinestyle';

const ANIMATED_TIMELINE_INSTANCE = new InjectionToken<AnimatedTimeline>('ANIMATED_TIMELINE_INSTANCE');
const ANIMATED_TIMELINE_ENTRY_INSTANCE = new InjectionToken<AnimatedTimelineEntry>('ANIMATED_TIMELINE_ENTRY_INSTANCE');

/**
 * Vertical timeline whose line fills in as you scroll, with sticky entry titles.
 * Pure CSS: scroll-driven animations (`animation-timeline: view()`), no JS on scroll.
 * Project `p-animated-timeline-entry` elements inside it.
 * @group Components
 */
@Component({
    selector: 'p-animated-timeline',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('line')" [pBind]="ptm('line')" aria-hidden="true"><span [class]="cx('lineFill')" [pBind]="ptm('lineFill')"></span></div>
        <ng-content />
    `,
    host: {
        '[class]': "cx('root')",
        '[style.--timeline-gradient-start]': 'gradient()?.[0]',
        '[style.--timeline-gradient-end]': 'gradient()?.[1]',
        '[style.--timeline-path-color]': 'pathColor()',
        '[style.--timeline-gap]': 'gap()',
        '[style.--timeline-title-top]': 'stickyTop()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [AnimatedTimelineStyle, { provide: ANIMATED_TIMELINE_INSTANCE, useExisting: AnimatedTimeline }, { provide: PARENT_INSTANCE, useExisting: AnimatedTimeline }]
})
export class AnimatedTimeline extends BaseComponent<AnimatedTimelinePassThrough> {
    componentName = 'AnimatedTimeline';

    $pcAnimatedTimeline: AnimatedTimeline | undefined = inject(ANIMATED_TIMELINE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(AnimatedTimelineStyle);

    /**
     * Which side the line sits on.
     * @group Props
     */
    readonly orientation = input<'left' | 'right'>('left');
    /**
     * Fill gradient, from the head to the tail of the line. Defaults to the `--p-animatedtimeline-gradient-*` design tokens.
     * @group Props
     */
    readonly gradient = input<AnimatedTimelineGradient | undefined>(undefined);
    /**
     * Color of the unfilled line. Defaults to the `--p-animatedtimeline-path-color` design token.
     * @group Props
     */
    readonly pathColor = input<string | undefined>(undefined);
    /**
     * Vertical gap between entries. Defaults to the `--p-animatedtimeline-gap` design token.
     * @group Props
     */
    readonly gap = input<string | undefined>(undefined);
    /**
     * Offset from the top where entry titles stick. Defaults to the `--p-animatedtimeline-sticky-top` design token.
     * @group Props
     */
    readonly stickyTop = input<string | undefined>(undefined);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}

/**
 * One timeline entry. Content marked with the `entryTitle` attribute becomes the sticky title;
 * everything else is the entry body.
 * @group Components
 */
@Component({
    selector: 'p-animated-timeline-entry',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('header')" [pBind]="ptm('header')">
            <span [class]="cx('circle')" [pBind]="ptm('circle')" aria-hidden="true"><span [class]="cx('circleCore')" [pBind]="ptm('circleCore')"></span></span>
            <div [class]="cx('title')" [pBind]="ptm('title')"><ng-content select="[entryTitle]" /></div>
        </div>
        <div [class]="cx('content')" [pBind]="ptm('content')"><ng-content /></div>
    `,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [AnimatedTimelineEntryStyle, { provide: ANIMATED_TIMELINE_ENTRY_INSTANCE, useExisting: AnimatedTimelineEntry }, { provide: PARENT_INSTANCE, useExisting: AnimatedTimelineEntry }]
})
export class AnimatedTimelineEntry extends BaseComponent<AnimatedTimelineEntryPassThrough> {
    componentName = 'AnimatedTimelineEntry';

    $pcAnimatedTimelineEntry: AnimatedTimelineEntry | undefined = inject(ANIMATED_TIMELINE_ENTRY_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(AnimatedTimelineEntryStyle);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
