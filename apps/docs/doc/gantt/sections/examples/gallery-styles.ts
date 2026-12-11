/* Styles of the Gantt examples gallery, ported from the original page. The previews are plain SVG markup, so their rules are scoped by element name. */
export const ganttExamplesGalleryStyles = `
.chart-examples-page { display: block; color: var(--text-color); }
.chart-examples-page .examples-header { margin-bottom: 2rem; }
.chart-examples-page .examples-header h1 { margin: 0px 0px 0.75rem; color: var(--high-contrast-text-color); font-size: 1.875rem; font-weight: 400; letter-spacing: -0.025em; line-height: 1.2; }
.chart-examples-page .examples-header p { margin: 0px; color: var(--text-secondary-color); font-size: 1.125rem; line-height: 1.6; max-width: 65ch; }
.chart-examples-page .examples-controls { margin-bottom: 1.5rem; }
.chart-examples-page .examples-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
.chart-examples-page .examples-search { display: flex; align-items: center; gap: 0.625rem; width: min(100%, 22rem); padding: 0px 0.875rem; border: 1px solid var(--border-color); border-radius: 8px; background: var(--card-background); color: var(--text-secondary-color); }
.chart-examples-page .examples-search input { width: 100%; min-width: 0px; min-height: 2.75rem; border: 0px; outline: 0px; background: none; color: var(--high-contrast-text-color); font-style: inherit; font-variant: inherit; font-weight: inherit; font-stretch: inherit; line-height: inherit; font-family: inherit; font-optical-sizing: inherit; font-size-adjust: inherit; font-kerning: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-language-override: inherit; font-size: 0.875rem; caret-color: var(--primary-color); }
.chart-examples-page .examples-search input::placeholder { color: var(--p-text-muted-color); }
.chart-examples-page .examples-search:focus-within { outline: 2px solid var(--focus-ring-color, var(--primary-color)); outline-offset: 2px; }
.chart-examples-page .examples-count { color: var(--text-secondary-color); font-size: 0.8125rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
.chart-examples-page .examples-filters { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.chart-examples-page .examples-filters button { display: inline-flex; align-items: center; gap: 0.5rem; min-height: 2.5rem; padding: 0.5rem 0.75rem; border: 1px solid transparent; border-radius: 6px; background: none; color: var(--text-color); font-style: inherit; font-variant: inherit; font-weight: inherit; font-stretch: inherit; line-height: inherit; font-family: inherit; font-optical-sizing: inherit; font-size-adjust: inherit; font-kerning: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-language-override: inherit; font-size: 0.8125rem; cursor: pointer; transition: background-color 0.15s ease-out, border-color 0.15s ease-out; }
.chart-examples-page .examples-filters button:hover { background: var(--hover-background); }
.chart-examples-page .examples-filters button.selected { background: var(--p-highlight-background); color: var(--p-highlight-color); border-color: var(--primary-color); }
@CSSSupportsRule (color: color-mix(in lab,red,red)) :: .chart-examples-page .examples-filters button.selected { border-color: color-mix(in srgb,var(--primary-color) 30%,transparent); }
.chart-examples-page .filter-count { color: var(--text-secondary-color); font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.chart-examples-page .selected .filter-count { color: inherit; }
.chart-examples-page .examples-grid { display: grid; grid-template-columns: repeat(3, minmax(0px, 1fr)); gap: 1.25rem; list-style: none; padding: 0px; margin: 0px; }
.chart-examples-page .examples-grid > li { min-width: 0px; }
.chart-examples-page .example-card { display: flex; flex-direction: column; height: 100%; padding: 1rem; border: 1px solid var(--border-color); border-radius: 8px; background: var(--card-background); text-decoration: none; transition: border-color 0.18s ease-out, transform 0.18s ease-out; }
.chart-examples-page .example-card:hover { border-color: var(--primary-color); transform: translateY(-1px); }
@CSSSupportsRule (color: color-mix(in lab,red,red)) :: .chart-examples-page .example-card:hover { border-color: color-mix(in oklab,var(--primary-color) 42%,var(--border-color)); }
.chart-examples-page .example-preview { display: grid; place-items: center; aspect-ratio: 640 / 400; min-height: 0px; padding: 0.875rem; margin-bottom: 1rem; border: 1px solid var(--border-color); border-radius: 8px; background: linear-gradient(135deg,var(--card-background),var(--card-background)); overflow: hidden; pointer-events: none; }
@CSSSupportsRule (color: color-mix(in lab,red,red)) :: .chart-examples-page .example-preview { background: linear-gradient(135deg,color-mix(in oklab,var(--card-background) 86%,var(--ground-background)),color-mix(in oklab,var(--card-background) 72%,var(--ground-background))); }
.chart-examples-page .example-svg { width: 100%; height: 100%; min-height: 0px; }
.chart-examples-page .example-details { padding: 0px; }
.chart-examples-page .example-type { display: inline-block; margin-bottom: 0.55rem; color: var(--p-highlight-color); font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace; font-size: 0.625rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.11em; }
.chart-examples-page .example-details h2 { display: flex; align-items: baseline; justify-content: space-between; gap: 0.75rem; margin: 0px 0px 0.55rem; color: var(--high-contrast-text-color); font-size: 1rem; font-weight: 700; line-height: 1.3; letter-spacing: -0.012em; }
.chart-examples-page .example-details h2 i { flex-shrink: 0; color: var(--text-secondary-color); font-size: 0.75rem; }
.chart-examples-page .example-card:hover h2 i { color: var(--primary-color); }
.chart-examples-page .example-details p { margin: 0px; color: var(--text-secondary-color); font-size: 0.8125rem; line-height: 1.6; }
.chart-examples-page .example-card:focus-visible, .chart-examples-page button:focus-visible { outline: 2px solid var(--focus-ring-color, var(--primary-color)); outline-offset: 3px; }
.chart-examples-page .examples-empty { grid-column: 1 / -1; padding: 4rem 1rem; text-align: center; color: var(--text-secondary-color); }
.chart-examples-page .examples-empty > i { font-size: 1.5rem; }
.chart-examples-page .examples-empty h2 { color: var(--high-contrast-text-color); margin: 1rem 0px 0.5rem; font-size: 1.125rem; font-weight: 500; }
.chart-examples-page .examples-empty p { margin: 0px 0px 1.25rem; }
.chart-examples-page .examples-empty button { min-height: 2.75rem; padding: 0.5rem 1rem; border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-color); background: var(--card-background); cursor: pointer; font: inherit; }
.chart-examples-page .examples-empty button:hover { background: var(--hover-background); }
@CSSMediaRule (max-width: 1100px) :: .chart-examples-page .examples-grid { grid-template-columns: repeat(2, minmax(0px, 1fr)); }
@CSSMediaRule (max-width: 560px) :: .chart-examples-page .examples-grid { grid-template-columns: minmax(0px, 1fr); }
@CSSMediaRule (max-width: 560px) :: .chart-examples-page .examples-toolbar { align-items: flex-start; flex-direction: column; gap: 0.75rem; }
@CSSMediaRule (max-width: 560px) :: .chart-examples-page .examples-search { width: 100%; }
@CSSMediaRule (max-width: 560px) :: .chart-examples-page .examples-header { margin-bottom: 1.5rem; }
@CSSMediaRule (prefers-reduced-motion: reduce) :: .chart-examples-page .example-card, .chart-examples-page .examples-filters button { transition: none; }
.chart-examples-page pui-chart-example-preview { display: block; width: 100%; height: 100%; min-height: 0px; }
.chart-examples-page .example-preview-status { display: grid; place-content: center; height: 100%; color: var(--text-secondary-color); font-size: 0.75rem; text-align: center; }
.chart-examples-page .examples-count { flex: 0 0 8ch; text-align: end; }
.chart-examples-page .example-preview { padding: 0.5rem; border: 0px; background: var(--p-content-hover-background); }
.chart-examples-page .example-type { margin-bottom: 0.5rem; color: var(--p-text-muted-color); font-family: inherit; font-size: 0.75rem; font-weight: 500; text-transform: none; letter-spacing: normal; }
.chart-examples-page .example-details h2 svg { color: var(--text-secondary-color); font-size: 0.75rem; }
.chart-examples-page .example-card:hover h2 svg { color: var(--primary-color); }
.chart-examples-page .examples-grid > li { scroll-margin-top: 6rem; }
.chart-examples-page svg[data-p-icon] { width: 1em; height: 1em; flex-shrink: 0; }

gantt-example-preview, gantt-example-preview svg { display: block; width: 100%; height: 100%; min-height: 0px; }
gantt-example-preview svg { --preview-surface: var(--p-content-background, var(--card-background)); --preview-hover: var(--p-content-hover-background, var(--card-background)); --preview-border: var(--p-content-border-color, var(--border-color)); --preview-text: var(--p-text-color, var(--text-color)); --preview-muted: light-dark(var(--p-surface-700, var(--preview-text)), var(--p-surface-300, var(--preview-text))); --preview-primary: var(--p-primary-color, var(--primary-color)); fill: var(--preview-text); font-size: 10px; }
gantt-example-preview text { dominant-baseline: central; }
gantt-example-preview .canvas { fill: var(--preview-surface); stroke: var(--preview-border); }
gantt-example-preview .header { fill: var(--preview-hover); }
gantt-example-preview .nonworking { fill: color-mix(in srgb,var(--p-text-muted-color, var(--preview-muted)) 8%,transparent); }
gantt-example-preview .featured { text-decoration-line: underline; text-decoration-thickness: initial; text-decoration-style: initial; text-decoration-color: var(--preview-primary); }
gantt-example-preview .grid { stroke: var(--preview-border); }
gantt-example-preview .selection { fill: var(--p-highlight-background, var(--preview-hover)); }
gantt-example-preview .date, gantt-example-preview .period { font-size: 9px; }
gantt-example-preview .date, gantt-example-preview .subtitle, gantt-example-preview .detail, gantt-example-preview .toolbar-note { fill: var(--preview-muted); }
gantt-example-preview .subtitle, gantt-example-preview .detail, gantt-example-preview .toolbar-note { font-size: 9px; }
gantt-example-preview .column, gantt-example-preview .period, gantt-example-preview .name, gantt-example-preview .bar-caption, gantt-example-preview .control-label { font-weight: 650; }
gantt-example-preview .summary-label { font-weight: 750; }
gantt-example-preview .switch { fill: var(--p-surface-500, var(--preview-muted)); }
gantt-example-preview .switch.on { fill: var(--p-toggleswitch-checked-background, var(--preview-primary)); }
gantt-example-preview .thumb { fill: var(--p-toggleswitch-handle-background, var(--preview-surface)); }
gantt-example-preview .button { fill: var(--preview-surface); stroke: var(--preview-border); }
gantt-example-preview .button.on { fill: var(--p-highlight-background, var(--preview-hover)); stroke: var(--preview-primary); }
gantt-example-preview .disabled { opacity: 0.6; }
gantt-example-preview .task { fill: var(--preview-primary); }
gantt-example-preview .progress { fill: light-dark(var(--p-primary-700, var(--preview-text)),var(--p-primary-300, var(--preview-muted))); }
gantt-example-preview .pill .task { fill: color-mix(in srgb,var(--preview-primary) 14%,var(--preview-surface)); stroke: var(--preview-primary); }
gantt-example-preview .outline .task { fill: none; stroke: var(--badge-text, var(--preview-muted)); stroke-width: 1.75; }
gantt-example-preview .outline.danger .task { stroke-dasharray: 4, 2; }
gantt-example-preview .outline .bar-badge-label, gantt-example-preview .outline .bar-caption { fill: var(--badge-text, var(--preview-text)); }
gantt-example-preview .progress-band .task { fill: color-mix(in srgb,var(--preview-primary) 26%,var(--preview-surface)); stroke: color-mix(in srgb,var(--preview-primary) 65%,var(--preview-border)); }
gantt-example-preview .crew-code .task { fill: var(--preview-text); }
gantt-example-preview .crew-code .bar-badge-label, gantt-example-preview .crew-code .bar-caption { fill: var(--preview-surface); }
gantt-example-preview .forecast .task { fill: color-mix(in srgb,var(--preview-muted) 22%,var(--preview-surface)); stroke: var(--preview-muted); }
gantt-example-preview .forecast .progress { fill: var(--preview-muted); }
gantt-example-preview .bar-caption, gantt-example-preview .bar-subtitle { fill: var(--preview-text); font-size: 9px; }
gantt-example-preview .bar-subtitle { fill: var(--preview-muted); font-size: 8px; }
gantt-example-preview .bar-badge { fill: var(--preview-primary); }
gantt-example-preview .bar-badge-label { fill: var(--preview-text); font-size: 8px; font-weight: 750; }
gantt-example-preview .pill .bar-badge-label { fill: var(--p-primary-contrast-color, var(--preview-surface)); }
gantt-example-preview .milestone { fill: var(--preview-primary); }
gantt-example-preview .gate { fill: var(--preview-text); font-size: 9px; font-weight: 750; }
gantt-example-preview .summary-bracket, gantt-example-preview .dependency { fill: none; stroke-linejoin: round; }
gantt-example-preview .summary { fill: var(--preview-muted); }
gantt-example-preview .summary-bracket, gantt-example-preview .flag { stroke: light-dark(var(--p-primary-700, var(--preview-text)),var(--p-primary-300, var(--preview-text))); stroke-width: 2; }
gantt-example-preview .flag { fill: light-dark(var(--p-primary-700, var(--preview-text)),var(--p-primary-300, var(--preview-text))); }
gantt-example-preview .dependency { stroke: var(--preview-muted); }
gantt-example-preview .baseline { fill: light-dark(var(--p-amber-700, var(--preview-muted)),var(--p-amber-300, var(--preview-muted))); }
gantt-example-preview .success { --badge-surface: light-dark(var(--p-green-100), var(--p-green-950)); --badge-text: light-dark(var(--p-green-900), var(--p-green-200)); }
gantt-example-preview .warning { --badge-surface: light-dark(var(--p-amber-100), var(--p-amber-950)); --badge-text: light-dark(var(--p-amber-900), var(--p-amber-200)); }
gantt-example-preview .danger { --badge-surface: light-dark(var(--p-red-100), var(--p-red-950)); --badge-text: light-dark(var(--p-red-900), var(--p-red-200)); }
gantt-example-preview .badge { fill: var(--badge-surface, var(--preview-hover)); }
gantt-example-preview .stamp .badge { fill: none; stroke: var(--preview-muted); stroke-dasharray: 2, 1; }
gantt-example-preview .badge-label { fill: var(--badge-text, var(--preview-text)); font-size: 9px; font-weight: 650; }
gantt-example-preview .meter-track { fill: var(--preview-border); }
gantt-example-preview .meter-fill { fill: light-dark(var(--p-primary-700, var(--preview-text)),var(--p-primary-300, var(--preview-text))); }
gantt-workflow-preview, gantt-workflow-preview svg { display: block; width: 100%; height: 100%; min-height: 0px; }
gantt-workflow-preview svg { --preview-surface: var(--p-content-background, var(--card-background)); --preview-hover: var(--p-content-hover-background, var(--card-background)); --preview-border: var(--p-content-border-color, var(--border-color)); --preview-text: var(--p-text-color, var(--text-color)); --preview-muted: light-dark(var(--p-surface-700, var(--preview-text)), var(--p-surface-300, var(--preview-text))); --preview-primary: var(--p-primary-color, var(--primary-color)); --preview-warning: light-dark(var(--p-amber-700, var(--preview-muted)), var(--p-amber-300, var(--preview-muted))); fill: var(--preview-text); font-size: 13px; }
gantt-workflow-preview text { dominant-baseline: central; }
gantt-workflow-preview .heading { font-size: 15px; font-weight: 700; }
gantt-workflow-preview .small { fill: var(--preview-muted); font-size: 12px; }
gantt-workflow-preview .panel, gantt-workflow-preview .field { fill: var(--preview-surface); stroke: var(--preview-border); }
gantt-workflow-preview .shade { fill: var(--preview-hover); }
gantt-workflow-preview .accent { fill: var(--p-highlight-background, var(--preview-hover)); stroke: color-mix(in srgb,var(--preview-primary) 45%,var(--preview-border)); }
gantt-workflow-preview .primary { fill: color-mix(in srgb,var(--preview-primary) 76%,var(--preview-surface)); }
gantt-workflow-preview .manual { fill: var(--preview-hover); stroke: var(--preview-muted); }
gantt-workflow-preview .rule, gantt-workflow-preview .connector, gantt-workflow-preview .baseline, gantt-workflow-preview .capacity, gantt-workflow-preview .focus { fill: none; }
gantt-workflow-preview .rule { stroke: var(--preview-border); }
gantt-workflow-preview .connector { stroke: var(--preview-muted); }
gantt-workflow-preview .baseline, gantt-workflow-preview .capacity { stroke: var(--preview-warning); stroke-width: 1.5; }
gantt-workflow-preview .capacity { stroke-dasharray: 5, 3; }
gantt-workflow-preview .warning, gantt-workflow-preview .warning-text { fill: var(--preview-warning); }
gantt-workflow-preview .warning-text { font-size: 12px; font-weight: 650; }
gantt-workflow-preview .focus { stroke: var(--preview-primary); stroke-width: 2; }
`;
