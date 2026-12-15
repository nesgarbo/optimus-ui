import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link AnimatedTimeline.pt}
 * @group Interface
 */
export interface AnimatedTimelinePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the line.
     */
    line?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the part of the line that fills in while scrolling.
     */
    lineFill?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in AnimatedTimeline.
 * @see {@link AnimatedTimelinePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type AnimatedTimelinePassThrough<I = unknown> = PassThrough<I, AnimatedTimelinePassThroughOptions<I>>;

/**
 * Custom pass-through(pt) options of one timeline entry.
 * @template I Type of instance.
 *
 * @see {@link AnimatedTimelineEntry.pt}
 * @group Interface
 */
export interface AnimatedTimelineEntryPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the sticky header that holds the marker and the title.
     */
    header?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the marker circle.
     */
    circle?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the inner core of the marker.
     */
    circleCore?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the title.
     */
    title?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the entry body.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in AnimatedTimelineEntry.
 * @see {@link AnimatedTimelineEntryPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type AnimatedTimelineEntryPassThrough<I = unknown> = PassThrough<I, AnimatedTimelineEntryPassThroughOptions<I>>;

/**
 * Fill gradient of the timeline line, from the head to the tail.
 * @group Interface
 */
export type AnimatedTimelineGradient = [string, string];
