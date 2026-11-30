export const style = /*css*/ `
    .p-diagram-editor-ui {
        display: block;
        position: relative;
        container-type: inline-size;
        background: dt('diagram.background');
        color: dt('diagram.color');
        border: 1px solid dt('diagram.border.color');
        border-radius: dt('diagram.border.radius');
        font-family: dt('diagram.font.family');
        overflow: hidden;
    }

    .p-diagram-editor-grid {
        position: relative;
        display: grid;
        grid-template-columns: 0 minmax(0, 1fr) 0;
        grid-template-rows: auto auto auto minmax(var(--diagram-editor-canvas-height, 27rem), 1fr);
        grid-template-areas:
            'toolbar toolbar toolbar'
            'utilities utilities utilities'
            'status status status'
            'start canvas end';
        min-height: var(--diagram-editor-height, 43rem);
    }

    .p-diagram-editor-grid:has(> [diagrameditorstart]:not([data-collapsible])),
    .p-diagram-editor-grid:has(> p-diagram-palette-ui) {
        grid-template-columns: var(--diagram-panel-width, dt('diagram.panel.width')) minmax(0, 1fr) 0;
    }

    .p-diagram-editor-grid:has(> [diagrameditorend]:not([data-collapsible])),
    .p-diagram-editor-grid:has(> p-diagram-inspector-ui) {
        grid-template-columns: 0 minmax(0, 1fr) var(--diagram-inspector-width, dt('diagram.panel.inspector.width'));
    }

    .p-diagram-editor-grid:is(:has(> [diagrameditorstart]:not([data-collapsible])), :has(> p-diagram-palette-ui)):is(:has(> [diagrameditorend]:not([data-collapsible])), :has(> p-diagram-inspector-ui)) {
        grid-template-columns: var(--diagram-panel-width, dt('diagram.panel.width')) minmax(0, 1fr) var(--diagram-inspector-width, dt('diagram.panel.inspector.width'));
    }

    .p-diagram-editor-ui[data-density='compact'] .p-diagram-editor-grid:has(> [diagrameditorstart]:not([data-collapsible])),
    .p-diagram-editor-ui[data-density='compact'] .p-diagram-editor-grid:has(> p-diagram-palette-ui) {
        grid-template-columns: var(--diagram-panel-width, 14rem) minmax(0, 1fr) 0;
    }

    .p-diagram-editor-ui[data-density='compact'] .p-diagram-editor-grid:has(> [diagrameditorend]:not([data-collapsible])),
    .p-diagram-editor-ui[data-density='compact'] .p-diagram-editor-grid:has(> p-diagram-inspector-ui) {
        grid-template-columns: 0 minmax(0, 1fr) var(--diagram-inspector-width, 15rem);
    }

    .p-diagram-editor-ui[data-density='compact'] .p-diagram-editor-grid:is(:has(> [diagrameditorstart]:not([data-collapsible])), :has(> p-diagram-palette-ui)):is(:has(> [diagrameditorend]:not([data-collapsible])), :has(> p-diagram-inspector-ui)) {
        grid-template-columns: var(--diagram-panel-width, 14rem) minmax(0, 1fr) var(--diagram-inspector-width, 15rem);
    }

    .p-diagram-editor-grid > [diagrameditortoolbar],
    .p-diagram-editor-grid > p-diagram-toolbar-ui {
        grid-area: toolbar;
    }

    /* The utility panels share one band, side by side while there is room */
    .p-diagram-editor-grid > .p-diagram-editor-utilities {
        grid-area: utilities;
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        min-width: 0;
        border-block-end: 1px solid dt('diagram.panel.border.color');
    }

    .p-diagram-editor-utilities:not(:has(> *)) {
        display: none;
    }

    .p-diagram-editor-utilities > * {
        flex: 1 1 22rem;
        min-width: 0;
    }

    .p-diagram-editor-grid > [diagrameditorstatus],
    .p-diagram-editor-grid > p-diagram-workspace-ui,
    .p-diagram-editor-grid > p-diagram-status-ui {
        grid-area: status;
        border-block-end: 1px solid dt('diagram.panel.border.color');
    }

    .p-diagram-editor-grid > [diagrameditorstart],
    .p-diagram-editor-grid > p-diagram-palette-ui {
        grid-area: start;
    }

    .p-diagram-editor-grid > [diagrameditorcanvas],
    .p-diagram-editor-grid > p-diagram-canvas-ui {
        grid-area: canvas;
    }

    .p-diagram-editor-grid > [diagrameditorend],
    .p-diagram-editor-grid > p-diagram-inspector-ui {
        grid-area: end;
    }

    .p-diagram-editor-grid > p-diagram-palette-ui,
    .p-diagram-editor-grid > p-diagram-inspector-ui,
    .p-diagram-editor-grid > p-diagram-sidebar-ui:not([data-collapsible]) {
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        /* The panel scrolls inside the row the canvas sets; its content must not make the row taller */
        contain: size;
        overflow: auto;
        background: dt('diagram.panel.background');
    }

    .p-diagram-editor-grid > [diagrameditorstart]:not([data-collapsible]),
    .p-diagram-editor-grid > p-diagram-palette-ui {
        border-inline-end: 1px solid dt('diagram.panel.border.color');
    }

    .p-diagram-editor-grid > [diagrameditorend]:not([data-collapsible]),
    .p-diagram-editor-grid > p-diagram-inspector-ui {
        border-inline-start: 1px solid dt('diagram.panel.border.color');
    }

    @container (max-width: 600px) {
        /* The docked-panel rules above are more specific, so the single column has to win by force */
        .p-diagram-editor-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            grid-template-rows: auto auto auto auto minmax(var(--diagram-editor-canvas-height, 24rem), 1fr) auto;
            grid-template-areas:
                'toolbar'
                'utilities'
                'status'
                'start'
                'canvas'
                'end';
        }

        .p-diagram-editor-grid > [diagrameditorstart]:not([data-collapsible]),
        .p-diagram-editor-grid > p-diagram-palette-ui,
        .p-diagram-editor-grid > [diagrameditorend]:not([data-collapsible]),
        .p-diagram-editor-grid > p-diagram-inspector-ui {
            border-inline: 0;
            border-block-end: 1px solid dt('diagram.panel.border.color');
            contain: none;
            max-height: 18rem;
        }
    }

    .p-diagram-sidebar-ui {
        position: relative;
        display: block;
    }

    .p-diagram-sidebar-ui[data-collapsible] {
        grid-area: canvas;
        position: absolute;
        inset-block: 0;
        z-index: 3;
        width: min(var(--diagram-panel-width, dt('diagram.panel.width')), 100%);
        pointer-events: none;
    }

    .p-diagram-sidebar-ui[data-collapsible][diagrameditorstart] {
        inset-inline-start: 0;
    }

    .p-diagram-sidebar-ui[data-collapsible][diagrameditorend] {
        inset-inline-end: 0;
        width: min(var(--diagram-inspector-width, dt('diagram.panel.inspector.width')), 100%);
    }

    .p-diagram-sidebar-ui[data-collapsible][data-collapsed] {
        width: auto;
    }

    .p-diagram-sidebar-ui[data-collapsible] > * {
        pointer-events: auto;
    }

    .p-diagram-sidebar-toggle {
        position: absolute;
        inset-block-start: 0.5rem;
        inset-inline-start: 0.5rem;
        z-index: 1;
    }

    .p-diagram-sidebar-ui[diagrameditorend] > .p-diagram-sidebar-toggle {
        inset-inline-start: auto;
        inset-inline-end: 0.5rem;
    }

    .p-diagram-sidebar-panel {
        display: flex;
        flex-direction: column;
        min-height: 0;
        max-height: 100%;
        background: dt('diagram.panel.background');
    }

    .p-diagram-sidebar-panel[hidden] {
        display: none;
    }

    .p-diagram-sidebar-ui[data-collapsible] .p-diagram-sidebar-panel {
        border: 1px solid dt('diagram.panel.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        box-shadow: dt('diagram.overlay.shadow');
        overflow: hidden;
    }

    .p-diagram-sidebar-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        padding: dt('diagram.panel.padding');
        border-block-end: 1px solid dt('diagram.panel.border.color');
    }

    .p-diagram-sidebar-ui[data-collapsible][diagrameditorstart] .p-diagram-sidebar-header {
        padding-inline-start: 3rem;
    }

    .p-diagram-sidebar-ui[data-collapsible][diagrameditorend] .p-diagram-sidebar-header {
        padding-inline-end: 3rem;
    }

    .p-diagram-sidebar-title {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
    }

    .p-diagram-sidebar-actions {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }

    .p-diagram-sidebar-body {
        display: flex;
        flex-direction: column;
        gap: dt('diagram.panel.gap');
        min-height: 0;
        overflow: auto;
        padding: dt('diagram.panel.padding');
    }

    .p-diagram-canvas-ui {
        position: relative;
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        background: dt('diagram.canvas.background');
    }

    .p-diagram-canvas-ui > :not(.p-diagram-canvas-hint) {
        flex: 1 1 auto;
        min-height: 0;
    }

    .p-diagram-node-content-ui {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: stretch;
        gap: var(--p-diagram-node-content-gap, 0.25rem);
        box-sizing: border-box;
        inline-size: 100%;
        min-inline-size: 0;
        block-size: 100%;
        padding: dt('diagram.node.content.padding');
        text-align: center;
    }

    .p-diagram-node-content-ui[data-align='start'] {
        text-align: start;
    }

    .p-diagram-node-content-ui-header:empty,
    .p-diagram-node-content-ui-body:empty,
    .p-diagram-node-content-ui-footer:empty {
        display: none;
    }

    .p-diagram-canvas-hint {
        margin: 0;
        padding: 0.5rem 3rem;
        font-size: 0.8125rem;
        text-align: center;
        color: dt('text.muted.color');
    }

    .p-diagram-toolbar-ui {
        display: block;
        background: dt('diagram.toolbar.background');
        border-block-end: 1px solid dt('diagram.panel.border.color');
    }

    .p-diagram-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: dt('diagram.toolbar.gap');
        padding: dt('diagram.toolbar.padding');
    }

    .p-diagram-title {
        margin: 0 0.5rem 0 0;
        font-size: 1rem;
        font-weight: 600;
    }

    .p-diagram-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.125rem;
    }

    .p-diagram-row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 0.75rem;
    }

    .p-diagram-zoom-level {
        min-width: 3rem;
        text-align: center;
        font-size: 0.875rem;
        font-variant-numeric: tabular-nums;
    }

    .p-diagram-icon-flip {
        transform: scaleX(-1);
    }

    .p-diagram-live {
        min-height: 0;
    }

    .p-diagram-toolbar-ui .p-diagram-live {
        padding: 0 dt('diagram.toolbar.padding') 0.25rem;
    }

    .p-diagram-controls-ui,
    .p-diagram-view-controls-ui,
    .p-diagram-zoom-controls-ui,
    .p-diagram-aids-ui,
    .p-diagram-tools-ui,
    .p-diagram-connection-path-ui,
    .p-diagram-drawing-ui,
    .p-diagram-command-group-ui {
        display: inline-flex;
        align-items: center;
        gap: dt('diagram.toolbar.gap');
    }

    .p-diagram-status-ui {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        padding: 0.375rem dt('diagram.toolbar.padding');
        font-size: 0.875rem;
    }

    .p-diagram-status {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }

    .p-diagram-status-spinner {
        width: 1rem;
        height: 1rem;
    }

    .p-diagram-selection-actions-ui {
        position: absolute;
        inset: 0;
        z-index: 2;
        pointer-events: none;
    }

    .p-diagram-selection-actions {
        position: absolute;
        display: flex;
        gap: 0.125rem;
        padding: dt('diagram.overlay.padding');
        background: dt('diagram.overlay.background');
        border: 1px solid dt('diagram.overlay.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        box-shadow: dt('diagram.overlay.shadow');
        pointer-events: auto;
    }

    .p-diagram-context-actions-ui,
    .p-diagram-quick-actions-ui {
        display: contents;
    }

    .p-diagram-inspector-body {
        display: flex;
        flex-direction: column;
        gap: dt('diagram.panel.gap');
        padding: dt('diagram.panel.padding');
    }

    .p-diagram-inspector-body:has(> :empty:only-child) {
        display: none;
    }

    .p-diagram-hint {
        margin: 0;
        font-size: 0.875rem;
        line-height: 1.5;
        color: dt('text.muted.color');
    }

    .p-diagram-section {
        display: block;
    }

    .p-diagram-label-section-ui:empty,
    .p-diagram-transform-ui:empty,
    .p-diagram-arrange-ui:empty,
    .p-diagram-connector-properties-ui:empty,
    .p-diagram-label-list-ui:empty,
    .p-diagram-label-properties-ui:empty {
        display: none;
    }

    /* A section is a rule with a collapsible title, not a framed box */
    .p-diagram-section .p-fieldset {
        border-inline: 0;
        border-bottom: 0;
        border-radius: 0;
        padding-inline: 0;
    }

    .p-diagram-section .p-fieldset-collapsed {
        padding-bottom: 0;
    }

    .p-diagram-section .p-fieldset-content,
    .p-diagram-section .p-fieldset-content-container {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }

    .p-diagram-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.5rem;
    }

    .p-diagram-field,
    .p-diagram-number-ui {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        min-width: 0;
    }

    .p-diagram-swimlane-properties-ui {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 0.75rem;
        min-width: 0;
    }

    .p-diagram-swimlane-reason {
        flex-basis: 100%;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-sequence-root,
    .p-diagram-notation-root {
        display: block;
        min-width: 0;
    }

    .p-diagram-notation-status,
    .p-diagram-notation-feedback {
        font-size: 0.875rem;
        line-height: 1.4;
        overflow-wrap: anywhere;
    }

    .p-diagram-notation-count {
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }

    .p-diagram-activity-inspector-ui {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
    }

    .p-diagram-activity-empty {
        margin: 0;
    }

    .p-diagram-activity-status {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-activity-pin {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }

    .p-diagram-activity-pin-name {
        flex: 1 1 auto;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .p-diagram-activity-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }

    .p-diagram-notation-inspector-ui {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
    }

    .p-diagram-notation-empty {
        margin: 0;
    }

    .p-diagram-notation-status-block {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-uml-parameter {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }

    .p-diagram-uml-parameter .p-inputtext {
        flex: 1 1 0;
        min-width: 0;
    }

    .p-diagram-inline {
        flex-direction: row;
        align-items: center;
        gap: 0.5rem;
    }

    .p-diagram-field-label {
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-number-ui .p-inputnumber,
    .p-diagram-number-ui .p-inputnumber-input,
    .p-diagram-field .p-select,
    .p-diagram-field .p-inputtext {
        width: 100%;
    }

    .p-diagram-palette-body {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        padding: dt('diagram.panel.padding');
        min-width: 0;
    }

    .p-diagram-palette-filters-ui {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }

    .p-diagram-palette-search {
        display: block;
    }

    .p-diagram-palette-search .p-inputtext,
    .p-diagram-palette-filters-ui .p-select {
        width: 100%;
    }

    .p-diagram-palette-group {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
    }

    .p-diagram-palette-group-toggle {
        align-self: flex-start;
    }

    .p-diagram-palette-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr));
        gap: 0.5rem;
    }

    .p-diagram-palette-item {
        display: flex;
        min-width: 0;
    }

    .p-diagram-palette-item .p-button {
        flex: 1 1 auto;
        flex-direction: column;
        gap: 0.25rem;
        height: auto;
        min-width: 0;
        padding: 0.5rem;
        border: 1px solid dt('diagram.panel.border.color');
        touch-action: none;
    }

    .p-diagram-palette-item-unavailable .p-button {
        opacity: 0.55;
    }

    .p-diagram-palette-preview {
        width: 3rem;
        height: 2.5rem;
        overflow: visible;
    }

    .p-diagram-palette-name {
        max-width: 100%;
        overflow: hidden;
        font-size: 0.75rem;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .p-diagram-palette-empty {
        margin: 0;
        font-size: 0.875rem;
        color: dt('text.muted.color');
    }

    .p-diagram-range {
        font-size: 0.8125rem;
        font-variant-numeric: tabular-nums;
    }

    .p-diagram-palette-ghost {
        position: fixed;
        z-index: 1200;
        width: 5rem;
        height: 4rem;
        padding: 0.25rem;
        transform: translate(-50%, -50%);
        background: dt('diagram.overlay.background');
        border: 1px dashed dt('diagram.panel.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        opacity: 0.85;
        pointer-events: none;
    }

    .p-diagram-palette-ghost-inside {
        border-color: dt('diagram.selection.color');
    }

    .p-diagram-palette-ghost svg {
        width: 100%;
        height: 100%;
    }

    .p-diagram-thumbnail {
        display: block;
    }

    .p-diagram-thumbnail-node {
        fill: dt('diagram.node.background');
        stroke: dt('diagram.node.border.color');
        stroke-width: 1.5;
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-thumbnail-connector {
        stroke: dt('diagram.connector.color');
        stroke-width: 1.5;
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-fill-node {
        fill: dt('diagram.node.background');
    }

    .p-diagram-stroke-line {
        stroke: dt('diagram.connector.color');
    }

    .p-diagram-fill-line {
        fill: dt('diagram.connector.color');
    }

    .p-diagram-stroke-node {
        stroke: dt('diagram.node.background');
    }

    .p-diagram-thumbnail text {
        fill: dt('diagram.node.color');
    }

    .p-diagram-workspace {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        padding: 0 dt('diagram.toolbar.padding');
        background: dt('diagram.toolbar.background');
    }

    .p-diagram-pages-ui,
    .p-diagram-layers-ui {
        display: block;
        min-width: 0;
    }

    .p-diagram-workspace-row {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        min-width: 0;
    }

    .p-diagram-pages-tabs {
        min-width: 0;
    }

    .p-diagram-manager {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }

    .p-diagram-manager-row {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }

    .p-diagram-manager-row .p-inputtext {
        flex: 1 1 auto;
        min-width: 0;
    }

    .p-diagram-manager-row[data-active] .p-inputtext {
        border-color: dt('diagram.selection.color');
    }

    .p-diagram-persistence-ui,
    .p-diagram-output-ui,
    .p-diagram-output-host {
        display: block;
    }

    .p-diagram-persistence-body,
    .p-diagram-output-body {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding: dt('diagram.toolbar.padding');
    }

    .p-diagram-output-format-scope-ui,
    .p-diagram-output-export-settings-ui,
    .p-diagram-output-print-settings-ui {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 0.75rem;
    }

    .p-diagram-json {
        width: 100%;
        font-family: monospace;
        font-size: 0.75rem;
    }

    .p-diagram-ui-diagnostics {
        margin: 0;
        padding-inline-start: 1.25rem;
        font-size: 0.8125rem;
    }

    .p-diagram-ui-diagnostics [data-severity='error'] {
        color: dt('diagram.error.color');
    }

    .p-diagram-explorer-ui,
    .p-diagram-overview-ui {
        display: block;
        min-width: 0;
    }

    .p-diagram-explorer {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
    }

    .p-diagram-explorer-search {
        width: 100%;
    }

    .p-diagram-explorer-summary,
    .p-diagram-explorer-pager {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-explorer-list {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .p-diagram-explorer-item {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        padding: 0.5rem 0.625rem;
        border: 1px solid dt('diagram.panel.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        background: dt('diagram.panel.background');
    }

    .p-diagram-explorer-item[data-selected] {
        border-color: dt('diagram.selection.color');
    }

    .p-diagram-explorer-item[data-unavailable] .p-diagram-explorer-name {
        opacity: 0.65;
    }

    .p-diagram-explorer-text {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
        flex: 1 1 12rem;
    }

    .p-diagram-explorer-name {
        font-size: 0.875rem;
        overflow-wrap: anywhere;
    }

    .p-diagram-explorer-meta {
        font-size: 0.75rem;
        color: dt('text.muted.color');
        overflow-wrap: anywhere;
    }

    .p-diagram-explorer-reason {
        font-size: 0.75rem;
        color: dt('diagram.error.color');
    }

    .p-diagram-explorer-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.375rem;
    }

    .p-diagram-explorer-empty {
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-overview {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
    }

    .p-diagram-overview-map {
        width: 15rem;
        max-width: 100%;
        aspect-ratio: 2 / 1;
        border: 1px solid dt('diagram.panel.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        background: dt('diagram.canvas.background');
    }

    .p-diagram-overview-node {
        fill: dt('diagram.node.background');
        stroke: dt('diagram.node.border.color');
        stroke-width: 1;
    }

    .p-diagram-overview-node[data-selected] {
        stroke: dt('diagram.selection.color');
        stroke-width: 2;
    }

    .p-diagram-layout-settings-ui {
        display: grid;
        gap: 0.75rem;
        min-width: 0;
    }

    .p-diagram-layout-settings-ui .p-diagram-layout-switches {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1rem;
    }

    .p-diagram-layout-settings-ui .p-diagram-layout-switch {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.875rem;
        cursor: pointer;
    }

    .p-diagram-layout-settings-ui .p-diagram-layout-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }

    .p-diagram-layout-settings-ui .p-diagram-layout-status {
        margin: 0;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
        overflow-wrap: anywhere;
    }
    .p-diagram-bpmn-inspector-ui {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
    }

    .p-diagram-bpmn-empty {
        margin: 0;
    }

    .p-diagram-bpmn-status {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
    }

    .p-diagram-bpmn-warnings {
        margin: 0;
        padding-left: 1.25rem;
        font-size: 0.8125rem;
        color: dt('text.muted.color');
        overflow-wrap: anywhere;
    }

    .p-diagram-field-inline {
        flex-direction: row;
        align-items: center;
        gap: 0.5rem;
    }

    .p-diagram-bpmn-xml {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        min-width: 0;
    }

    .p-diagram-bpmn-xml-source {
        width: 100%;
        min-height: 9rem;
        font-family: monospace;
        font-size: 0.8125rem;
    }

    .p-diagram-bpmn-xml-diagnostics {
        margin: 0;
        padding-left: 1.25rem;
        font-size: 0.8125rem;
        overflow-wrap: anywhere;
    }
`;
