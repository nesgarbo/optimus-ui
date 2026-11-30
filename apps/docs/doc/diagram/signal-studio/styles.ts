export const signalStyles = `
.signal-studio {border-radius:inherit; --signal-surface: var(--p-content-background); --signal-border: var(--p-content-border-color); color: var(--p-text-color); container-type: inline-size; }
.signal-studio * { box-sizing: border-box; }
.signal-studio h3, .signal-studio h4, .signal-studio p { margin: 0; }
.signal-shell { border-radius:inherit; overflow: hidden; background: var(--signal-surface); }
.signal-studio.signal-expanded { position: fixed; inset: 12px; z-index: 900; padding: 0; background: var(--signal-surface); border-radius: 14px; box-shadow: 0 12px 70px #0004; }
.signal-expanded .signal-shell { height: 100%; overflow: auto; }
.signal-expanded .signal-header { position: sticky; top: 0; z-index: 5; background: var(--signal-surface); }
.signal-header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 1.2rem 1.25rem 1rem; flex-wrap: wrap; }
.signal-header h3 { font-size: 1.25rem; font-weight: 650; letter-spacing: -.025em; }
.signal-header p { font-size: .82rem; color: var(--p-text-muted-color); margin-top: .25rem; }
.signal-header-actions { display: flex; gap: .5rem; align-items: center; flex-wrap: wrap; }
.signal-header-actions .p-select { min-width: 10.5rem; }
.signal-monitor { display: grid; grid-template-columns: minmax(0, 2fr) minmax(115px,1fr); margin: 0 1.25rem; border-radius: 6px; background: var(--p-surface-50); }
.p-dark .signal-monitor { background: var(--p-surface-950); }
.signal-scope { padding: .7rem .9rem; min-width: 0; }
.signal-scope + .signal-scope { border-left: 1px solid var(--signal-border); }
.signal-scope-head { display: flex; gap: .5rem; align-items: baseline; justify-content: space-between; font-size: .8125rem; color: var(--p-text-muted-color); }
.signal-scope-head strong { color: var(--p-text-color); font-weight: 550; }
.signal-scope svg { display: block; width: 100%; height: 92px; overflow: visible; }
.signal-scope-grid { stroke: var(--signal-border); fill: none; stroke-width: .7; }
.signal-wave { fill: none; stroke: var(--p-primary-color); stroke-width: 1.7; vector-effect: non-scaling-stroke; }
.signal-spectrum { fill: var(--p-primary-color); }
.signal-readout { display: flex; gap: .8rem; flex-wrap: wrap; font-variant-numeric: tabular-nums; font-size: .8125rem; color: var(--p-text-muted-color); }
.signal-status { min-height: 2.5rem; padding: .65rem 1.25rem; font-size: .76rem; color: var(--p-text-muted-color); }
.signal-status[data-problem="true"] { color: var(--p-orange-700); }
.p-dark .signal-status[data-problem="true"] { color: var(--p-orange-300); }
.signal-workspace { display: grid; grid-template-columns: minmax(0, 1fr) 256px; border-top: 1px solid var(--signal-border); }
.signal-bay { min-width: 0; position: relative; background: var(--p-surface-50); }
.p-dark .signal-bay { background: var(--p-surface-950); }
.signal-navigation { min-height: 47px; display: flex; gap: .15rem; padding: .35rem .5rem; align-items: center; flex-wrap: wrap; background: var(--signal-surface); border-bottom: 1px solid var(--signal-border); }
.signal-navigation .p-select { min-width: 9.8rem; max-width: 13rem; margin-right: auto;  }
.signal-nav-divider { width: 1px; height: 1.1rem; background: var(--signal-border); margin: 0 .3rem; }
.signal-viewport { height: 424px; position: relative; }
.signal-viewport p-diagram-viewport { display: block; width: 100%; height: 100%; }
.signal-bay-key { display: flex; gap: 1rem; flex-wrap: wrap; padding: .55rem .8rem; border-top: 1px solid var(--signal-border); font-size: .75rem; color: var(--p-text-muted-color); }
.signal-bay-key span { display: inline-flex; align-items: center; gap: .3rem; }
.signal-socket-dot { width: 7px; height: 7px; border: 1.5px solid currentColor; border-radius: 50%; display: inline-block; }
.signal-module { min-height: 0; overflow: hidden; height: 100%; width: 100%; display: flex; flex-direction: column; padding: 16px; border: 1px solid var(--signal-border); border-radius: var(--p-diagram-node-border-radius, 8px); background: var(--signal-surface); color: var(--p-text-color); }
.signal-module[data-selected="true"] { border-color: var(--p-primary-color); }
.signal-module-head { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
.signal-module-name { font-weight: 650; font-size: calc(14px / var(--signal-zoom, 1)); line-height: 1.2; letter-spacing: -.02em; }
.signal-overview .signal-module-code, .signal-overview .signal-module-sockets { display: none; }
.signal-module-code { color: var(--p-text-muted-color); font-size: 10px; font-variant-numeric: tabular-nums; }
.signal-module signal-face { display: block; flex: 1; min-height: 0; max-height: 84px; margin: 10px 0 8px; }
.signal-module-head, .signal-module-readout, .signal-module-footer { flex-shrink: 0; }
.signal-face { display: block; width: 100%; height: 100%; color: var(--p-primary-color); }
.signal-face rect, .signal-face circle { fill: currentColor; }
.signal-face .signal-face-current { fill: var(--p-text-color); }
.signal-face-grid { fill: none; stroke: var(--signal-border); stroke-width: .7; }
.signal-face-line, .signal-face-wire, .signal-face-ring { fill: none !important; stroke: currentColor; stroke-width: 2; }
.signal-face-wire { stroke-width: 1; }
.signal-face text { fill: var(--p-text-muted-color); font-size: 9px; }
.signal-module-readout { font-size: calc(12px / var(--signal-zoom, 1)); color: var(--p-text-muted-color); min-height: 22px; font-variant-numeric: tabular-nums; }
.signal-module-footer { display: flex; align-items: center; justify-content: space-between; margin-top: auto; gap: 4px; }
.signal-module-sockets { font-size: 9px; line-height: 1.6; color: var(--p-text-muted-color); max-width: 128px; }
.signal-module .p-button { width: calc(26px / var(--signal-zoom, 1)); height: calc(26px / var(--signal-zoom, 1)); padding: 6px; margin-left: auto; }
.signal-module .p-button signal-icon { transform: scale(calc(1 / var(--signal-zoom,1))); }
.signal-inspector { border-left: 1px solid var(--signal-border); padding: 1rem; background: var(--signal-surface); min-width: 0; }
.signal-inspector-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.signal-inspector h4 { font-size: .96rem; font-weight: 650; }
.signal-inspector > p { color: var(--p-text-muted-color); font-size: .76rem; line-height: 1.5; margin: .35rem 0 1rem; }
.signal-control { margin: 1.1rem 0; }
.signal-control-label { display: flex; justify-content: space-between; align-items: baseline; gap: .6rem; margin-bottom: .75rem; font-size: .77rem; }
.signal-control-label output { font-variant-numeric: tabular-nums; color: var(--p-text-muted-color); }
.signal-control .p-slider { margin: 0 .35rem; }
.signal-control .p-select { width: 100%; }
.signal-cables { border-top: 1px solid var(--signal-border); margin-top: 1.3rem; padding-top: .4rem; }
.signal-cables h5 { font-size: .76rem; font-weight: 600; margin: .6rem 0; }
.signal-cable-input { display: grid; gap: .35rem; margin: .7rem 0; font-size: .73rem; }
.signal-cable-input .p-select { width: 100%;  }
.signal-inspector-hint { color: var(--p-text-muted-color); font-size: .8125rem; line-height: 1.5; margin-top: 1rem; }
.signal-sequence { display: grid; grid-template-columns: auto minmax(0,1fr); gap: 1rem; padding: 1rem 1.25rem; border-top: 1px solid var(--signal-border); align-items: center; }
.signal-sequence-title { font-size: .78rem; font-weight: 600; }
.signal-sequence-title span { display: block; color: var(--p-text-muted-color); font-size: .8125rem; font-weight: 400; margin-top: .25rem; }
.signal-steps { display: grid; grid-template-columns: repeat(8,minmax(0,1fr)); gap: .35rem; }
.signal-step.p-button {  min-width: 0; display: flex; gap: .2rem;  background: var(--signal-surface); color: var(--p-text-color); border: 1px solid var(--signal-border); box-shadow: none; }
.signal-step small { color: var(--p-text-muted-color); font-size: .62rem; }
.signal-step[data-playing="true"] { box-shadow: inset 0 -3px var(--p-primary-color); }
.signal-step[aria-pressed="true"] { border-color: var(--p-primary-color); background: color-mix(in srgb,var(--p-primary-color) 8%,var(--signal-surface)); }
.signal-note-edit { grid-column: 2; display: flex; align-items: center; gap: .65rem; font-size: .75rem; }
.signal-note-edit .p-select { min-width: 6rem;  }
.signal-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .7rem; align-items: center; padding: .65rem 1.25rem; border-top: 1px solid var(--signal-border); font-size: .8125rem; color: var(--p-text-muted-color); }
@container (min-width: 821px) { .signal-expanded .signal-viewport { height: max(250px, calc(100dvh - 430px)); } .signal-expanded .signal-scope svg { height: 65px; } .signal-expanded .signal-header { padding-top: .8rem; padding-bottom: .8rem; } .signal-expanded .signal-inspector { max-height: max(328px,calc(100dvh - 352px)); overflow-y: auto; } }
@container (max-width: 820px) { .signal-workspace { grid-template-columns: minmax(0,1fr); } .signal-inspector { border-left: 0; border-top: 1px solid var(--signal-border); display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 0 1.4rem; } .signal-inspector-head,.signal-inspector > p,.signal-cables,.signal-inspector-hint { grid-column: 1 / -1; } .signal-cables { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 0 .7rem; } .signal-cables h5 { grid-column: 1 / -1; } .signal-viewport { height: 350px; } .signal-sequence { grid-template-columns: minmax(0,1fr); gap: .7rem; } .signal-note-edit { grid-column: 1; } .signal-sequence-title span { display: inline; margin-left: .5rem; } }
@container (max-width: 460px) { .signal-header { padding: 1rem; gap: .75rem; } .signal-header-actions { width: 100%; } .signal-header-actions .p-select { min-width: 8rem; flex: 1; } .signal-monitor { margin: 0 1rem; grid-template-columns: minmax(0,1fr); } .signal-scope + .signal-scope { display: none; } .signal-readout { gap: .6rem; } .signal-viewport { height: 315px; } .signal-navigation .p-select { min-width: 100%; max-width: none; margin-bottom: .2rem; } .signal-inspector { padding: 1rem; gap: 0 1rem; } .signal-cables { grid-template-columns: minmax(0,1fr); } .signal-sequence { padding: 1rem; } .signal-steps { grid-template-columns: repeat(4,minmax(0,1fr)); gap: .2rem; } .signal-note-edit { flex-wrap: wrap; } .signal-footer { padding: .6rem 1rem; } .signal-footer .p-button { flex: none; white-space: nowrap; } }
@media (prefers-reduced-motion: reduce) { .signal-studio *, .signal-studio *::before, .signal-studio *::after { transition: none !important; animation: none !important; } }

.signal-studio .p-button:not(p-diagram-node *) {
    min-block-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.5rem) + 2px);
}
`;
