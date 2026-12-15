import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

@Injectable()
export class JsonEditorStyle extends BaseStyle {
    name = 'jsoneditor';
    classes = { root: ({ instance }) => ['p-jsoneditor p-component', { 'p-jsoneditor-fullscreen': instance.fullscreen(), 'p-invalid': !!instance.issue() || instance.$invalid(), 'p-disabled': instance.$disabled() }] };
    style = `
.p-jsoneditor {
    --je-border:var(--p-content-border-color,#d9e0e7);
    --je-bg:var(--p-content-background,#fff);
    --je-ink:var(--p-content-color,#213247);
    --je-muted:var(--p-text-muted-color,#586a7e);
    --je-accent:var(--p-primary-color,#0d9488);
    --je-tint:color-mix(in srgb,var(--je-accent) 9%,var(--je-bg));
    --je-bar:color-mix(in srgb,var(--je-ink) 4%,var(--je-bg));
    --je-mono:ui-monospace,SFMono-Regular,Consolas,monospace;
    container-type:inline-size;display:flex; flex-direction:column; min-width:0; width:100%; overflow:hidden;
    background:var(--je-bg); color:var(--je-ink); border:1px solid var(--je-border);
    border-radius:var(--p-form-field-border-radius,.5rem);
    font-size:.875rem; line-height:1.45; box-sizing:border-box;
}
.p-jsoneditor-frame {display:flex;flex-direction:column;min-height:0;flex:1}
.p-jsoneditor:focus-within {border-color:var(--je-accent);box-shadow:0 0 0 2px var(--je-tint)}
.p-jsoneditor.p-invalid {border-color:var(--p-form-field-invalid-border-color,#dc4545)}
.p-jsoneditor-fullscreen {position:fixed;inset:0;z-index:var(--p-jsoneditor-z-index,1200);height:100dvh;border-radius:0}
.p-jsoneditor svg {width:1.06rem;height:1.06rem;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}
.p-jsoneditor [hidden]{display:none!important}
.p-jsoneditor-toolbar,.p-jsoneditor-status,.p-jsoneditor-modes,.p-jsoneditor-actions,.p-jsoneditor-row,.p-jsoneditor-rowactions,.p-jsoneditor-state,.p-jsoneditor-filter {display:flex;align-items:center}
.p-jsoneditor-toolbar {flex-wrap:wrap;justify-content:space-between;gap:.45rem;padding:.55rem .65rem;border-bottom:1px solid var(--je-border)}
.p-jsoneditor-toolbar .p-button,.p-jsoneditor-row .p-button {display:inline-flex;align-items:center;justify-content:center;flex:none;gap:.4rem;padding:0;width:2rem;height:2rem;color:var(--je-muted);border-radius:.35rem}
.p-jsoneditor-modes {background:var(--je-bar);padding:.18rem;border-radius:.5rem;gap:.1rem;flex-wrap:wrap}
.p-jsoneditor-modes .p-button {width:auto;padding:0 .65rem;height:1.95rem;font-weight:500;font-size:.81rem}
.p-jsoneditor-modes .p-button[aria-pressed=true] {color:var(--p-primary-contrast-color,#fff);background:var(--je-accent)}
.p-jsoneditor-actions {flex-wrap:wrap;gap:.1rem}
.p-jsoneditor-actions [data-action=undo],.p-jsoneditor-actions [data-action=copy] {margin-inline-start:.5rem}
.p-jsoneditor .p-button:hover:not(:disabled):not([aria-pressed=true]) {background:var(--je-tint);color:var(--je-ink)}
.p-jsoneditor :is(button,input):focus-visible {outline:2px solid var(--je-accent);outline-offset:-2px}
.p-jsoneditor-body {height:var(--p-jsoneditor-height,20rem);min-height:6rem;overflow:hidden}
.p-jsoneditor-fullscreen .p-jsoneditor-body {flex:1}
.p-jsoneditor-source,.p-jsoneditor .cm-editor,.p-jsoneditor-tree {height:100%;overflow:auto}
.p-jsoneditor-source pre {margin:0;padding:1rem;font: .9rem/1.65 var(--je-mono)}
.p-jsoneditor .cm-editor.cm-focused {outline:none}
.p-jsoneditor .cm-scroller {font: .9rem/1.7 var(--je-mono);overflow:auto}
.p-jsoneditor .cm-gutters,.p-jsoneditor .cm-panels {background:var(--je-bar);color:var(--je-muted);border-color:var(--je-border)}
.p-jsoneditor .cm-content {padding:.8rem 0;caret-color:var(--je-ink)}
.p-jsoneditor .cm-line {padding:0 1rem}
.p-jsoneditor .cm-activeLine,.p-jsoneditor .cm-activeLineGutter {background:var(--je-tint)}
.p-jsoneditor .cm-cursor {border-left-color:var(--je-ink)}
.p-jsoneditor .cm-search input,.p-jsoneditor .cm-search button {background:var(--je-bg);color:var(--je-ink);border:1px solid var(--je-border);border-radius:.25rem;padding:.25rem .4rem}
.p-jsoneditor .cm-selectionBackground,.p-jsoneditor .cm-focused .cm-selectionBackground {background:color-mix(in srgb,var(--je-accent) 25%,var(--je-bg))!important}
.p-jsoneditor .cm-lineNumbers .cm-gutterElement {min-width:2.6rem;padding-inline:.6rem}
.p-jsoneditor .cm-foldGutter {width:1rem}
.p-jsoneditor-filter {position:sticky;top:0;left:0;z-index:1;gap:.6rem;background:var(--je-bg);padding:.4rem .9rem;border-bottom:1px solid var(--je-border);color:var(--je-muted)}
.p-jsoneditor-filter .p-inputtext {flex:1;border:0;box-shadow:none;background:transparent}
.p-jsoneditor-row {gap:.4rem;min-height:2.5rem;padding:.18rem .6rem .18rem calc(.55rem + var(--depth)*1.25rem);min-width:max-content;border-bottom:1px solid var(--je-bar);font: .85rem/1.45 var(--je-mono)}
.p-jsoneditor-row:hover,.p-jsoneditor-row:focus-within {background:var(--je-tint)}
.p-jsoneditor-row .p-button {width:1.65rem;height:1.65rem}
.p-jsoneditor-dot {width:1.65rem;display:grid;place-items:center}
.p-jsoneditor-dot:before {content:'';background:var(--je-border);width:.36rem;height:.36rem;border-radius:50%}
.p-jsoneditor-row .p-inputtext {background:transparent;font:inherit;box-shadow:none;border:1px solid transparent;padding:.26rem .4rem;min-width:0}
.p-jsoneditor-row .p-inputtext:hover,.p-jsoneditor-row .p-inputtext:focus {border-color:var(--je-border);background:var(--je-bg)}
.p-jsoneditor-key {width:clamp(7rem,20vw,14rem);color:var(--je-ink);padding-inline:.4rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.p-jsoneditor-value {flex:1;min-width:7rem;white-space:pre-wrap;overflow-wrap:anywhere}
.p-jsoneditor-row[data-type=string] .p-jsoneditor-value {color:color-mix(in srgb,var(--je-ink),var(--p-emerald-500,#059669) 68%)}
.p-jsoneditor-row:is([data-type=number],[data-type=boolean]) .p-jsoneditor-value {color:color-mix(in srgb,var(--je-ink),var(--p-blue-500,#2563eb) 70%)}
.p-jsoneditor-rowactions {margin-inline-start:auto}
.p-jsoneditor-summary {color:var(--je-muted);font-size:.8rem;background:var(--je-bar);border-radius:.25rem;padding:.12rem .45rem}
.p-jsoneditor-empty {padding:1rem}
.p-jsoneditor-status {background:var(--je-bar);color:var(--je-muted);border-top:1px solid var(--je-border);padding:.5rem .85rem;gap:1rem;flex-wrap:wrap;font-size:.78rem;font-variant-numeric:tabular-nums}
.p-jsoneditor-state {gap:.4rem;margin-inline-end:auto;min-width:0;overflow-wrap:anywhere}
.p-jsoneditor-state svg {color:var(--p-emerald-500,#059669)}
.p-jsoneditor-state button {font:inherit;text-align:start;padding:0;border:0;background:transparent;color:var(--p-form-field-invalid-placeholder-color,#dc4545);cursor:pointer}
.p-jsoneditor-path {max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--je-mono)}
 .p-jsoneditor .tok-propertyName {color:color-mix(in srgb,var(--je-ink),var(--p-blue-500,#2563eb) 64%)}
.p-jsoneditor .tok-string {color:color-mix(in srgb,var(--je-ink),var(--p-emerald-500,#059669) 63%)}
.p-jsoneditor .tok-number {color:color-mix(in srgb,var(--je-ink),var(--p-orange-500,#ea580c) 64%)}
.p-jsoneditor :is(.tok-bool,.tok-null,.tok-atom,.tok-keyword) {color:color-mix(in srgb,var(--je-ink),var(--p-violet-500,#7c3aed) 72%)}
.p-jsoneditor .tok-invalid {color:var(--p-red-500,#dc4545)}
.p-jsoneditor .cm-tooltip {background:var(--je-bg);color:var(--je-ink);border-color:var(--je-border)}
.p-jsoneditor .cm-searchMatch {background:color-mix(in srgb,#fbbf24 28%,transparent)}
@container (max-width: 44rem){
.p-jsoneditor-actions {flex:1 0 100%;gap:0;justify-content:space-between}
.p-jsoneditor-actions .p-button {width:min(2.35rem,9cqw);height:2.35rem}
.p-jsoneditor-actions [data-action=undo],.p-jsoneditor-actions [data-action=copy] {margin-inline-start:0}
}
@container (max-width: 28rem){
.p-jsoneditor-modes {width:100%}.p-jsoneditor-modes .p-button {padding:0 .25rem;flex:1;height:2.35rem}
.p-jsoneditor-modes svg {display:none}.p-jsoneditor-path{display:none}
.p-jsoneditor-actions [data-action=undo],.p-jsoneditor-actions [data-action=copy] {margin-inline-start:0}
.p-jsoneditor-status {gap:.5rem}
}
`;
}

