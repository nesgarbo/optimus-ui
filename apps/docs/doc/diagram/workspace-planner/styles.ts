export const plannerStyles = `
.workspace-planner {border-radius:inherit;
    --studio-surface: var(--p-content-background);
    --studio-ground: light-dark(var(--p-surface-50),var(--p-surface-950));
    --studio-line: var(--p-content-border-color);
    --studio-ink: var(--p-text-color);
    --studio-muted: var(--p-text-muted-color);
    --studio-accent: var(--p-primary-color);
    --studio-tint: color-mix(in srgb,var(--studio-accent) 8%,var(--studio-surface));
    --p-diagram-node-background: var(--studio-surface);
    --p-diagram-node-border-color: var(--studio-ink);
    --p-diagram-selection: var(--studio-accent);
    --p-diagram-color: var(--studio-ink);
    font-size: 13px; line-height: 1.5; color: var(--studio-ink); background: var(--studio-surface); min-width: 0; isolation: isolate;
}
.workspace-planner * { box-sizing: border-box; }
.workspace-planner :focus-visible { outline: 2px solid var(--studio-accent); outline-offset: 3px; }
.workspace-planner ::selection { background: var(--studio-tint); }
.workspace-planner input { caret-color: var(--studio-accent); font-variant-numeric: tabular-nums; }
.workspace-planner h3,.workspace-planner h4,.workspace-planner p { margin: 0; }
.workspace-planner h3 { font-size: 22px; font-weight: 650; letter-spacing: -.025em; }
.workspace-planner .planner-header { padding: 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; border-bottom: 1px solid var(--studio-line); }
.workspace-planner .planner-header p { color: var(--studio-muted); margin-top: 3px; }
.workspace-planner .planner-palette { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.workspace-planner .planner-options { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; padding: 12px 16px; border-bottom: 1px solid var(--studio-line); font-size: 13px; }
.workspace-planner .planner-object-choice { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-width: 0; max-width: 100%; }
.workspace-planner .planner-object-choice p-select { width: 164px; max-width: 100%; }
.workspace-planner .planner-display { display: flex; flex-wrap: wrap; gap: 12px; }
.workspace-planner .planner-toggle { display: flex; gap: 6px; align-items: center; min-height: 44px; }
.workspace-planner .planner-feedback { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 16px; min-height: 54px; font-size: 13px; }
.workspace-planner .planner-feedback strong { font-weight: 600; white-space: nowrap; }
.workspace-planner .planner-feedback > span { flex: 1; }
.workspace-planner .planner-feedback button { flex: none; }
.workspace-planner .planner-workbench { position: relative; display: grid; grid-template-columns: minmax(0,1fr); border-top: 1px solid var(--studio-line); border-bottom: 1px solid var(--studio-line); }
.workspace-planner .planner-workbench.planner-inspecting { grid-template-columns: minmax(0,1fr); }
.workspace-planner .planner-canvas { min-width: 0; height: 620px; background: var(--studio-ground); position: relative; }
.workspace-planner p-diagram-viewport { height: calc(100% - 64px); background: var(--studio-ground); }
.workspace-planner .planner-floor { width: 100%; height: 100%; overflow: visible; }
.workspace-planner .p-diagram-node[data-node-type=studio-floor] > .p-diagram-node-shape { opacity: 0; }
.workspace-planner .planner-floor-ground { fill: var(--studio-surface); stroke: none; }
.workspace-planner .planner-zone { fill: var(--studio-tint); stroke: var(--studio-line); stroke-width: 1; stroke-dasharray: 3 7; }
.workspace-planner .planner-zone-name { font-size: 20px; font-weight: 600; fill: var(--studio-ink); }
.workspace-planner .planner-walls { fill: none; stroke: var(--studio-ink); stroke-width: 7; stroke-linecap: square; opacity: .6; }
.workspace-planner .planner-door { fill: none; stroke: var(--studio-muted); stroke-width: 1.5; }
.workspace-planner .planner-window { fill: none; stroke: var(--studio-accent); stroke-width: 4; }
.workspace-planner .planner-scale { font-size: 16px; fill: var(--studio-muted); }
.workspace-planner .p-diagram-node[data-node-type=symbol] { border-radius: 9px; }
.workspace-planner .planner-object-label { position: absolute; display: inline-flex; gap: 4px; align-items: center; font-size: 13px; line-height: 16px; font-weight: 500; white-space: nowrap; transform-origin: center top; color: var(--studio-ink); pointer-events: none; padding: 0 3px; background: var(--studio-surface); border-radius: 3px; }
.workspace-planner .planner-object-label .diagram-demo-icon { font-size: 10px; }
.workspace-planner .planner-label-selected { color: var(--studio-ink); background: var(--studio-tint); font-weight: 650; }
.workspace-planner .planner-tools { display: flex; gap: 2px; align-items: center; position: absolute; left: 16px; bottom: 12px; padding: 5px; background: var(--studio-surface); border: 1px solid var(--studio-line); border-radius: 12px; max-width: calc(100% - 32px); flex-wrap: wrap; }
.workspace-planner .planner-tools [aria-pressed=true] { background: var(--studio-tint); color: var(--studio-ink); }
.workspace-planner .planner-tool-divider { height: 20px; width: 1px; background: var(--studio-line); margin: 0 4px; }
.workspace-planner .planner-inspector { position: absolute; z-index: 5; inset: 12px 12px 76px auto; width: min(280px, calc(100% - 24px)); background: var(--studio-surface); border: 1px solid var(--studio-line); border-radius: 12px; min-width: 0; border-left: 1px solid var(--studio-line); padding: 12px 14px; max-height: 620px; overflow: auto; scrollbar-color: var(--studio-muted) var(--studio-ground); scrollbar-width: thin; animation: studio-inspect 180ms cubic-bezier(.16,1,.3,1) both; }
.workspace-planner .planner-inspector-heading { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
.workspace-planner h4 { font-size: 14px; font-weight: 650; }
.workspace-planner .planner-policy { color: var(--studio-muted); font-size: 13px; margin: 8px 0 16px; overflow-wrap: anywhere; }
.workspace-planner .planner-inspector form { display: grid; gap: 8px; padding: 14px 0; border-top: 1px solid var(--studio-line); }
.workspace-planner .planner-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.workspace-planner .planner-inspector label { display: grid; gap: 5px; font-size: 13px; }
.workspace-planner .planner-inspector input { width: 100%; min-width: 0; font-size: 13px; padding: 8px; }
.workspace-planner .planner-angle { grid-template-columns: 1fr 90px; align-items: center; }
.workspace-planner .planner-inspector form button { justify-self: start; }
.workspace-planner .planner-inspector form p,.workspace-planner .planner-inspector-note { font-size: 13px; color: var(--studio-muted); }
.workspace-planner .planner-nudge { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; padding: 4px 0 14px; }
.workspace-planner .planner-nudge span { width: 100%; font-size: 13px; margin-bottom: 3px; }

.workspace-planner .planner-arrange { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 0; border-top: 1px solid var(--studio-line); }
.workspace-planner .planner-summary { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 14px 16px; min-height: 82px; }
.workspace-planner .planner-summary strong { font-size: 13px; font-weight: 650; display: block; }
.workspace-planner .planner-summary span { font-size: 13px; color: var(--studio-muted); }
.workspace-planner .planner-summary p { font-size: 13px; font-variant-numeric: tabular-nums; }
@keyframes studio-inspect { from { clip-path: inset(0 0 8% 0); } to { clip-path: inset(0); } }
@media (prefers-reduced-motion: reduce) { .workspace-planner .planner-inspector { animation: none; } }
@media (max-width: 800px) { .workspace-planner .planner-workbench.planner-inspecting { grid-template-columns: minmax(0,1fr); } .workspace-planner .planner-inspector { max-height: none; } }
@media (max-width: 600px) {
    .workspace-planner .planner-header { padding: 16px; gap: 12px; }
    .workspace-planner .planner-palette { gap: 6px; }
    .workspace-planner .planner-options { padding: 12px; gap: 10px; }
    .workspace-planner .planner-display { gap: 10px; }
    .workspace-planner .planner-feedback { padding: 10px 12px; flex-wrap: wrap; gap: 4px; }
    .workspace-planner .planner-feedback > span { flex-basis: 100%; }
    .workspace-planner .planner-feedback button { margin-left: -8px; }
    .workspace-planner .planner-canvas { height: 490px; }
    .workspace-planner .planner-tools { left: 10px; bottom: 10px; max-width: calc(100% - 20px); gap: 0; padding: 4px; }
    .workspace-planner .planner-tool-divider { margin: 0 2px; }
    .workspace-planner .planner-summary { padding: 12px; gap: 8px; }
}

.workspace-planner .p-button:not(p-diagram-node *) {
    min-block-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.5rem) + 2px);
}
`;
