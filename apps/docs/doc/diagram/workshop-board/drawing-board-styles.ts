export const drawingBoardStyles = `
.drawing-board {
    display: block; min-width: 0; border-radius: inherit; overflow: hidden;
    color: var(--p-text-color); background: var(--p-content-background);
    --drawing-muted: var(--p-text-muted-color);
    --drawing-border: var(--p-content-border-color);
    --drawing-canvas: light-dark(var(--p-surface-50), var(--p-surface-950));
    --drawing-ink: var(--p-text-color);
    --drawing-paper: light-dark(var(--p-surface-100), var(--p-surface-200));
    --drawing-paper-text: var(--p-surface-950);
    --p-diagram-canvas-background: var(--drawing-canvas);
    --p-diagram-node-background: transparent;
    --p-diagram-node-border-color: var(--drawing-ink);
}
.drawing-board :is(h3, h4, p) { margin: 0; }
.drawing-board-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 20px; }
.drawing-board-header h3 { font-size: 18px; font-weight: 650; letter-spacing: -.025em; line-height: 1.35; }
.drawing-board-header p { margin-top: 4px; color: var(--drawing-muted); font-size: 12px; }
.drawing-board-actions { display: flex; gap: 4px; flex-shrink: 0; }
.drawing-board-actions button { gap: 6px; }
.drawing-board-tools { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; padding: 8px 16px; border-block: 1px solid var(--drawing-border); }
.drawing-board-tool-group, .drawing-board-options, .drawing-board-history, .drawing-board-view { display: flex; align-items: center; gap: 4px; }
.drawing-board-tool-group + .drawing-board-tool-group { border-inline-start: 1px solid var(--drawing-border); padding-inline-start: 12px; }
.drawing-board-tools svg { width: 20px; height: 20px; }
.drawing-board button { border-radius: 6px; }
.drawing-board button[aria-pressed='true'] { color: var(--p-primary-color); background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-content-background)); }
.drawing-board button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
.drawing-board-options { margin-inline-start: auto; }
.drawing-board .drawing-board-style-toggle { display: none; }
.drawing-board-options button { gap: 8px; }
.drawing-board-snap span { font-size: 11px; font-weight: 600; }
.drawing-board-workspace { display: grid; grid-template-columns: 168px minmax(0, 1fr); }
.drawing-board-style { display: flex; flex-direction: column; gap: 22px; padding: 20px 16px; border-inline-end: 1px solid var(--drawing-border); min-width: 0; }
.drawing-board-style-heading h4 { font-size: 13px; font-weight: 600; }
.drawing-board-style-heading > span { display: block; font-size: 11px; color: var(--drawing-muted); margin-top: 3px; }
.drawing-board-style fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.drawing-board-style legend { font-size: 12px; margin-bottom: 8px; padding: 0; color: var(--drawing-muted); }
.drawing-board-style fieldset:disabled { opacity: .45; }
.drawing-board-style button { cursor: pointer; }
.drawing-board-style button:disabled { cursor: default; }
.drawing-board-swatches { display: flex; flex-wrap: wrap; gap: 4px; }
.drawing-board-swatches button { display: grid; place-items: center; aspect-ratio: 1; padding-inline: var(--p-button-padding-y, 0.5rem); border: 1px solid transparent; background: transparent; }
.drawing-board-swatches button[aria-pressed='true'] { border-color: var(--drawing-ink); background: transparent; }
.drawing-board-swatches button > span { display: block; width: 18px; height: 18px; border-radius: 50%; background: var(--drawing-ink); }
.drawing-board [data-ink='blue'], .drawing-board p-diagram-node:has([data-ink='blue']) { --drawing-ink: light-dark(var(--p-blue-700), var(--p-blue-300)); --drawing-paper: light-dark(var(--p-blue-100), var(--p-blue-200)); --drawing-paper-text: var(--p-blue-950); }
.drawing-board [data-ink='green'], .drawing-board p-diagram-node:has([data-ink='green']) { --drawing-ink: light-dark(var(--p-emerald-700), var(--p-emerald-300)); --drawing-paper: light-dark(var(--p-emerald-100), var(--p-emerald-200)); --drawing-paper-text: var(--p-emerald-950); }
.drawing-board [data-ink='amber'], .drawing-board p-diagram-node:has([data-ink='amber']) { --drawing-ink: light-dark(var(--p-amber-800), var(--p-amber-300)); --drawing-paper: light-dark(var(--p-amber-100), var(--p-amber-200)); --drawing-paper-text: var(--p-amber-950); }
.drawing-board-segment { display: flex; min-width: max-content; align-items: center; padding: 3px; background: var(--drawing-canvas); border: 1px solid var(--drawing-border); border-radius: 8px; }
.drawing-board-segment button { flex: 1 0 auto; border: 0; color: var(--drawing-muted); background: transparent; min-width: 0; }
.drawing-board-segment button[aria-pressed='true'] { color: var(--p-text-color); background: var(--p-content-background); font-weight: 600; }
.drawing-board-segment svg { width: 24px; height: 16px; margin: auto; }
.drawing-board-selection-actions { display: flex; flex-direction: column; gap: 4px; margin-top: auto; }
.drawing-board-selection-actions diagram-showcase-icon { width: var(--p-button-font-size, 1rem); height: var(--p-button-font-size, 1rem); }
.drawing-board-selection-actions button { justify-content: center; width: 100%; gap: 6px; white-space: nowrap; }
.drawing-board-canvas { position: relative; height: 540px; min-width: 0; background: var(--drawing-canvas); }
.drawing-board p-diagram-viewport { display: block; height: 100%; min-height: 0; }
.drawing-board p-diagram-node { --p-diagram-node-border-color: var(--drawing-ink); }
.drawing-board p-diagram-node:has([data-fill='tint']) { --p-diagram-node-background: color-mix(in srgb, var(--drawing-ink) 10%, var(--drawing-canvas)); }
.drawing-board p-diagram-node:has([data-kind='note']) { --p-diagram-node-background: var(--drawing-paper); --p-diagram-node-border-color: transparent; --p-diagram-node-border-radius: 2px; }
.drawing-board p-diagram-node:has([data-kind='note']) > .p-diagram-node-shape { filter: drop-shadow(0 3px 4px color-mix(in srgb, var(--p-surface-950) 16%, transparent)); }
.drawing-board p-diagram-node:has([data-kind='text']) { --p-diagram-node-background: transparent; --p-diagram-node-border-color: transparent; --p-diagram-node-border-radius: 0px; }
.drawing-board p-diagram-node:has([data-weight='1']) { --p-diagram-node-border-width: 1px; }
.drawing-board p-diagram-node:has([data-weight='2']) { --p-diagram-node-border-width: 2px; }
.drawing-board p-diagram-node:has([data-weight='3']) { --p-diagram-node-border-width: 3px; }
.drawing-board-node, .drawing-ink { display: flex; width: 100%; height: 100%; min-width: 0; }
.drawing-ink { align-items: center; justify-content: center; box-sizing: border-box; padding: 16px; color: var(--drawing-ink); font-weight: 500; line-height: 1.35; text-align: center; }
.drawing-ink[data-kind='diamond'] { width: calc(50% - 12px); height: calc(50% - 12px); margin: auto; padding: 0; }
.drawing-ink[data-kind='ellipse'] { width: calc(70% - 12px); height: calc(70% - 12px); margin: auto; padding: 0; }
.drawing-ink[data-kind='text'] { padding: 4px; text-align: start; justify-content: flex-start; }
.drawing-ink[data-kind='note'] { text-align: start; align-items: flex-start; justify-content: flex-start; padding: 20px; color: var(--drawing-paper-text); }
.drawing-ink > span { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; max-width: 100%; }
.drawing-ink textarea { width: 100%; height: 100%; min-width: 0; padding: 0; border: 0; resize: none; outline: none; background: transparent; color: inherit; font: inherit; text-align: inherit; caret-color: var(--p-primary-color); }
.drawing-ink textarea::selection { background: color-mix(in srgb, var(--p-primary-color) 25%, transparent); }
.drawing-board-bottom { display: flex; align-items: center; gap: 12px; padding: 6px 12px; border-block-start: 1px solid var(--drawing-border); }
.drawing-board-guidance { flex: 1; min-width: 0; font-size: 11px; color: var(--drawing-muted); text-align: center; }
.drawing-board-view { margin-inline-start: auto; }
.drawing-board-view > span { font-size: 12px; min-width: 38px; text-align: center; color: var(--drawing-muted); font-variant-numeric: tabular-nums; }
.drawing-board-empty { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 24px; pointer-events: none; text-align: center; }
.drawing-board-empty strong { font-size: 20px; font-weight: 500; }
.drawing-board-empty span { max-width: 26ch; font-size: 13px; color: var(--drawing-muted); }
@media (max-width: 800px) {
    .drawing-board-workspace { grid-template-columns: 148px minmax(0, 1fr); }
    .drawing-board-style { padding-inline: 12px; }
    .drawing-board-swatches { gap: 0; }
    .drawing-board-guidance { display: none; }
}
@media (max-width: 600px) {
    .drawing-board-header { padding: 14px 12px; gap: 8px; }
    .drawing-board-header h3 { font-size: 16px; }
    .drawing-board-header p { max-width: 24ch; line-height: 1.5; }
    .drawing-board-actions { gap: 0; }
    .drawing-board-actions diagram-showcase-icon { display: none; }
    .drawing-board-tools { padding: 6px 8px; gap: 2px; }
    .drawing-board-tool-group { display: contents; }
    .drawing-board-options { width: 100%; justify-content: flex-end; }
    .drawing-board-workspace { display: flex; flex-direction: column; }
    .drawing-board .drawing-board-style-toggle { display: inline-flex; margin-inline-end: auto; }
    .drawing-board-style { display: none; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 16px; padding: 12px; border-inline-end: 0; border-block-end: 1px solid var(--drawing-border); }
    .drawing-board-style-open .drawing-board-style { display: grid; }
    .drawing-board-style-heading { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; }
    .drawing-board-style-heading > span { margin-top: 0; }
    .drawing-board-style legend { margin-bottom: 6px; }
    .drawing-board-swatches { gap: 4px; }
    .drawing-board-selection-actions { grid-column: 1 / -1; flex-direction: row; margin-top: 0; }
    .drawing-board-selection-actions button { flex: 1; width: auto; }
    .drawing-board-canvas { height: 400px; }
    .drawing-board-bottom { padding: 6px; gap: 4px; }
    .drawing-board-history, .drawing-board-view { gap: 0; }
}
@media (max-width: 600px) {
    .drawing-board-workshop .drawing-board-style {
        display: flex; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 16px; padding: 10px 12px;
    }
    .drawing-board-workshop .drawing-board-style-heading { display: none; }
    .drawing-board-workshop .drawing-board-style fieldset { flex-shrink: 0; }
    .drawing-board-workshop .drawing-board-selection-actions { flex-direction: row; flex-shrink: 0; align-self: flex-end; }
    .drawing-board-workshop .drawing-board-selection-actions button { width: auto; }
}
.drawing-board .p-button:not(p-diagram-node *) {
    min-block-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.5rem) + 2px);
}
`;
