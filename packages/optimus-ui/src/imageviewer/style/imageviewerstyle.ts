import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

@Injectable()
export class ImageViewerStyle extends BaseStyle {
    name = 'imageviewer';
    classes = {
        root: 'p-imageviewer'
    };
    style = `
.p-imageviewer-dialog {
    --iv-bg:var(--p-imageviewer-background,rgb(8 10 14 / .93));
    --iv-ink:var(--p-imageviewer-color,#f4f6f8);
    --iv-muted:var(--p-imageviewer-muted-color,rgb(244 246 248 / .68));
    --iv-accent:var(--p-imageviewer-accent,var(--p-primary-color,#2dd4bf));
    --iv-control:var(--p-imageviewer-control-background,rgb(255 255 255 / .1));
    --iv-control-hover:var(--p-imageviewer-control-hover-background,rgb(255 255 255 / .2));
    margin:0; padding:0; border:0; width:100vw; max-width:none; height:100dvh; max-height:none;
    background:var(--iv-bg); color:var(--iv-ink); overflow:hidden; font-size:.9rem; line-height:1.4;
}
.p-imageviewer-dialog[open] {display:flex; flex-direction:column}
.p-imageviewer-dialog::backdrop {background:transparent}
.p-imageviewer-dialog svg {width:1.25rem; height:1.25rem; stroke:currentColor; fill:none; stroke-width:1.75; stroke-linecap:round; stroke-linejoin:round; flex:none}
.p-imageviewer-toolbar {display:flex; align-items:center; justify-content:space-between; gap:.75rem; padding:.6rem .8rem; flex:none}
.p-imageviewer-counter {color:var(--iv-muted); font-variant-numeric:tabular-nums; min-width:4rem}
.p-imageviewer-tools {display:flex; align-items:center; gap:.3rem; flex-wrap:wrap; justify-content:flex-end}
.p-imageviewer-button {
    display:inline-flex; align-items:center; justify-content:center; width:2.4rem; height:2.4rem; padding:0; margin:0;
    border:0; border-radius:999px; background:var(--iv-control); color:inherit; cursor:pointer; text-decoration:none;
    transition:background-color .12s ease;
}
.p-imageviewer-button:hover:not(:disabled) {background:var(--iv-control-hover)}
.p-imageviewer-button:disabled {opacity:.4; cursor:default}
.p-imageviewer-dialog :is(button,a):focus-visible {outline:2px solid var(--iv-accent); outline-offset:2px}
.p-imageviewer-stage {position:relative; flex:1 1 auto; min-height:0; display:flex; align-items:center; justify-content:center; overflow:hidden; touch-action:none; user-select:none; cursor:grab}
.p-imageviewer-stage.is-dragging {cursor:grabbing}
.p-imageviewer-image {max-width:100%; max-height:100%; object-fit:contain; transform-origin:center; will-change:transform; -webkit-user-drag:none; opacity:0; transition:opacity .15s ease}
.p-imageviewer-image.is-loaded {opacity:1}
.p-imageviewer-stage:not(.is-dragging) .p-imageviewer-image.is-loaded {transition:opacity .15s ease, transform .12s ease-out}
.p-imageviewer-state {position:absolute; inset:0; display:flex; align-items:center; justify-content:center; pointer-events:none; color:var(--iv-muted); padding:1rem; text-align:center}
.p-imageviewer-spinner {width:2rem; height:2rem; border-radius:50%; border:3px solid var(--iv-control-hover); border-top-color:var(--iv-accent); animation:p-imageviewer-spin .8s linear infinite}
@keyframes p-imageviewer-spin {to {transform:rotate(360deg)}}
.p-imageviewer-nav {position:absolute; top:50%; translate:0 -50%; width:3rem; height:3rem; z-index:1}
.p-imageviewer-nav-previous {left:.8rem}
.p-imageviewer-nav-next {right:.8rem}
.p-imageviewer-footer {flex:none; display:flex; flex-direction:column; align-items:center; gap:.6rem; padding:.6rem .8rem .9rem}
.p-imageviewer-caption {margin:0; text-align:center; max-width:60rem; overflow-wrap:anywhere}
.p-imageviewer-thumbnails {display:flex; gap:.4rem; max-width:100%; overflow-x:auto; padding:.2rem; margin:0; list-style:none}
.p-imageviewer-thumbnail {display:block; width:3.4rem; height:3.4rem; padding:0; border:2px solid transparent; border-radius:.4rem; overflow:hidden; background:var(--iv-control); cursor:pointer; opacity:.65; flex:none}
.p-imageviewer-thumbnail img {width:100%; height:100%; object-fit:cover; display:block}
.p-imageviewer-thumbnail[aria-current="true"] {border-color:var(--iv-accent); opacity:1}
.p-imageviewer-thumbnail:hover {opacity:1}
.p-imageviewer-sr {position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap}
@media (prefers-reduced-motion:reduce) {
    .p-imageviewer-image, .p-imageviewer-stage:not(.is-dragging) .p-imageviewer-image.is-loaded {transition:none}
    .p-imageviewer-spinner {animation-duration:2.4s}
}
@media (max-width:40rem) {
    .p-imageviewer-nav {width:2.5rem; height:2.5rem}
    .p-imageviewer-button {width:2.2rem; height:2.2rem}
}
`;
}

/**
 *
 * ImageViewer is a full screen viewer to browse images with zoom, pan, rotate, flip, thumbnails, captions and download.
 *
 * [Live Demo](https://optimus.openng.org/imageviewer/)
 *
 * @module imageviewerstyle
 *
 */
export enum ImageViewerClasses {
    /** Class name of the root element */
    root = 'p-imageviewer',
    /** Class name of the dialog element */
    dialog = 'p-imageviewer-dialog',
    /** Class name of the toolbar element */
    toolbar = 'p-imageviewer-toolbar',
    /** Class name of the image counter element */
    counter = 'p-imageviewer-counter',
    /** Class name of the element that groups the tool buttons */
    tools = 'p-imageviewer-tools',
    /** Class name of a toolbar or navigation button */
    button = 'p-imageviewer-button',
    /** Class name of the element that holds the image */
    stage = 'p-imageviewer-stage',
    /** Class name of the image element */
    image = 'p-imageviewer-image',
    /** Class name of the loading and error state element */
    state = 'p-imageviewer-state',
    /** Class name of the previous and next buttons */
    nav = 'p-imageviewer-nav',
    /** Class name of the footer element */
    footer = 'p-imageviewer-footer',
    /** Class name of the caption element */
    caption = 'p-imageviewer-caption',
    /** Class name of the thumbnail list element */
    thumbnails = 'p-imageviewer-thumbnails',
    /** Class name of a thumbnail button */
    thumbnail = 'p-imageviewer-thumbnail'
}

export interface ImageViewerStyle extends BaseStyle {}
