export const style = /*css*/ `
    .p-spreadsheet {
        position: relative;
        display: block;
        height: dt('spreadsheet.height');
        min-height: 12rem;
        background: dt('spreadsheet.background');
        color: dt('spreadsheet.color');
        border: 1px solid dt('spreadsheet.border.color');
        border-radius: dt('spreadsheet.border.radius');
        overflow: hidden;
    }

    .p-spreadsheet-container {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
    }

    .p-spreadsheet-invalid {
        border-color: dt('spreadsheet.invalid.border.color');
    }

    .p-spreadsheet.p-disabled {
        opacity: dt('spreadsheet.disabled.opacity');
        pointer-events: none;
    }

    .p-spreadsheet-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: dt('spreadsheet.toolbar.gap');
        padding: dt('spreadsheet.toolbar.padding');
        background: dt('spreadsheet.toolbar.background');
        border-bottom: 1px solid dt('spreadsheet.border.color');
    }

    .p-spreadsheet-toolbar-group {
        display: flex;
        align-items: center;
        gap: 0.125rem;
        padding-inline-end: dt('spreadsheet.toolbar.gap');
        border-inline-end: 1px solid dt('spreadsheet.border.color');
    }

    .p-spreadsheet-toolbar-group:last-child {
        padding-inline-end: 0;
        border-inline-end: 0;
    }

    .p-spreadsheet-toolbar .p-colorpicker-preview {
        width: 1.75rem;
        height: 1.75rem;
        border: 1px solid dt('spreadsheet.border.color');
        border-radius: dt('spreadsheet.panel.border.radius');
    }

    .p-spreadsheet-icon-flip {
        transform: scaleX(-1);
    }

    .p-spreadsheet-italic {
        font-style: italic;
    }

    .p-spreadsheet-formula-bar {
        display: flex;
        align-items: center;
        gap: dt('spreadsheet.toolbar.gap');
        padding: 0.25rem dt('spreadsheet.toolbar.padding');
        background: dt('spreadsheet.toolbar.background');
        border-bottom: 1px solid dt('spreadsheet.border.color');
    }

    .p-spreadsheet-address {
        min-width: 3.5rem;
        font-weight: 600;
        text-align: center;
    }

    .p-spreadsheet-fx {
        font-style: italic;
        color: dt('spreadsheet.header.color');
    }

    .p-spreadsheet-formula-input {
        flex: 1;
        min-width: 0;
    }

    .p-spreadsheet-grid {
        position: relative;
        display: grid;
        grid-template-columns: 48px minmax(0, 1fr);
        grid-template-rows: 24px minmax(0, 1fr);
        flex: 1;
        min-height: 0;
    }

    .p-spreadsheet-corner,
    .p-spreadsheet-column-header,
    .p-spreadsheet-row-header {
        box-sizing: border-box;
        background: dt('spreadsheet.header.background');
        border-inline-end: 1px solid dt('spreadsheet.header.border.color');
        border-bottom: 1px solid dt('spreadsheet.header.border.color');
    }

    .p-spreadsheet-column-headers,
    .p-spreadsheet-row-headers {
        position: relative;
        overflow: hidden;
    }

    .p-spreadsheet-headers-inner {
        position: relative;
        width: 100%;
        height: 100%;
    }

    .p-spreadsheet-column-headers .p-spreadsheet-headers-inner {
        height: 100%;
    }

    .p-spreadsheet-row-headers .p-spreadsheet-headers-inner {
        width: 100%;
    }

    .p-spreadsheet-column-header,
    .p-spreadsheet-row-header {
        position: absolute;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
        color: dt('spreadsheet.header.color');
        user-select: none;
        cursor: default;
    }

    .p-spreadsheet-column-header {
        top: 0;
        height: 100%;
    }

    .p-spreadsheet-row-header {
        left: 0;
        width: 100%;
    }

    .p-spreadsheet-column-header-active,
    .p-spreadsheet-row-header-active {
        background: dt('spreadsheet.header.active.background');
        color: dt('spreadsheet.header.active.color');
    }

    .p-spreadsheet-resize {
        position: absolute;
        z-index: 2;
    }

    .p-spreadsheet-resize-column {
        top: 0;
        right: -3px;
        width: 6px;
        height: 100%;
        cursor: col-resize;
    }

    .p-spreadsheet-resize-row {
        left: 0;
        bottom: -3px;
        width: 100%;
        height: 6px;
        cursor: row-resize;
    }

    .p-spreadsheet-resize:hover {
        background: dt('spreadsheet.selection.color');
        opacity: 0.4;
    }

    .p-spreadsheet-scroller {
        position: relative;
        overflow: auto;
        outline: 0;
    }

    .p-spreadsheet-content {
        position: relative;
    }

    .p-spreadsheet-cell {
        position: absolute;
        box-sizing: border-box;
        padding: dt('spreadsheet.cell.padding');
        overflow: hidden;
        white-space: nowrap;
        color: dt('spreadsheet.cell.color');
        font-size: dt('spreadsheet.cell.font.size');
        border-inline-end: 1px solid dt('spreadsheet.cell.border.color');
        border-bottom: 1px solid dt('spreadsheet.cell.border.color');
        user-select: none;
    }

    .p-spreadsheet-cell-merged {
        z-index: 1;
        background: dt('spreadsheet.background');
    }

    .p-spreadsheet-range {
        position: absolute;
        box-sizing: border-box;
        background: dt('spreadsheet.selection.background');
        border: 1px solid dt('spreadsheet.selection.color');
        pointer-events: none;
    }

    .p-spreadsheet-active {
        position: absolute;
        box-sizing: border-box;
        border: 2px solid dt('spreadsheet.selection.color');
        pointer-events: none;
    }

    .p-spreadsheet-editor {
        position: absolute;
        z-index: 2;
        box-sizing: border-box;
        padding: dt('spreadsheet.cell.padding');
        color: dt('spreadsheet.cell.color');
        background: dt('spreadsheet.background');
        border: 2px solid dt('spreadsheet.selection.color');
        outline: 0;
        font: inherit;
        font-size: dt('spreadsheet.cell.font.size');
    }

    .p-spreadsheet-filter-button {
        position: absolute;
        z-index: 3;
    }

    .p-spreadsheet-filter-panel {
        position: absolute;
        z-index: 5;
        display: flex;
        flex-direction: column;
        gap: dt('spreadsheet.panel.gap');
        width: 17rem;
        max-height: 20rem;
        font-size: 0.875rem;
        padding: dt('spreadsheet.panel.padding');
        color: dt('spreadsheet.color');
        background: dt('spreadsheet.panel.background');
        border: 1px solid dt('spreadsheet.panel.border.color');
        border-radius: dt('spreadsheet.panel.border.radius');
        box-shadow: dt('spreadsheet.panel.shadow');
    }

    .p-spreadsheet-filter-actions {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 0.25rem;
    }

    .p-spreadsheet-filter-values {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        overflow: auto;
        padding: 0.125rem;
    }

    .p-spreadsheet-filter-value {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        white-space: nowrap;
        cursor: pointer;
    }

    .p-spreadsheet-chart {
        position: absolute;
        z-index: 4;
        box-sizing: border-box;
        padding: 0.25rem;
        overflow: hidden;
        background: dt('spreadsheet.panel.background');
        border: 1px solid dt('spreadsheet.panel.border.color');
        border-radius: dt('spreadsheet.panel.border.radius');
        box-shadow: dt('spreadsheet.panel.shadow');
    }

    .p-spreadsheet-chart-remove {
        position: absolute;
        top: 0.25rem;
        right: 0.25rem;
        opacity: 0;
    }

    .p-spreadsheet-chart:hover .p-spreadsheet-chart-remove,
    .p-spreadsheet-chart-remove:focus-within {
        opacity: 1;
    }

    .p-spreadsheet-footer {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        padding-inline-end: dt('spreadsheet.toolbar.padding');
        border-top: 1px solid dt('spreadsheet.border.color');
        background: dt('spreadsheet.toolbar.background');
    }

    .p-spreadsheet-footer .p-tablist-tab-list {
        background: transparent;
        border-width: 0;
    }

    .p-spreadsheet-footer .p-tab {
        padding: 0.5rem 0.875rem;
        font-size: 0.875rem;
    }

    .p-spreadsheet-footer .p-tabs {
        flex: 1;
        min-width: 0;
    }
`;
