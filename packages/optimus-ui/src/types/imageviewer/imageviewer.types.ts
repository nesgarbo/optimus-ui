import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * One image of the viewer.
 * @group Interface
 */
export interface ImageViewerItem {
    /** Full size image address. */
    src: string;
    /** Smaller image for the thumbnail strip. Defaults to `src`. */
    thumbnail?: string;
    /** Text alternative. Defaults to `caption`. */
    alt?: string;
    /** Text shown under the image. */
    caption?: string;
    /** Name offered by the download link. */
    fileName?: string;
}

/**
 * Texts of the viewer. Pass the ones to replace, for translation.
 * @group Interface
 */
export interface ImageViewerLabels {
    toolbar: string;
    close: string;
    previous: string;
    next: string;
    zoomIn: string;
    zoomOut: string;
    rotateLeft: string;
    rotateRight: string;
    flipHorizontal: string;
    flipVertical: string;
    reset: string;
    download: string;
    loadError: string;
    thumbnails: string;
    /** Position of the image, `{0}` is the number and `{1}` the total. */
    counter: string;
}

/** @group Interface */
export interface ImageViewerPassThroughOptions {
    root?: PassThroughOption<HTMLElement, any>;
    dialog?: PassThroughOption<HTMLElement, any>;
    toolbar?: PassThroughOption<HTMLElement, any>;
    stage?: PassThroughOption<HTMLElement, any>;
    image?: PassThroughOption<HTMLElement, any>;
    caption?: PassThroughOption<HTMLElement, any>;
    thumbnails?: PassThroughOption<HTMLElement, any>;
}
/** @group Interface */
export type ImageViewerPassThrough<I = unknown> = PassThrough<I, ImageViewerPassThroughOptions>;