/**
 *
 * JsonEditor edits JSON as code, plain text, a tree or a form, sharing one document and one undo history between the views.
 *
 * [Live Demo](https://optimus.openng.org/jsoneditor/)
 *
 * @module jsoneditorstyle
 *
 */
export enum JsonEditorClasses {
    /** Class name of the root element */
    root = 'p-jsoneditor',
    /** Class name of the toolbar element */
    toolbar = 'p-jsoneditor-toolbar',
    /** Class name of the view mode switch */
    modes = 'p-jsoneditor-modes',
    /** Class name of the action buttons element */
    actions = 'p-jsoneditor-actions',
    /** Class name of the element that holds the active view */
    body = 'p-jsoneditor-body',
    /** Class name of the code and text view */
    source = 'p-jsoneditor-source',
    /** Class name of the tree and form view */
    tree = 'p-jsoneditor-tree',
    /** Class name of a row of the tree view */
    row = 'p-jsoneditor-row',
    /** Class name of the key of a row */
    key = 'p-jsoneditor-key',
    /** Class name of the value of a row */
    value = 'p-jsoneditor-value',
    /** Class name of the status bar */
    status = 'p-jsoneditor-status',
    /** Class name of the path shown in the status bar */
    path = 'p-jsoneditor-path',
    /** Class name added to the root while in full screen */
    fullscreen = 'p-jsoneditor-fullscreen'
}

export interface JsonEditorStyle extends BaseStyle {}
