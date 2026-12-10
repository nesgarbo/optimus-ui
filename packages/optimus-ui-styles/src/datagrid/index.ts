// The stylesheet of the original DataGrid (style.css + structure.css), rule for rule: the same selectors, data attributes, custom properties, fallbacks and media queries.
// `.p-data-grid*` classes name a part, state is a data attribute (`[data-selected]`, `[data-frozen]`...), and `:where([data-scope="datagrid"][data-part="x"])` inside the
// `components.datagrid-structure` layer is the structure that carries no specificity, so a utility class or a pass-through style wins.
// Tokens are the original's `--p-data-grid-*` (`dt('dataGrid.row.hover.background')`); a token the theme leaves unset falls back inside the rule. `--px-data-grid-*` are written
// inline by the grid. The class prefix `p` is replaced with `prefixDataGridCss(css, prefix)` (see datagridstyle.ts), which leaves tokens and animation names alone.
export const style = /*css*/ `
    @layer components.datagrid-structure {
        :where([data-scope="datagrid"][data-part="root"]) {
            display: flex;
            flex-direction: column;
            min-width: 0px;
            --_p-data-grid-structure: 1;
        }

        :where([data-scope="datagrid"][data-part="table-container"]) {
            display: block;
            flex: 1 1 auto;
            min-height: 0px;
            overflow-anchor: none;
            overscroll-behavior: contain;
            scroll-padding-block: var(--px-data-grid-scroll-padding-block, auto);
            scroll-padding-inline: var(--px-data-grid-scroll-padding-inline, auto);
        }

        :where([data-scope="datagrid"][data-part="table"]) {
            display: block;
            min-width: 100%;
        }

        :where([data-scope="datagrid"][data-part="thead"]),
        :where([data-scope="datagrid"][data-part="pivot-header"]),
        :where([data-scope="datagrid"][data-part="tbody"]) {
            display: block;
        }

        :where([data-scope="datagrid"][data-part="thead-cell"]),
        :where([data-scope="datagrid"][data-part="cell"]) {
            display: block;
            box-sizing: border-box;
            min-width: 0px;
            overflow: hidden;
            white-space: nowrap;
        }

        :where([data-scope="datagrid"][data-part="thead"]),
        :where([data-scope="datagrid"][data-part="thead-cell"][data-frozen]),
        :where([data-scope="datagrid"][data-part="cell"][data-frozen]),
        :where([data-scope="datagrid"][data-part="frozen-tbody"]),
        :where([data-scope="datagrid"][data-part="frozen-bottom-tbody"]) {
            background-color: dt('dataGrid.surface', 'inherit');
        }

        :where([data-scope="datagrid"][data-part="table-container"]),
        :where([data-scope="datagrid"][data-part="table"]),
        :where([data-scope="datagrid"][data-part="tbody"]),
        :where([data-scope="datagrid"][data-part="render-zone"]),
        :where([data-scope="datagrid"][data-part="row"]),
        :where([data-scope="datagrid"][data-part="thead-row"]) {
            background-color: inherit;
        }

        :where([data-scope="datagrid"][data-part="sticky-scrollbar"]) {
            position: fixed;
            inset-block-end: 0px;
            z-index: 3;
            height: 0px;
        }

        :where([data-scope="datagrid"][data-part="sticky-scrollbar-track"]) {
            position: absolute;
            inset-block-end: 0px;
            inset-inline: 0px;
            display: none;
            overflow: auto hidden;
        }

        :where([data-scope="datagrid"][data-part="sticky-scrollbar"][data-active]) > :where([data-part="sticky-scrollbar-track"]) {
            display: block;
        }

        :where([data-scope="datagrid"][data-part="sticky-scrollbar-content"]) {
            height: 1px;
        }

        @media print {
            :where([data-scope="datagrid"][data-part="sticky-scrollbar"]) {
                display: none;
            }
        }

        :where([data-scope="datagrid"][data-part="range"]),
        :where([data-scope="datagrid"][data-part="fill-preview"]) {
            position: absolute;
            top: 0px;
            inset-inline-start: 0px;
            z-index: 0;
            box-sizing: border-box;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="range-layer"]) {
            position: sticky;
            inset-inline-start: 0px;
            z-index: 2;
            width: 0px;
            height: 0px;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="range-layer"][data-zone="end"]) {
            inset-inline: auto 0px;
            margin-inline-start: auto;
        }

        :where([data-scope="datagrid"][data-part="fill-handle"]) {
            position: absolute;
            inset-block-end: 0px;
            inset-inline-end: 0px;
            pointer-events: auto;
            touch-action: none;
        }

        :where([data-scope="datagrid"][data-part="fill-handle"])::before {
            content: "";
            position: absolute;
            inset: -8px;
        }

        :where([data-scope="datagrid"][data-part="row-drag-ghost"]),
        :where([data-scope="datagrid"][data-part="column-drag-ghost"]) {
            position: fixed;
            top: 0px;
            z-index: dt('dataGrid.overlay.z.index', '1000');
            box-sizing: border-box;
            overflow: hidden;
            white-space: nowrap;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="column-drag-ghost"]),
        :where([data-scope="datagrid"][data-part="column-resize-indicator"]) {
            left: 0px;
        }

        :where([data-scope="datagrid"][data-part="column-resize-indicator"]) {
            position: fixed;
            top: 0px;
            z-index: dt('dataGrid.overlay.z.index', '1000');
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="row-drop-indicator"]) {
            position: absolute;
            inset-inline: 0px;
            top: 0px;
            z-index: 3;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="column-drop-indicator"]) {
            position: absolute;
            top: 0px;
            bottom: 0px;
            inset-inline-start: 0px;
            z-index: 3;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="overflow-reveal"]) {
            position: absolute;
            z-index: 5;
            display: flex;
            align-items: center;
            box-sizing: border-box;
            white-space: nowrap;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="overflow-reveal"][data-end]) {
            justify-content: flex-end;
        }

        :where([data-scope="datagrid"][data-part="tooltip"]) {
            position: absolute;
            z-index: 6;
            box-sizing: border-box;
            max-inline-size: min(24rem, 100%);
            overflow-wrap: anywhere;
        }

        :where([data-scope="datagrid"][data-part="paste-field"]) {
            position: fixed;
            top: 0px;
            left: 0px;
            width: 1px;
            height: 1px;
            padding: 0px;
            border: 0px;
            opacity: 0;
            pointer-events: none;
        }

        :where([data-scope="datagrid"][data-part="thead"]) {
            position: sticky;
            top: 0px;
            z-index: 2;
            display: block;
        }

        :where([data-scope="datagrid"][data-part="thead-row"][data-pivot-hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="thead-cell"]),
        :where([data-scope="datagrid"][data-part="column-group-cell"]),
        :where([data-scope="datagrid"][data-part="cell"]),
        :where([data-scope="datagrid"][data-part="group-cell"]),
        :where([data-scope="datagrid"][data-part="tfoot-cell"]) {
            grid-row: 1;
        }

        :where([data-scope="datagrid"][data-part="thead-cell"][data-frozen]),
        :where([data-scope="datagrid"][data-part="column-group-cell"][data-frozen]),
        :where([data-scope="datagrid"][data-part="cell"][data-frozen]) {
            position: sticky;
            z-index: 1;
        }

        :where([data-scope="datagrid"][data-part="column-group-cell"]:not([data-frozen])) > :where([data-scope="datagrid"][data-part="column-group-label"]) {
            position: sticky;
        }

        :where([data-scope="datagrid"][data-part="root"]:not([data-prepaint])) :where([data-scope="datagrid"][data-part="thead-cell"]:not([data-placed])),
        :where([data-scope="datagrid"][data-part="root"]:not([data-prepaint])) :where([data-scope="datagrid"][data-part="column-group-cell"]:not([data-placed])),
        :where([data-scope="datagrid"][data-part="root"][data-prepaint]) :where([data-scope="datagrid"][data-part="column-group-cell"]:not([data-placed], [data-declared])),
        :where([data-scope="datagrid"][data-part="thead-cell"][data-hidden]),
        :where([data-scope="datagrid"][data-part="cell"][data-hidden]),
        :where([data-scope="datagrid"][data-part="cell"][data-skip]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="root"][data-prepaint]) :where([data-scope="datagrid"][data-part="column-group-cell"][data-declared]) {
            grid-column: var(--px-data-grid-declared-column);
        }

        :where([data-scope="datagrid"][data-part="column-resizer"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="sort-indicator"]:empty),
        :where([data-scope="datagrid"][data-part="sort-priority"]:empty),
        :where([data-scope="datagrid"][data-part="sort-indicator"][hidden]),
        :where([data-scope="datagrid"][data-part="row-toggle-indicator"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="loading"]),
        :where([data-scope="datagrid"][data-part="error"]) {
            position: sticky;
            inset-block: var(--px-data-grid-overlay-top, 0px) 0;
            inset-inline-start: 0px;
            display: flex;
            width: var(--px-data-grid-overlay-width, 100%);
            height: var(--px-data-grid-overlay-height, 100%);
        }

        :where([data-scope="datagrid"][data-part="loading"][hidden]),
        :where([data-scope="datagrid"][data-part="error"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="empty-tbody"]) {
            position: sticky;
            inset-inline-start: 0px;
            display: block;
        }

        :where([data-scope="datagrid"][data-part="group-row"]) > *,
        :where([data-scope="datagrid"][data-part="footer-row"]) > * {
            grid-row: 1;
        }

        :where([data-scope="datagrid"][data-part="group-cell"]) {
            z-index: 1;
            grid-column: 1 / -1;
            justify-self: start;
        }

        :where([data-scope="datagrid"][data-part="root"][data-prepaint]) :where([data-scope="datagrid"][data-part="group-cell"][data-declared]) {
            grid-column: 1 / span var(--px-data-grid-declared-span);
            justify-self: stretch;
        }

        :where([data-scope="datagrid"][data-part="group-label"]) {
            position: sticky;
            inset-inline-start: 0px;
            display: inline-block;
            overflow: hidden;
        }

        :where([data-scope="datagrid"][data-part="group-cell"][data-frozen]) {
            position: sticky;
            inset-inline-start: 0px;
        }

        :where([data-scope="datagrid"][data-part="selection"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="new-rows"]) {
            position: sticky;
            inset-inline-start: 0px;
            z-index: 4;
            display: flex;
            width: 100%;
            height: 0px;
            overflow: visible;
        }

        :where([data-scope="datagrid"][data-part="new-rows"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="footer-row"]) {
            position: sticky;
            bottom: 0px;
            z-index: 2;
        }

        :where([data-scope="datagrid"][data-part="tfoot"]) {
            position: sticky;
            bottom: 0px;
            z-index: 2;
            display: block;
        }

        :where([data-scope="datagrid"][data-part="tfoot-cell"]:not([data-placed])) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="tfoot-cell"][data-frozen]) {
            position: sticky;
            z-index: 1;
        }

        :where([data-scope="datagrid"][data-part="sticky-groups"]) {
            position: sticky;
            z-index: 2;
            display: block;
            height: 0px;
            overflow: visible;
            clip-path: inset(0px -100vw -100vh);
        }

        :where([data-scope="datagrid"][data-part="sticky-groups"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="frozen-tbody"]) {
            position: sticky;
            z-index: 2;
            display: block;
        }

        :where([data-scope="datagrid"][data-part="frozen-bottom-tbody"]) {
            position: sticky;
            z-index: 2;
            display: block;
        }

        :where([data-scope="datagrid"][data-part="group-footer"]) > * {
            grid-row: 1;
        }

        :where([data-scope="datagrid"][data-part="cell"][data-row-span]) > * {
            position: sticky;
            top: var(--px-data-grid-sticky-top, 0);
            display: inline-block;
            overflow: hidden;
        }

        :where([data-scope="datagrid"][data-part="detail-row"]) {
            position: sticky;
            inset-inline-start: 0px;
            display: block;
        }

        :where([data-scope="datagrid"][data-part="pagination"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="set-filter"][hidden]) {
            display: none;
        }

        :where([data-scope="datagrid"][data-part="column-reorder"][hidden]),
        :where([data-scope="datagrid"][data-part="column-reorder-indicator-up"][hidden]),
        :where([data-scope="datagrid"][data-part="column-reorder-indicator-down"][hidden]),
        :where([data-scope="datagrid"][data-part="column-resize-indicator"][hidden]),
        :where([data-scope="datagrid"][data-part="row-editor-init"][hidden]),
        :where([data-scope="datagrid"][data-part="row-editor-save"][hidden]),
        :where([data-scope="datagrid"][data-part="row-editor-cancel"][hidden]),
        :where([data-scope="datagrid"][data-part="cell-editor-display"][hidden]),
        :where([data-scope="datagrid"][data-part="cell-editor-content"][hidden]) {
            display: none;
        }
    }

    .p-data-grid-pivot-header {
        display: block;
    }

    .p-data-grid {
        --_p-data-grid-page-muted: dt('text.muted.color', '#616161');
        --_p-data-grid-cell-padding: dt('dataGrid.cell.padding');
        --_p-data-grid-cell-inline: 0 dt('dataGrid.cell.padding.inline');
        position: relative;
        display: flex;
        flex-direction: column;
        min-width: 0px;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: dt('dataGrid.border.radius');
        overflow: clip;
    }

    .p-data-grid-table-container {
        --p-text-muted-color: var(--p-data-grid-muted-text-color, var(--_p-data-grid-page-muted));
        position: relative;
        display: block;
        box-sizing: border-box;
        flex: 1 1 auto;
        min-height: 0px;
        overflow: auto;
        overflow-anchor: none;
        overscroll-behavior: contain;
        border-block-end: 1px solid transparent;
    }

    .p-data-grid-table-container[data-auto-height] {
        flex: 0 0 auto;
        height: auto;
        max-height: none;
        border-block-end-width: 0px;
    }

    .p-data-grid-sticky-scrollbar-track {
        background: dt('dataGrid.surface');
        border-block-start: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-table {
        position: relative;
        display: block;
        min-width: 100%;
    }

    .p-data-grid-thead {
        position: sticky;
        top: 0px;
        z-index: 2;
        display: block;
        background: dt('dataGrid.header.background');
        box-shadow: 0 -1px 0 dt('dataGrid.header.background');
        color: dt('dataGrid.header.text.color', dt('dataGrid.text.color'));
    }

    .p-data-grid[data-computing] .p-data-grid-thead::after {
        position: absolute;
        inset-block-end: 0px;
        inset-inline-start: 0px;
        width: 25%;
        height: 2px;
        pointer-events: none;
        content: "";
        background: linear-gradient(90deg,transparent,dt('dataGrid.focus.ring.color'),transparent);
        animation: 1s linear 0s infinite normal none running p-data-grid-computing;
    }

    .p-data-grid[data-computing] .p-data-grid-thead:dir(rtl)::after {
        animation-name: p-data-grid-computing-rtl;
    }

    @media (prefers-reduced-motion: reduce) {
        .p-data-grid[data-computing] .p-data-grid-thead::after {
            inset-inline-end: 0px;
            width: auto;
            background: dt('dataGrid.focus.ring.color');
            opacity: 0.5;
            animation: none;
        }
    }

    .p-data-grid-thead[data-visually-hidden] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }

    .p-data-grid-thead-row,
    .p-data-grid-row {
        display: grid;
        grid-template-rows: var(--px-data-grid-row-height, 40px);
        height: var(--px-data-grid-row-height, 40px);
    }

    .p-data-grid-thead-row {
        grid-template-rows: var(--px-data-grid-header-row-height, var(--px-data-grid-row-height, 40px));
        height: var(--px-data-grid-header-row-height, var(--px-data-grid-row-height, 40px));
    }

    .p-data-grid[data-header-height="auto"] .p-data-grid-thead-row {
        grid-template-rows: minmax(var(--px-data-grid-row-height, 40px),auto);
        height: auto;
    }

    .p-data-grid-thead-row[data-pivot-hidden] {
        display: none;
    }

    .p-data-grid-row {
        contain: layout paint;
    }

    .p-data-grid-table[data-frozen-columns] .p-data-grid-row {
        contain: layout;
    }

    .p-data-grid[data-row-height] .p-data-grid-row {
        grid-template-rows: minmax(var(--px-data-grid-row-height, 40px),auto);
        height: auto;
    }

    .p-data-grid[data-row-height="function"] .p-data-grid-row {
        grid-template-rows: 100%;
    }

    :where(.p-data-grid-row) {
        background-color: dt('dataGrid.row.background', dt('dataGrid.surface'));
    }

    .p-data-grid[data-prepaint] .p-data-grid-thead-row,
    .p-data-grid[data-prepaint] .p-data-grid-row {
        grid-template-columns: var(--px-data-grid-declared-tracks);
    }

    .p-data-grid-thead-cell,
    .p-data-grid-column-group-cell,
    .p-data-grid-cell,
    .p-data-grid-group-cell,
    .p-data-grid-tfoot-cell {
        grid-row: 1;
    }

    .p-data-grid-thead-cell,
    .p-data-grid-column-group-cell,
    .p-data-grid-cell {
        display: block;
        box-sizing: border-box;
        min-width: 0px;
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
        line-height: var(--px-data-grid-row-height, 40px);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        unicode-bidi: isolate;
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    :where(.p-data-grid-cell) > * {
        line-height: normal;
        vertical-align: middle;
    }

    .p-data-grid-cell > .p-component {
        line-height: normal;
    }

    :where(.p-data-grid-cell) > :where(.p-data-grid-cell-editor, div, p, ul, ol, dl, section, article, header, footer, form, table, blockquote, pre) {
        line-height: inherit;
    }

    .p-data-grid-thead-cell[data-align="start"],
    .p-data-grid-cell[data-align="start"],
    .p-data-grid-tfoot-cell[data-align="start"] {
        text-align: start;
    }

    .p-data-grid-thead-cell[data-align="center"],
    .p-data-grid-cell[data-align="center"],
    .p-data-grid-tfoot-cell[data-align="center"] {
        text-align: center;
    }

    .p-data-grid-thead-cell[data-align="end"],
    .p-data-grid-cell[data-align="end"],
    .p-data-grid-tfoot-cell[data-align="end"] {
        text-align: end;
    }

    .p-data-grid-cell[data-align="end"],
    .p-data-grid-tfoot-cell[data-align="end"] {
        font-variant-numeric: tabular-nums;
    }

    .p-data-grid-thead-cell,
    .p-data-grid-column-group-cell {
        position: relative;
        isolation: isolate;
        font-weight: 600;
        line-height: var(--px-data-grid-header-row-height, var(--px-data-grid-row-height, 40px));
        user-select: none;
    }

    .p-data-grid[data-header-height="auto"] .p-data-grid-thead-cell,
    .p-data-grid[data-header-height="auto"] .p-data-grid-column-group-cell {
        align-content: start;
        padding-block: calc((var(--px-data-grid-row-height, 40px) - 1.35em) / 2);
        line-height: 1.35;
        white-space: normal;
        overflow-wrap: break-word;
    }

    :where(.p-data-grid:not([data-header-height="auto"])) .p-data-grid-thead-cell {
        display: flex;
        align-items: flex-start;
    }

    .p-data-grid-thead-cell[data-align="center"] {
        justify-content: center;
    }

    .p-data-grid-thead-cell[data-align="end"] {
        flex-direction: row-reverse;
        justify-content: flex-start;
    }

    .p-data-grid-thead-cell[data-align="end"] .p-data-grid-sort-button {
        flex-direction: row-reverse;
    }

    .p-data-grid-thead-cell[data-align="end"] .p-data-grid-column-menu-button {
        margin-inline: 0px 0.25rem;
    }

    .p-data-grid-thead-title,
    .p-data-grid-thead-cell > .p-data-grid-sort {
        min-width: 0px;
    }

    :where(.p-data-grid:not([data-header-height="auto"])) .p-data-grid-thead-cell > .p-data-grid-sort {
        display: flex;
        flex: 0 1 auto;
        align-self: stretch;
    }

    :where(.p-data-grid:not([data-header-height="auto"])) .p-data-grid-thead-cell > .p-data-grid-sort > .p-data-grid-sort-button {
        flex: 1 1 auto;
    }

    .p-data-grid-thead-cell[data-align="center"] > .p-data-grid-sort > .p-data-grid-sort-button {
        justify-content: center;
    }

    .p-data-grid-thead-title {
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .p-data-grid-column-group-cell {
        text-align: center;
        border-inline-end: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-thead-cell[data-frozen],
    .p-data-grid-column-group-cell[data-frozen],
    .p-data-grid-cell[data-frozen] {
        position: sticky;
        z-index: 1;
    }

    .p-data-grid-column-group-cell {
        overflow: visible;
    }

    .p-data-grid-column-group-cell[data-collapsible] > .p-data-grid-column-group-label {
        max-width: calc(100% - 1.75rem);
    }

    .p-data-grid-column-group-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        margin-inline-start: 0.25rem;
        padding: 0px;
        vertical-align: middle;
        color: inherit;
        cursor: pointer;
        background: none;
        border: 0px;
        border-radius: 4px;
    }

    .p-data-grid-column-group-toggle::before {
        width: 6px;
        height: 6px;
        content: "";
        border-style: solid;
        border-color: currentcolor;
        border-image: none;
        border-width: 0px 2px 2px 0px;
        transform: translate(1px) rotate(135deg);
    }

    .p-data-grid-column-group-toggle[aria-expanded="false"]::before {
        transform: translate(-1px) rotate(-45deg);
    }

    .p-data-grid-column-group-toggle:dir(rtl)::before {
        scale: -1 1;
    }

    .p-data-grid-column-group-toggle:hover {
        background: var(--p-data-grid-row-hover-background, rgb(0 0 0 / .06));
    }

    .p-data-grid-column-group-label {
        display: inline-block;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        vertical-align: top;
    }

    .p-data-grid-column-group-cell:not([data-frozen])[data-labelled] {
        padding-inline: 0px;
    }

    .p-data-grid-column-group-cell:not([data-frozen]) > .p-data-grid-column-group-label {
        position: sticky;
        box-sizing: border-box;
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
    }

    .p-data-grid-thead-cell[data-frozen],
    .p-data-grid-column-group-cell[data-frozen] {
        background: dt('dataGrid.header.background');
    }

    .p-data-grid-cell[data-frozen] {
        background: inherit;
    }

    :where(.p-data-grid:not([data-show-gridlines])) :is(.p-data-grid-thead-cell, .p-data-grid-cell, .p-data-grid-tfoot-cell, .p-data-grid-group-cell)[data-frozen="start"]:where([data-frozen-seam]:not([data-hidden])) {
        border-inline-end: 1px solid dt('dataGrid.frozen.seam.color', dt('dataGrid.border.color'));
    }

    :where(.p-data-grid:not([data-show-gridlines])) :is(.p-data-grid-thead-cell, .p-data-grid-cell, .p-data-grid-tfoot-cell, .p-data-grid-group-cell)[data-frozen="end"]:where([data-frozen-seam]:not([data-hidden])) {
        border-inline-start: 1px solid dt('dataGrid.frozen.seam.color', dt('dataGrid.border.color'));
    }

    .p-data-grid-range {
        border: 2px solid dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    .p-data-grid-range[data-open-start] {
        border-inline-start-width: 0px;
    }

    .p-data-grid-range[data-open-end] {
        border-inline-end-width: 0px;
    }

    .p-data-grid-fill-preview {
        border: 1px dashed dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    .p-data-grid-fill-preview[data-open-start] {
        border-inline-start-width: 0px;
    }

    .p-data-grid-fill-preview[data-open-end] {
        border-inline-end-width: 0px;
    }

    .p-data-grid-fill-handle {
        inset-block-end: -5px;
        inset-inline-end: -5px;
        width: 8px;
        height: 8px;
        box-sizing: border-box;
        border: 1px solid dt('dataGrid.row.background', dt('dataGrid.surface'));
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
        cursor: crosshair;
    }

    .p-data-grid-table-container[data-filling] {
        cursor: crosshair;
        user-select: none;
    }

    .p-data-grid:not([data-prepaint]) .p-data-grid-thead-cell:not([data-placed]),
    .p-data-grid:not([data-prepaint]) .p-data-grid-column-group-cell:not([data-placed]),
    .p-data-grid[data-prepaint] .p-data-grid-column-group-cell:not([data-placed], [data-declared]),
    .p-data-grid-thead-cell[data-hidden],
    .p-data-grid-cell[data-hidden],
    .p-data-grid-cell[data-skip] {
        display: none;
    }

    .p-data-grid[data-prepaint] .p-data-grid-column-group-cell[data-declared] {
        grid-column: var(--px-data-grid-declared-column);
    }

    .p-data-grid-column-resizer {
        position: absolute;
        top: 0px;
        bottom: 0px;
        inset-inline-end: 0px;
        z-index: 1;
        width: 8px;
        cursor: col-resize;
        touch-action: none;
        user-select: none;
    }

    .p-data-grid-column-resizer::after {
        content: "";
        position: absolute;
        top: 25%;
        bottom: 25%;
        inset-inline-end: 3px;
        width: 2px;
        background: dt('dataGrid.border.color');
    }

    .p-data-grid-column-resizer:not([data-active][data-width])::before {
        content: "";
        position: absolute;
        inset-block: 0px;
        inset-inline: min(0px, 100% - 24px) 0px;
    }

    .p-data-grid-column-resizer[hidden] {
        display: none;
    }

    @media (pointer: coarse) {
        .p-data-grid-column-resizer {
            width: 24px;
        }
    }

    .p-data-grid-column-resizer[data-active]::after {
        top: 0px;
        bottom: 0px;
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    .p-data-grid-column-resizer[data-active][data-width]::before {
        content: attr(data-width) " px";
        position: absolute;
        top: 50%;
        inset-inline-end: 10px;
        translate: 0px -50%;
        padding: 0.125rem 0.4375rem;
        border-radius: 999px;
        font-size: 0.6875rem;
        font-weight: 600;
        line-height: 1rem;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: dt('dataGrid.surface');
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
        pointer-events: none;
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-column-resizer[data-active][data-width]::before {
            background: color-mix(in srgb,dt('dataGrid.range.border.color', dt('dataGrid.accent.color')),dt('dataGrid.header.text.color', dt('dataGrid.text.color')));
        }
    }

    .p-data-grid-column-drop-indicator {
        width: 3px;
        margin-inline-start: -1.5px;
        border-radius: 2px;
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
        box-shadow: 0 0 0 3px dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-column-drop-indicator {
            box-shadow: 0 0 0 3px color-mix(in srgb,dt('dataGrid.range.border.color', dt('dataGrid.accent.color')) 22%,transparent);
        }
    }

    .p-data-grid-column-drop-indicator:is([data-zone="start"], [data-zone="end"]) {
        width: 5px;
        margin-inline-start: -2.5px;
    }

    .p-data-grid-thead-cell[data-reorder-source],
    .p-data-grid-column-group-cell[data-reorder-source] {
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-thead-cell[data-reorder-source],
        .p-data-grid-column-group-cell[data-reorder-source] {
            background: color-mix(in srgb,dt('dataGrid.range.border.color', dt('dataGrid.accent.color')) 8%,dt('dataGrid.header.background'));
        }
    }

    .p-data-grid-thead-cell[data-reorder-source] > *,
    .p-data-grid-column-group-cell[data-reorder-source] > * {
        opacity: 0.4;
    }

    .p-data-grid-column-drag-ghost {
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
        font-weight: 600;
        line-height: var(--px-data-grid-row-height, 40px);
        text-overflow: ellipsis;
        color: dt('dataGrid.header.text.color', dt('dataGrid.text.color'));
        background: dt('dataGrid.header.background');
        border: 1px solid dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
        border-radius: 6px;
        box-shadow: var(--p-data-grid-drag-shadow, 0 10px 28px rgb(0 0 0 / .18), 0 2px 6px rgb(0 0 0 / .12));
        scale: 1.03;
    }

    .p-data-grid-sort-button {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        min-width: 24px;
        min-height: 24px;
        max-width: 100%;
        padding: 0px;
        border: 0px;
        background: none;
        color: inherit;
        font: inherit;
        cursor: pointer;
    }

    .p-data-grid-sort-indicator,
    .p-data-grid-sort-priority {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
    }

    .p-data-grid-sort-indicator {
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
        transition: color 0.15s ease-out;
    }

    .p-data-grid-sort[data-sorted] .p-data-grid-sort-indicator {
        color: dt('dataGrid.sort.active.color', dt('dataGrid.focus.ring.color'));
    }

    .p-data-grid-sort-indicator:empty,
    .p-data-grid-sort-priority:empty,
    .p-data-grid-sort-indicator[hidden],
    .p-data-grid-row-toggle-indicator[hidden] {
        display: none;
    }

    .p-data-grid-sort-priority {
        min-width: 1.25rem;
        height: 1.25rem;
        justify-content: center;
        border-radius: 999px;
        font-size: 0.75rem;
        line-height: 1;
        color: dt('dataGrid.row.selected.text.color', dt('dataGrid.text.color'));
        background: dt('dataGrid.row.selected.background', dt('dataGrid.accent.color'));
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-sort-priority {
            background: var(--p-data-grid-row-selected-background, color-mix(in srgb, dt('dataGrid.accent.color') 12%, transparent));
        }
    }

    .p-data-grid-row-toggle-indicator {
        display: inline-flex;
        align-items: center;
    }

    .p-data-grid-row-number {
        font-variant-numeric: tabular-nums;
        color: dt('dataGrid.row.number.color', dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161')));
    }

    .p-data-grid-loading,
    .p-data-grid-error {
        position: sticky;
        inset-block: var(--px-data-grid-overlay-top, 0px) 0;
        inset-inline-start: 0px;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--px-data-grid-overlay-width, 100%);
        height: var(--px-data-grid-overlay-height, 100%);
        margin-block-end: calc(-1 * var(--px-data-grid-overlay-height, 0px));
    }

    .p-data-grid-table ~ :is(.p-data-grid-loading, .p-data-grid-error) {
        margin-block: calc(-1 * var(--px-data-grid-overlay-height, 0px)) 0;
    }

    .p-data-grid-loading {
        z-index: 4;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
        background: dt('dataGrid.surface');
        pointer-events: none;
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-loading {
            background: color-mix(in srgb,dt('dataGrid.surface') 60%,transparent);
        }
    }

    .p-data-grid-loading[hidden],
    .p-data-grid-error[hidden] {
        display: none;
    }

    .p-data-grid-error {
        z-index: 5;
        flex-direction: column;
        gap: 0.75rem;
        padding: 1rem;
        color: dt('dataGrid.text.color');
        text-align: center;
        background: dt('dataGrid.surface');
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-error {
            background: color-mix(in srgb,dt('dataGrid.surface') 88%,transparent);
        }
    }

    .p-data-grid-error-retry {
        min-height: 2rem;
        padding: 0px 0.875rem;
        font: inherit;
        color: inherit;
        cursor: pointer;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: dt('dataGrid.error.retry.border.radius', '.375rem');
    }

    .p-data-grid-error-retry:hover {
        background: dt('dataGrid.row.hover.background');
    }

    .p-data-grid-error-retry:focus-visible {
        outline: 2px solid dt('dataGrid.focus.ring.color');
        outline-offset: 2px;
    }

    .p-data-grid-tbody {
        position: relative;
        display: block;
    }

    .p-data-grid-empty-tbody {
        position: sticky;
        inset-inline-start: 0px;
        display: block;
        box-sizing: border-box;
    }

    .p-data-grid-empty-cell {
        padding: 2rem 0.75rem;
        text-align: center;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
    }

    .p-data-grid-live-region {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }

    .p-data-grid-spacer {
        width: 1px;
    }

    .p-data-grid-render-zone {
        position: absolute;
        top: 0px;
        left: 0px;
        right: 0px;
        will-change: transform;
    }

    .p-data-grid-cell-editor {
        position: relative;
        display: block;
        height: 100%;
        min-width: 0px;
    }

    .p-data-grid-cell-editor-input {
        box-sizing: border-box;
        width: 100%;
        height: calc(var(--px-data-grid-row-height, 40px) - 8px);
        margin: 0px;
        padding: 0px 0.5rem;
        font: inherit;
        line-height: normal;
        color: inherit;
        vertical-align: middle;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.input.border.color', dt('dataGrid.border.color'));
        border-radius: 4px;
    }

    .p-data-grid-cell-editor-input[type="checkbox"] {
        width: auto;
        height: auto;
    }

    .p-data-grid-cell-editor-error {
        position: absolute;
        inset-inline-start: 0px;
        top: 100%;
        z-index: 3;
        padding: 0px 0.5rem;
        font-size: 0.8125rem;
        font-weight: 400;
        line-height: 1.6;
        inline-size: max-content;
        max-inline-size: 20rem;
        color: dt('dataGrid.invalid.text.color');
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.invalid.color');
        border-radius: 4px;
    }

    .p-data-grid-cell-editor-error[data-placement="above"] {
        top: auto;
        bottom: 100%;
    }

    .p-data-grid-cell-editor-error[data-align="end"] {
        inset-inline: auto 0px;
    }

    .p-data-grid-row[data-pinned] {
        position: absolute;
        inset-block-start: -10000px;
        inset-inline-start: 0px;
        width: 100%;
    }

    .p-data-grid-row-editor {
        display: inline-flex;
        gap: 0.5rem;
        align-items: center;
    }

    .p-data-grid-row-editor-button {
        padding: 0px 0.5rem;
        font: inherit;
        line-height: 1.6;
        color: inherit;
        cursor: pointer;
        background: none;
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 4px;
    }

    .p-data-grid-group-row,
    .p-data-grid-footer-row {
        display: grid;
        grid-template-rows: var(--px-data-grid-row-height, 40px);
        height: var(--px-data-grid-row-height, 40px);
        font-weight: 600;
        background: dt('dataGrid.group.background');
    }

    .p-data-grid-group-row > *,
    .p-data-grid-footer-row > * {
        grid-row: 1;
    }

    .p-data-grid-group-cell {
        z-index: 1;
        grid-column: 1 / -1;
        justify-self: start;
        box-sizing: border-box;
        min-width: 0px;
        max-width: 100%;
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
        line-height: var(--px-data-grid-row-height, 40px);
        white-space: nowrap;
        background: dt('dataGrid.group.background');
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid[data-prepaint] .p-data-grid-group-cell[data-declared] {
        grid-column: 1 / span var(--px-data-grid-declared-span);
        justify-self: stretch;
    }

    .p-data-grid-group-label {
        position: sticky;
        inset-inline-start: 0px;
        display: inline-block;
        max-width: 100%;
        overflow: hidden;
        vertical-align: top;
        text-overflow: ellipsis;
    }

    .p-data-grid-group-cell[data-frozen] {
        position: sticky;
        inset-inline-start: 0px;
    }

    .p-data-grid-group-cell[data-frozen] > .p-data-grid-group-label {
        position: static;
    }

    .p-data-grid-group-row .p-data-grid-cell[data-frozen],
    .p-data-grid-footer-row .p-data-grid-cell[data-frozen] {
        background: dt('dataGrid.group.background');
    }

    .p-data-grid-group-count {
        margin-inline-start: 0.5rem;
        font-weight: 400;
    }

    .p-data-grid-group-value,
    .p-data-grid-group-count {
        unicode-bidi: isolate;
    }

    .p-data-grid-selection {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        vertical-align: middle;
    }

    .p-data-grid-selection[hidden] {
        display: none;
    }

    .p-data-grid[data-header-height="auto"] .p-data-grid-thead-cell .p-data-grid-selection {
        min-height: 1.35em;
    }

    .p-data-grid-new-rows {
        position: sticky;
        inset-inline-start: 0px;
        z-index: 4;
        display: flex;
        justify-content: center;
        width: 100%;
        height: 0px;
        overflow: visible;
        pointer-events: none;
    }

    .p-data-grid-new-rows[hidden] {
        display: none;
    }

    .p-data-grid-new-rows-button {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        height: fit-content;
        margin-block-start: 0.5rem;
        padding: 0.3125rem 0.875rem 0.3125rem 0.6875rem;
        border: 0px;
        border-radius: 999px;
        font: inherit;
        font-size: 0.8125rem;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: dt('dataGrid.surface');
        background: dt('dataGrid.sort.active.color', dt('dataGrid.focus.ring.color'));
        box-shadow: var(--p-data-grid-floating-shadow, 0 1px 2px rgb(0 0 0 / .12), 0 4px 12px rgb(0 0 0 / .12));
        cursor: pointer;
        pointer-events: auto;
        animation: 0.18s cubic-bezier(0.23, 1, 0.32, 1) 0s 1 normal none running p-data-grid-new-rows-in;
    }

    .p-data-grid-new-rows-button::before {
        content: "";
        width: 0.4375rem;
        height: 0.4375rem;
        margin-block-start: 0.1875rem;
        border-block-start: 2px solid currentcolor;
        border-inline-start: 2px solid currentcolor;
        transform: rotate(45deg);
    }

    .p-data-grid-new-rows-button:hover {
        filter: brightness(1.08);
    }

    .p-data-grid-new-rows-button:active {
        transform: scale(0.97);
    }

    .p-data-grid-new-rows-button:focus-visible {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
        .p-data-grid-new-rows-button {
            animation: none;
        }
    }

    .p-data-grid-paginator [aria-disabled="true"],
    .p-data-grid-export-button[aria-disabled="true"] {
        opacity: 0.5;
        cursor: default;
    }

    .p-data-grid-footer-row {
        position: sticky;
        bottom: 0px;
        z-index: 2;
        background: dt('dataGrid.footer.background', dt('dataGrid.group.background'));
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-footer-row .p-data-grid-group-cell,
    .p-data-grid-footer-row .p-data-grid-cell[data-frozen] {
        background: dt('dataGrid.footer.background', dt('dataGrid.group.background'));
    }

    .p-data-grid-table[data-foot] {
        display: flex;
        flex-direction: column;
        padding-bottom: var(--px-data-grid-foot-height);
    }

    .p-data-grid-table[data-foot] > * {
        order: 2;
    }

    .p-data-grid-table[data-foot] > .p-data-grid-thead {
        order: 0;
    }

    .p-data-grid-table[data-foot] > :is(.p-data-grid-footer-row, .p-data-grid-tfoot) {
        order: 1;
        flex: 0 0 auto;
        top: calc(100% - var(--px-data-grid-foot-height));
        bottom: auto;
        margin-bottom: calc(-1 * var(--px-data-grid-foot-height));
    }

    .p-data-grid-header,
    .p-data-grid-footer {
        flex: 0 0 auto;
        padding: 0.75rem 1rem;
        color: dt('dataGrid.header.text.color', dt('dataGrid.text.color'));
        background: dt('dataGrid.header.background');
    }

    .p-data-grid-header {
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-footer {
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-tfoot {
        position: sticky;
        bottom: 0px;
        z-index: 2;
        display: block;
        font-weight: 600;
        background: dt('dataGrid.footer.background', dt('dataGrid.group.background'));
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-tfoot-row {
        display: grid;
        grid-template-rows: var(--px-data-grid-row-height, 40px);
        height: var(--px-data-grid-row-height, 40px);
    }

    .p-data-grid-tfoot-cell {
        display: block;
        box-sizing: border-box;
        min-width: 0px;
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
        overflow: hidden;
        line-height: var(--px-data-grid-row-height, 40px);
        text-overflow: ellipsis;
        unicode-bidi: isolate;
        white-space: nowrap;
        background: dt('dataGrid.footer.background', dt('dataGrid.group.background'));
    }

    :where(.p-data-grid-tfoot-row + .p-data-grid-tfoot-row) > .p-data-grid-tfoot-cell {
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-tfoot-cell:not([data-placed]) {
        display: none;
    }

    .p-data-grid-tfoot-cell[data-frozen] {
        position: sticky;
        z-index: 1;
    }

    .p-data-grid-tfoot-cell[data-row-span] {
        z-index: 2;
        align-content: center;
    }

    .p-data-grid-tfoot-cell[data-row-span]:not([data-frozen]) {
        position: relative;
    }

    .p-data-grid-sticky-groups {
        position: sticky;
        z-index: 2;
        display: block;
        height: 0px;
        overflow: visible;
        clip-path: inset(0px -100vw -100vh);
    }

    .p-data-grid-sticky-groups [data-focus] .p-data-grid-group-cell {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: dt('dataGrid.focus.ring.offset');
    }

    .p-data-grid-sticky-groups[hidden] {
        display: none;
    }

    .p-data-grid-sticky-groups > :last-child {
        box-shadow: 0 1px 0 dt('dataGrid.border.color');
    }

    .p-data-grid-frozen-tbody {
        position: sticky;
        z-index: 2;
        display: block;
        background: dt('dataGrid.surface');
        border-bottom: 2px solid dt('dataGrid.border.color');
    }

    .p-data-grid-frozen-bottom-tbody {
        position: sticky;
        z-index: 2;
        display: block;
        background: dt('dataGrid.surface');
        border-top: 2px solid dt('dataGrid.border.color');
    }

    .p-data-grid-group-footer {
        display: grid;
        grid-template-rows: var(--px-data-grid-row-height, 40px);
        height: var(--px-data-grid-row-height, 40px);
        font-weight: 600;
        background: dt('dataGrid.group.background');
    }

    .p-data-grid-group-footer > * {
        grid-row: 1;
    }

    .p-data-grid-group-footer .p-data-grid-cell[data-frozen] {
        background: dt('dataGrid.group.background');
    }

    .p-data-grid-row-reorder,
    .p-data-grid-row-drag-source {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.5rem;
        height: 1.5rem;
        vertical-align: middle;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
        cursor: grab;
        touch-action: none;
        user-select: none;
        border-radius: 4px;
    }

    .p-data-grid-row-reorder::before,
    .p-data-grid-row-drag-source:empty::before {
        width: 0.625rem;
        height: 0.9375rem;
        content: "";
        background: radial-gradient(circle, currentcolor 1.25px, transparent 1.5px) 0px 0px / 0.3125rem 0.3125rem;
    }

    .p-data-grid-row-reorder-ghost {
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
        line-height: var(--px-data-grid-row-height, 40px);
        color: dt('dataGrid.text.color');
        text-overflow: ellipsis;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        opacity: 0.9;
    }

    .p-data-grid-row-reorder-indicator {
        height: 2px;
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    .p-data-grid-thead-cell[data-row-span] {
        z-index: 1;
        background: dt('dataGrid.header.background');
    }

    .p-data-grid[data-row-span] .p-data-grid-row {
        contain: none;
    }

    .p-data-grid-cell[data-row-span] {
        z-index: 1;
        overflow: visible;
        background: dt('dataGrid.row.background', dt('dataGrid.surface'));
    }

    .p-data-grid-cell[data-row-span]:not([data-frozen]) {
        position: relative;
    }

    .p-data-grid-cell[data-row-span] > * {
        position: sticky;
        top: var(--px-data-grid-sticky-top, 0);
        display: inline-block;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        vertical-align: top;
    }

    .p-data-grid-row-toggle {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: center;
        width: 24px;
        vertical-align: middle;
    }

    .p-data-grid-row-toggle-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        padding: 0px;
        color: inherit;
        cursor: pointer;
        background: none;
        border: 0px;
        border-radius: 4px;
    }

    .p-data-grid-row-toggle:not([data-expandable]) .p-data-grid-row-toggle-button {
        visibility: hidden;
    }

    .p-data-grid-detail-row {
        position: sticky;
        inset-inline-start: 0px;
        display: block;
        box-sizing: border-box;
        background: dt('dataGrid.detail.background');
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-detail-cell {
        box-sizing: border-box;
        padding: 0.75rem;
    }

    .p-data-grid-loading-row {
        height: var(--px-data-grid-row-height, 40px);
    }

    .p-data-grid-loading-row .p-data-grid-detail-cell {
        padding: 0px 0.75rem;
        line-height: var(--px-data-grid-row-height, 40px);
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
    }

    .p-data-grid-row[data-loading] .p-data-grid-cell::before,
    .p-data-grid-group-row[data-loading] .p-data-grid-group-label::before {
        display: block;
        width: 60%;
        height: 0.75rem;
        margin-block-start: calc((var(--px-data-grid-row-height, 40px) - .75rem) / 2);
        content: "";
        background: dt('dataGrid.skeleton.background');
        border-radius: 4px;
    }

    .p-data-grid-pagination,
    .p-data-grid-status-bar,
    .p-data-grid-toolbar {
        display: flex;
        flex: 0 0 auto;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.5rem;
        padding: 0.375rem 0.75rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.header.background');
    }

    .p-data-grid-pagination,
    .p-data-grid-status-bar {
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-toolbar {
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-pagination[hidden] {
        display: none;
    }

    .p-data-grid-status-bar {
        font-size: 0.875rem;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
    }

    .p-data-grid-column-menu {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        align-self: center;
        vertical-align: middle;
    }

    .p-data-grid-set-filter {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 14rem;
        color: dt('dataGrid.text.color');
    }

    .p-data-grid-set-filter[hidden] {
        display: none;
    }

    .p-data-grid-column-toggle,
    .p-data-grid-export {
        display: inline-flex;
        align-items: center;
    }

    .p-data-grid-export-button {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;
    }

    .p-data-grid-export-button:where(:not(.p-data-grid-export-ui[data-preset="tailwind"] *)) {
        padding: 0px;
        font: inherit;
        color: inherit;
        background: none;
        border: 0px;
    }

    .p-data-grid-group-panel {
        display: flex;
        flex: 0 0 auto;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        min-height: 44px;
        box-sizing: border-box;
        padding: 0.375rem 0.75rem;
        font-size: 0.875rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.header.background');
        border-bottom: 1px dashed dt('dataGrid.border.color');
    }

    .p-data-grid-group-panel[data-drop-target] {
        background: dt('dataGrid.row.hover.background');
        box-shadow: inset 0 0 0 2px dt('dataGrid.focus.ring.color');
    }

    .p-data-grid-filter-builder {
        display: block;
        flex: 0 0 auto;
        box-sizing: border-box;
        padding: 0.75rem;
        font-size: 0.875rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.header.background');
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-pivot-panel {
        display: flex;
        flex: 0 0 auto;
        flex-wrap: wrap;
        align-items: stretch;
        gap: 0.75rem;
        padding: 0.75rem;
        font-size: 0.875rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.header.background');
        border-bottom: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-column-group-cell[data-pivot-kind="label"] {
        font-weight: 400;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
    }

    .p-data-grid-tool-panel {
        display: flex;
        flex-direction: row-reverse;
        align-self: stretch;
        min-width: 0px;
        font-size: 0.875rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.header.background');
        border-inline-start: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-tool-panel-rail {
        display: flex;
        flex: 0 0 auto;
        flex-direction: column;
        gap: 0.25rem;
        padding: 0.375rem 0.25rem;
    }

    :where(.p-data-grid-tool-panel-button) {
        position: relative;
        flex-direction: column;
        gap: 0.375rem;
        min-width: 2.75rem;
        min-height: 2.75rem;
        padding-block: 0.625rem;
    }

    .p-data-grid-tool-panel-button > span:not(.p-data-grid-tool-panel-badge) {
        writing-mode: vertical-rl;
    }

    .p-data-grid-tool-panel-button[aria-expanded="true"] {
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.row.hover.background');
    }

    .p-data-grid-tool-panel-button[aria-expanded="true"]::before {
        position: absolute;
        inset-block: 0.375rem;
        inset-inline-start: 0px;
        width: 2px;
        content: "";
        background: dt('dataGrid.accent.color');
        border-radius: 2px;
    }

    .p-data-grid-tool-panel-badge {
        min-width: 1.25rem;
        padding: 0px 0.25rem;
        font-size: 0.75rem;
        font-weight: 600;
        line-height: 1.25rem;
        text-align: center;
        font-variant-numeric: tabular-nums;
        color: dt('dataGrid.accent.contrast.color');
        background: dt('dataGrid.accent.color');
        border-radius: 999px;
    }

    .p-data-grid-tool-panel-body {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        width: min(15rem, 60vw);
        min-height: 16rem;
        box-sizing: border-box;
        padding: 0.5rem;
        contain: size;
        border-inline-end: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-tool-panel-search {
        flex: 0 0 auto;
        width: 100%;
    }

    @media (max-width: 40rem) {
        .p-data-grid-tool-panel {
            position: relative;
        }

        .p-data-grid-tool-panel-body {
            position: absolute;
            inset-block: 0px;
            inset-inline-end: 100%;
            z-index: 6;
            width: min(15rem, 100vw - 4rem);
            background: dt('dataGrid.header.background');
            border-inline-start: 1px solid dt('dataGrid.border.color');
            box-shadow: var(--p-data-grid-floating-shadow, 0 1px 2px rgb(0 0 0 / .12), 0 4px 12px rgb(0 0 0 / .12));
        }
    }

    .p-data-grid-tool-panel-list {
        display: flex;
        flex: 1 1 0px;
        flex-direction: column;
        gap: 0.125rem;
        min-height: 0px;
        margin: 0px;
        padding: 0px;
        overflow-y: auto;
        overscroll-behavior: contain;
        list-style: none;
    }

    .p-data-grid-tool-panel-item {
        display: flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 0.125rem;
        min-height: 2.25rem;
        padding-inline-start: 0.375rem;
        border-radius: 6px;
    }

    .p-data-grid-tool-panel-item[draggable="true"] {
        cursor: grab;
    }

    .p-data-grid-tool-panel-item[data-dragging] {
        opacity: 0.5;
    }

    .p-data-grid-tool-panel-item[data-drop-target] {
        box-shadow: inset 0 2px 0 0 dt('dataGrid.focus.ring.color');
    }

    .p-data-grid-tool-panel-item[data-active] > .p-data-grid-tool-panel-item-title {
        font-weight: 600;
    }

    .p-data-grid-tool-panel-item-title {
        display: flex;
        flex: 1 1 0px;
        align-items: center;
        gap: 0.5rem;
        min-width: 0px;
    }

    .p-data-grid-tool-panel-item-title > span,
    span.p-data-grid-tool-panel-item-title {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    label.p-data-grid-tool-panel-item-title {
        cursor: pointer;
    }

    .p-data-grid-tool-panel-more,
    .p-data-grid-tool-panel-count {
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
        font-size: 0.8125rem;
        font-variant-numeric: tabular-nums;
    }

    .p-data-grid-tool-panel-more {
        flex: 0 0 auto;
        padding: 0.25rem 0.375rem;
    }

    .p-data-grid-tool-panel-actions {
        display: flex;
        flex: 0 0 auto;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.25rem;
        padding-top: 0.25rem;
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-paginator {
        display: flex;
        flex: 1 1 auto;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 0.25rem;
    }

    .p-data-grid-paginator-report {
        padding: 0px 0.75rem;
        font-size: 0.875rem;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
        font-variant-numeric: tabular-nums;
    }

    .p-data-grid-paginator-rows {
        margin-inline-start: 0.75rem;
    }

    .p-data-grid-status {
        display: flex;
        gap: 1.25rem;
        min-width: 0px;
        max-width: 100%;
        overflow-x: auto;
        scrollbar-width: none;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
    }

    .p-data-grid-status-item {
        flex: 0 0 auto;
    }

    .p-data-grid-toolbar-spacer {
        flex: 1 1 auto;
    }

    .p-data-grid-column-menu-button {
        margin-inline-start: 0.25rem;
    }

    .p-data-grid-column-menu-items,
    .p-data-grid-column-chooser {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 12rem;
    }

    .p-data-grid-column-menu-items > * {
        justify-content: flex-start;
    }

    .p-data-grid-column-menu-separator {
        flex: 0 0 auto;
        block-size: 1px;
        margin-block: 0.25rem;
        background: dt('dataGrid.border.color');
    }

    .p-data-grid-column-menu-items > [role="menuitem"]:focus {
        outline: 2px solid dt('dataGrid.focus.ring.color');
        outline-offset: -2px;
    }

    .p-data-grid-context-menu {
        z-index: dt('dataGrid.overlay.z.index', '1000');
        box-sizing: border-box;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 12rem;
        max-height: calc(100vh - 1rem);
        overflow-y: auto;
        padding: 0.375rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: dt('dataGrid.context.menu.border.radius', '.5rem');
        box-shadow: var(--p-data-grid-overlay-shadow, 0 8px 24px rgb(0 0 0 / .12));
    }

    .p-data-grid-context-menu[data-open] {
        display: flex;
    }

    .p-data-grid-context-menu > [role="menuitem"] {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-height: 2rem;
        padding: 0px 0.625rem;
        font: inherit;
        color: inherit;
        text-align: start;
        cursor: pointer;
        background: transparent;
        border: 0px;
        border-radius: calc(dt('dataGrid.context.menu.border.radius', '.5rem') - .125rem);
    }

    .p-data-grid-context-menu > [role="menuitem"]:hover:not(:disabled, [aria-disabled="true"]) {
        background: dt('dataGrid.row.hover.background');
    }

    .p-data-grid-context-menu > [role="menuitem"]:is(:disabled, [aria-disabled="true"]) {
        cursor: default;
        opacity: 0.5;
    }

    .p-data-grid-context-menu > [role="menuitem"]:focus {
        outline: 2px solid dt('dataGrid.focus.ring.color');
        outline-offset: -2px;
    }

    :dir(rtl) .p-data-grid-icon-flip {
        transform: scaleX(-1);
    }

    .p-data-grid-column-chooser-list {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        max-height: min(20rem, 50vh);
        overflow-y: auto;
        overscroll-behavior: contain;
    }

    .p-data-grid-column-chooser-item {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.25rem 0.5rem;
        cursor: pointer;
    }

    .p-data-grid-column-chooser-search {
        width: 100%;
        margin-bottom: 0.375rem;
    }

    .p-data-grid-column-chooser-more {
        padding: 0.25rem 0.5rem;
        color: dt('dataGrid.muted.text.color', dt('text.muted.color', '#616161'));
        font-size: 0.8125rem;
        font-variant-numeric: tabular-nums;
    }

    .p-data-grid-column-chooser-actions {
        display: flex;
        gap: 0.25rem;
        margin-top: 0.25rem;
        padding-top: 0.25rem;
        border-top: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-filter-menu-button[data-active] {
        color: dt('dataGrid.sort.active.color', dt('dataGrid.focus.ring.color'));
    }

    .p-data-grid-filter-menu {
        inline-size: min(16rem, 100vw - 2rem);
    }

    .p-data-grid-filter-menu:where(:not(.p-data-grid-filter-menu-ui[data-preset="tailwind"] *)) {
        display: grid;
        gap: 0.75rem;
    }

    .p-data-grid-filter-menu-rule:where(:not(.p-data-grid-filter-menu-ui[data-preset="tailwind"] *)) {
        display: grid;
        gap: 0.5rem;
    }

    .p-data-grid-filter-menu-rule {
        padding-block-end: 0.75rem;
        border-block-end: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-filter-menu-remove {
        justify-self: end;
    }

    .p-data-grid-filter-menu-add {
        justify-self: start;
    }

    .p-data-grid-filter-menu-operator {
        padding-block-end: 0.75rem;
        border-block-end: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-filter-menu-actions {
        display: flex;
        justify-content: space-between;
        gap: 0.5rem;
        padding-block-start: 0.75rem;
        border-block-start: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-group-panel[data-disabled] .p-data-grid-group-panel-item {
        cursor: default;
    }

    .p-data-grid[data-density="compact"] {
        --_p-data-grid-cell-padding: dt('dataGrid.cell.sm.padding', '0 .5rem');
        font-size: 0.875rem;
    }

    .p-data-grid[data-density="comfortable"] {
        --_p-data-grid-cell-padding: dt('dataGrid.cell.lg.padding', '0 1rem');
    }

    :where(.p-data-grid[data-striped-rows] .p-data-grid-row[data-odd]) {
        background-color: dt('dataGrid.row.striped.background');
    }

    .p-data-grid[data-show-gridlines] .p-data-grid-thead-cell,
    .p-data-grid[data-show-gridlines] .p-data-grid-cell,
    .p-data-grid[data-show-gridlines] .p-data-grid-tfoot-cell {
        border-inline-end: 1px solid dt('dataGrid.gridline.color', dt('dataGrid.border.color'));
    }

    .p-data-grid-column-reorder {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        cursor: grab;
        user-select: none;
    }

    .p-data-grid-column-reorder-target {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-width: 0px;
    }

    .p-data-grid-column-reorder-indicator-up,
    .p-data-grid-column-reorder-indicator-down {
        position: fixed;
        top: 0px;
        left: 0px;
        z-index: dt('dataGrid.overlay.z.index', '1000');
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        color: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    .p-data-grid-column-reorder-indicator-up {
        translate: -50% -100%;
    }

    .p-data-grid-column-reorder-indicator-down {
        translate: -50%;
    }

    .p-data-grid-column-resize-indicator {
        width: dt('dataGrid.resize.indicator.width', '2px');
        translate: -50%;
        background: dt('dataGrid.resize.indicator.color', dt('dataGrid.range.border.color', dt('dataGrid.accent.color')));
    }

    .p-data-grid-row-editor-init,
    .p-data-grid-row-editor-save,
    .p-data-grid-row-editor-cancel {
        display: inline-flex;
    }

    .p-data-grid-row-editor-init > .p-data-grid-row-editor-button,
    .p-data-grid-row-editor-save > .p-data-grid-row-editor-button,
    .p-data-grid-row-editor-cancel > .p-data-grid-row-editor-button {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
    }

    :where(.p-data-grid-cell-editor:not([data-editing])),
    .p-data-grid-cell-editor-display {
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .p-data-grid-cell-editor-display {
        display: block;
        min-width: 0px;
    }

    .p-data-grid-cell-editor-content {
        display: flex;
        align-items: center;
        height: 100%;
        min-width: 0px;
    }

    .p-data-grid-cell-editor-content > :is(input:not([type="checkbox"], [type="radio"]), select, textarea) {
        flex: 1 1 auto;
        min-width: 0px;
    }

    .p-data-grid-cell[data-align="end"] .p-data-grid-cell-editor-content {
        justify-content: flex-end;
    }

    .p-data-grid-cell[data-align="center"] .p-data-grid-cell-editor-content {
        justify-content: center;
    }

    .p-data-grid-column-reorder[hidden],
    .p-data-grid-column-reorder-indicator-up[hidden],
    .p-data-grid-column-reorder-indicator-down[hidden],
    .p-data-grid-column-resize-indicator[hidden],
    .p-data-grid-row-editor-init[hidden],
    .p-data-grid-row-editor-save[hidden],
    .p-data-grid-row-editor-cancel[hidden],
    .p-data-grid-cell-editor-display[hidden],
    .p-data-grid-cell-editor-content[hidden] {
        display: none;
    }

    :where(.p-data-grid[data-row-hover] .p-data-grid-row[data-hover]:not([data-selected])) > .p-data-grid-cell,
    :where(.p-data-grid[data-row-hover] .p-data-grid-row[data-hover]:not([data-selected])) > .p-data-grid-cell[data-frozen] {
        background-image: linear-gradient(dt('dataGrid.row.hover.background'),dt('dataGrid.row.hover.background'));
    }

    @supports (color: color-mix(in lab, red, red)) {
        :where(.p-data-grid[data-row-hover] .p-data-grid-row[data-hover]:not([data-selected])) > .p-data-grid-cell,
        :where(.p-data-grid[data-row-hover] .p-data-grid-row[data-hover]:not([data-selected])) > .p-data-grid-cell[data-frozen] {
            background-image: linear-gradient(color-mix(in srgb,dt('dataGrid.row.hover.background') dt('dataGrid.row.hover.strength', '60%'),transparent),color-mix(in srgb,dt('dataGrid.row.hover.background') dt('dataGrid.row.hover.strength', '60%'),transparent));
        }
    }

    :where(.p-data-grid[data-column-hover]) .p-data-grid-cell[data-hover],
    :where(.p-data-grid[data-column-hover]) .p-data-grid-thead-cell[data-hover] {
        background: dt('dataGrid.row.hover.background');
    }

    .p-data-grid-group-row[data-hover],
    .p-data-grid-group-row[data-hover] .p-data-grid-group-cell {
        background: dt('dataGrid.row.hover.background');
    }

    :where(.p-data-grid[data-highlight-on-select] .p-data-grid-row[data-selected]) {
        position: relative;
        background-image: linear-gradient(dt('dataGrid.row.selected.background', dt('dataGrid.accent.color')),dt('dataGrid.row.selected.background', dt('dataGrid.accent.color')));
        color: dt('dataGrid.row.selected.text.color', dt('dataGrid.text.color'));
    }

    @supports (color: color-mix(in lab, red, red)) {
        :where(.p-data-grid[data-highlight-on-select] .p-data-grid-row[data-selected]) {
            background-image: linear-gradient(var(--p-data-grid-row-selected-background, color-mix(in srgb, dt('dataGrid.accent.color') 12%, transparent)),var(--p-data-grid-row-selected-background, color-mix(in srgb, dt('dataGrid.accent.color') 12%, transparent)));
        }
    }

    :where(.p-data-grid[data-highlight-on-select][data-row-hover] .p-data-grid-row[data-selected][data-hover]) {
        background-image: linear-gradient(dt('dataGrid.row.selected.hover.background', dt('dataGrid.accent.color')),dt('dataGrid.row.selected.hover.background', dt('dataGrid.accent.color')));
    }

    @supports (color: color-mix(in lab, red, red)) {
        :where(.p-data-grid[data-highlight-on-select][data-row-hover] .p-data-grid-row[data-selected][data-hover]) {
            background-image: linear-gradient(var(--p-data-grid-row-selected-hover-background, color-mix(in srgb, dt('dataGrid.accent.color') 22%, transparent)),var(--p-data-grid-row-selected-hover-background, color-mix(in srgb, dt('dataGrid.accent.color') 22%, transparent)));
        }
    }

    :where(.p-data-grid[data-highlight-on-select] .p-data-grid-row)[data-selected]::before {
        content: "";
        position: absolute;
        inset: 0px;
        z-index: 3;
        pointer-events: none;
        box-shadow: inset 0 0 0 1px dt('dataGrid.row.selected.border.color', dt('dataGrid.focus.ring.color'));
    }

    :where(.p-data-grid[data-highlight-on-select]) .p-data-grid-cell[aria-selected="true"] {
        background: dt('dataGrid.row.selected.background', dt('dataGrid.accent.color'));
        color: dt('dataGrid.row.selected.text.color', dt('dataGrid.text.color'));
        --_p-data-grid-shadow-selected: inset 0 0 0 1px dt('dataGrid.row.selected.border.color', dt('dataGrid.focus.ring.color'));
    }

    @supports (color: color-mix(in lab, red, red)) {
        :where(.p-data-grid[data-highlight-on-select]) .p-data-grid-cell[aria-selected="true"] {
            background: var(--p-data-grid-row-selected-background, color-mix(in srgb, dt('dataGrid.accent.color') 12%, transparent));
        }
    }

    :where(.p-data-grid[data-highlight-on-select]) .p-data-grid-row .p-data-grid-cell[aria-selected="true"][data-frozen] {
        background: inherit;
        background-image: linear-gradient(dt('dataGrid.row.selected.background', dt('dataGrid.accent.color')),dt('dataGrid.row.selected.background', dt('dataGrid.accent.color')));
    }

    @supports (color: color-mix(in lab, red, red)) {
        :where(.p-data-grid[data-highlight-on-select]) .p-data-grid-row .p-data-grid-cell[aria-selected="true"][data-frozen] {
            background-image: linear-gradient(var(--p-data-grid-row-selected-background, color-mix(in srgb, dt('dataGrid.accent.color') 12%, transparent)),var(--p-data-grid-row-selected-background, color-mix(in srgb, dt('dataGrid.accent.color') 12%, transparent)));
        }
    }

    :where(.p-data-grid[data-highlight-on-select][data-row-hover]) .p-data-grid-row[data-hover] .p-data-grid-cell[aria-selected="true"][data-frozen] {
        background-image: linear-gradient(dt('dataGrid.row.selected.hover.background', dt('dataGrid.accent.color')),dt('dataGrid.row.selected.hover.background', dt('dataGrid.accent.color')));
    }

    @supports (color: color-mix(in lab, red, red)) {
        :where(.p-data-grid[data-highlight-on-select][data-row-hover]) .p-data-grid-row[data-hover] .p-data-grid-cell[aria-selected="true"][data-frozen] {
            background-image: linear-gradient(var(--p-data-grid-row-selected-hover-background, color-mix(in srgb, dt('dataGrid.accent.color') 22%, transparent)),var(--p-data-grid-row-selected-hover-background, color-mix(in srgb, dt('dataGrid.accent.color') 22%, transparent)));
        }
    }

    :where(.p-data-grid[data-highlight-on-select]) .p-data-grid-render-zone[data-range] .p-data-grid-cell[aria-selected="true"] {
        --_p-data-grid-shadow-selected: 0 0 #0000;
    }

    .p-data-grid-table .p-data-grid-row[data-editing] {
        contain: none;
    }

    .p-data-grid-cell[data-editing] {
        overflow: visible;
    }

    .p-data-grid-table-container:focus-visible,
    .p-data-grid-thead-cell:focus-visible,
    .p-data-grid-column-group-cell:focus-visible,
    .p-data-grid-cell:focus-visible,
    .p-data-grid-sort-button:focus-visible,
    .p-data-grid-group-cell:focus-visible,
    .p-data-grid-detail-cell:focus-visible,
    .p-data-grid-export-button:focus-visible {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: dt('dataGrid.focus.ring.offset');
    }

    .p-data-grid-column-resizer:focus-visible {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: -1px;
    }

    .p-data-grid-column-resizer:focus-visible::after {
        background: dt('dataGrid.focus.ring.color');
    }

    .p-data-grid-cell-editor-input:focus-visible {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: -1px;
    }

    .p-data-grid-row-editor-button:focus-visible {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: 1px;
    }

    .p-data-grid-row-reorder:focus-visible,
    .p-data-grid-row-drag-source:focus-visible,
    .p-data-grid-column-group-toggle:focus-visible,
    .p-data-grid-row-toggle-button:focus-visible {
        outline: dt('dataGrid.focus.ring.width') solid dt('dataGrid.focus.ring.color');
        outline-offset: 0px;
    }

    .p-data-grid-cell-editor-input[aria-invalid="true"] {
        border-color: dt('dataGrid.invalid.color');
    }

    .p-data-grid-cell-editor-input[aria-invalid="true"]:focus-visible {
        outline-color: dt('dataGrid.invalid.color');
    }

    .p-data-grid-table-container[data-dragging] {
        user-select: none;
    }

    .p-data-grid-table-container[data-resizing] {
        cursor: col-resize;
    }

    .p-data-grid-table-container[data-reordering] {
        cursor: grabbing;
    }

    .p-data-grid-table-container[data-row-reordering] {
        cursor: grabbing;
        user-select: none;
    }

    .p-data-grid-row[data-drag-source] {
        opacity: 0.4;
    }

    .p-data-grid-row[data-drop-target] {
        box-shadow: inset 0 0 0 2px dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
    }

    .p-data-grid-row-reorder[data-disabled] {
        cursor: not-allowed;
        opacity: 0.4;
    }

    .p-data-grid-export[data-busy] .p-data-grid-export-button {
        cursor: progress;
        opacity: 0.6;
    }

    .p-data-grid-cell[data-flash]:not([data-frozen]) {
        position: relative;
    }

    .p-data-grid-cell[data-flash]::after {
        position: absolute;
        inset: 0px;
        pointer-events: none;
        content: "";
        box-sizing: border-box;
        background: dt('dataGrid.flash.color');
        opacity: 0;
        animation: p-data-grid-flash dt('dataGrid.flash.duration', '.7s') ease-out;
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-cell[data-flash]::after {
            background: color-mix(in srgb,dt('dataGrid.flash.color') 40%,transparent);
        }
    }

    .p-data-grid-cell[data-flash][data-flash-again]::after {
        animation-name: p-data-grid-flash-again;
    }

    .p-data-grid-cell[data-flash][data-flash-hold]::after {
        animation-name: p-data-grid-flash-hold;
        animation-timing-function: linear;
    }

    .p-data-grid-cell[data-flash][data-flash-hold][data-flash-again]::after {
        animation-name: p-data-grid-flash-hold-again;
    }

    .p-data-grid-cell[data-flash="up"]::after {
        background: linear-gradient(to bottom,dt('dataGrid.flash.up.color'),dt('dataGrid.flash.up.color'));
        border-block-start: dt('dataGrid.flash.edge', '0px') solid dt('dataGrid.flash.up.color');
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-cell[data-flash="up"]::after {
            background: linear-gradient(to bottom,color-mix(in srgb,dt('dataGrid.flash.up.color') 55%,transparent),color-mix(in srgb,dt('dataGrid.flash.up.color') 15%,transparent));
        }
    }

    .p-data-grid-cell[data-flash="down"]::after {
        background: linear-gradient(to top,dt('dataGrid.flash.down.color'),dt('dataGrid.flash.down.color'));
        border-block-end: dt('dataGrid.flash.edge', '0px') solid dt('dataGrid.flash.down.color');
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-cell[data-flash="down"]::after {
            background: linear-gradient(to top,color-mix(in srgb,dt('dataGrid.flash.down.color') 55%,transparent),color-mix(in srgb,dt('dataGrid.flash.down.color') 15%,transparent));
        }
    }

    .p-data-grid-cell[data-modified]:not([data-frozen]) {
        position: relative;
    }

    .p-data-grid-cell[data-modified]::before {
        position: absolute;
        inset-block-start: 0px;
        inset-inline-end: 0px;
        width: dt('dataGrid.modified.size');
        height: dt('dataGrid.modified.size');
        pointer-events: none;
        content: "";
        background: dt('dataGrid.modified.color');
        clip-path: polygon(0px 0px, 100% 0px, 100% 100%);
    }

    .p-data-grid-cell[data-modified]:dir(rtl)::before {
        clip-path: polygon(0px 0px, 100% 0px, 0px 100%);
    }

    .p-data-grid-cell[data-invalid] {
        --_p-data-grid-shadow-invalid: inset 0 0 0 1px dt('dataGrid.invalid.color');
    }

    .p-data-grid-overflow-reveal {
        padding: var(--_p-data-grid-cell-inline, var(--_p-data-grid-cell-padding, dt('dataGrid.cell.padding', '0 .75rem')));
        padding-block: dt('dataGrid.cell.padding.block', '0');
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        box-shadow: var(--p-data-grid-reveal-shadow, 0 2px 8px rgb(0 0 0 / .12));
    }

    .p-data-grid-tooltip {
        padding: 0.375rem 0.625rem;
        color: dt('dataGrid.text.color');
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        box-shadow: var(--p-data-grid-reveal-shadow, 0 2px 8px rgb(0 0 0 / .12));
    }

    .p-data-grid-row[data-drop-position]::after {
        position: absolute;
        inset-inline: 0px;
        z-index: 3;
        height: 2px;
        content: "";
        background: dt('dataGrid.range.border.color', dt('dataGrid.accent.color'));
        pointer-events: none;
    }

    .p-data-grid-row[data-drop-position="before"]::after {
        top: 0px;
    }

    .p-data-grid-row[data-drop-position="after"]::after {
        bottom: 0px;
    }

    ::highlight(p-data-grid-search) {
        background-color: dt('dataGrid.search.background', '#fde68a');
        color: inherit;
    }

    ::highlight(p-data-grid-search-current) {
        background-color: dt('dataGrid.search.current.background', '#fb923c');
        color: inherit;
    }

    .p-data-grid-cell[data-search-match] {
        --_p-data-grid-shadow-match: inset 0 -2px 0 dt('dataGrid.search.background', '#fde68a');
    }

    .p-data-grid-cell[data-search-current] {
        --_p-data-grid-shadow-current: inset 0 0 0 2px dt('dataGrid.search.current.background', '#fb923c');
    }

    .p-data-grid-cell[data-invalid],
    .p-data-grid-cell[data-search-match],
    .p-data-grid-cell[data-search-current],
    :where(.p-data-grid[data-highlight-on-select]) .p-data-grid-cell[aria-selected="true"] {
        box-shadow: var(--_p-data-grid-shadow-invalid, 0 0 #0000),var(--_p-data-grid-shadow-current, 0 0 #0000),var(--_p-data-grid-shadow-selected, 0 0 #0000),var(--_p-data-grid-shadow-match, 0 0 #0000);
    }

    .p-data-grid-tool-panel-more:empty,
    .p-data-grid-column-chooser-more:empty {
        position: absolute;
        padding: 0px;
    }

    .p-data-grid-column-group-cell:where(:nth-last-child(1 of [data-placed])) {
        border-inline-end-width: 0px;
    }

    .p-data-grid[data-show-gridlines] .p-data-grid-thead-cell:where(:nth-last-child(1 of [data-placed]:not([data-hidden]))),
    .p-data-grid[data-show-gridlines] .p-data-grid-cell:where(:nth-last-child(1 of :not([data-hidden], [data-skip]))),
    .p-data-grid[data-show-gridlines] .p-data-grid-tfoot-cell:where(:nth-last-child(1 of [data-placed])) {
        border-inline-end-width: 0px;
    }

    :where(.p-data-grid-render-zone, .p-data-grid-frozen-tbody, .p-data-grid-frozen-bottom-tbody) > :where(:last-child) > :is(.p-data-grid-cell, .p-data-grid-group-cell),
    :where(.p-data-grid-render-zone, .p-data-grid-frozen-tbody, .p-data-grid-frozen-bottom-tbody) > .p-data-grid-detail-row:where(:last-child) {
        border-bottom-color: transparent;
    }

    @media (prefers-contrast: more) {
        .p-data-grid {
            --p-data-grid-border-color: currentColor;
        }

        @supports (color: color-mix(in lab, red, red)) {
            .p-data-grid {
                --p-data-grid-border-color: color-mix(in srgb, currentColor 55%, transparent);
            }
        }

        .p-data-grid-table-container:focus-visible,
        .p-data-grid-thead-cell:focus-visible,
        .p-data-grid-column-group-cell:focus-visible,
        .p-data-grid-cell:focus-visible {
            outline-width: 3px;
        }
    }

    @media (forced-colors: active) {
        .p-data-grid-table-container {
            border-block-end-color: canvas;
        }

        .p-data-grid-row[data-selected],
        .p-data-grid-cell[aria-selected="true"] {
            outline: highlight solid 2px;
            outline-offset: -2px;
        }

        .p-data-grid-render-zone[data-range] .p-data-grid-cell[aria-selected="true"]:not(:focus-visible) {
            outline: none;
        }

        .p-data-grid-table-container:focus-visible,
        .p-data-grid-thead-cell:focus-visible,
        .p-data-grid-column-group-cell:focus-visible,
        .p-data-grid-cell:focus-visible,
        .p-data-grid-cell[aria-selected="true"]:focus-visible {
            outline: canvastext solid 3px;
            outline-offset: -4px;
        }

        .p-data-grid-range,
        .p-data-grid-fill-preview {
            border-color: highlight;
        }

        .p-data-grid-fill-handle {
            background: highlight;
            border-color: canvas;
        }

        .p-data-grid-column-drop-indicator,
        .p-data-grid-row-reorder-indicator {
            background: highlight;
        }

        .p-data-grid-column-resizer[data-active]::after {
            background: highlight;
        }

        .p-data-grid-column-resizer[data-active]::before {
            forced-color-adjust: none;
            color: highlighttext;
            background: highlight;
        }

        .p-data-grid-column-drag-ghost {
            border-color: highlight;
        }

        .p-data-grid-row[data-drop-target] {
            outline: highlight solid 2px;
            outline-offset: -2px;
        }

        .p-data-grid-row[data-drop-position]::after {
            background: highlight;
        }

        .p-data-grid-cell-editor-input[aria-invalid="true"] {
            outline: highlight solid 2px;
        }

        .p-data-grid-cell[data-invalid] {
            outline: mark dashed 2px;
            outline-offset: -2px;
        }

        .p-data-grid-cell[data-modified]::before {
            forced-color-adjust: none;
            background: highlight;
        }

        .p-data-grid-column-resizer::after,
        .p-data-grid-column-menu-separator {
            background: buttonborder;
        }

        .p-data-grid-tool-panel-button[aria-expanded="true"]::before {
            background: highlight;
        }

        .p-data-grid-row[data-loading] .p-data-grid-cell::before,
        .p-data-grid-group-row[data-loading] .p-data-grid-group-label::before {
            background: graytext;
        }

        .p-data-grid-column-resize-indicator {
            background: highlight;
        }

        .p-data-grid-column-reorder-indicator-up,
        .p-data-grid-column-reorder-indicator-down {
            color: highlight;
        }
    }

    .p-data-grid-selection {
        --p-checkbox-border-color: dt('dataGrid.selection.border.color', dt('dataGrid.input.border.color'));
        --p-checkbox-hover-border-color: dt('dataGrid.selection.hover.border.color');
        --p-checkbox-focus-border-color: dt('dataGrid.selection.border.color', dt('dataGrid.input.border.color'));
        --p-radiobutton-border-color: dt('dataGrid.selection.border.color', dt('dataGrid.input.border.color'));
        --p-radiobutton-hover-border-color: dt('dataGrid.selection.hover.border.color');
        --p-radiobutton-focus-border-color: dt('dataGrid.selection.border.color', dt('dataGrid.input.border.color'));
    }

    .p-data-grid-density-ui {
        --p-data-grid-density-rest-color: dt('togglebutton.color');
    }

    .p-data-grid-density-ui .p-data-grid-density {
        --p-togglebutton-color: dt('dataGrid.density.rest.color');
        flex-wrap: wrap;
        max-width: 100%;
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-density-ui .p-data-grid-density {
            --p-togglebutton-color: color-mix(in srgb, dt('dataGrid.density.rest.color') 50%, dt('togglebutton.hover.color'));
        }
    }

    .p-data-grid-density-ui .p-hidden-accessible {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0px;
        overflow: hidden;
        clip: rect(0px, 0px, 0px, 0px);
        border: 0px;
    }

    @media (pointer: coarse) {
        .p-data-grid {
            --p-checkbox-width: 1.5rem;
            --p-checkbox-height: 1.5rem;
            --p-checkbox-sm-width: 1.5rem;
            --p-checkbox-sm-height: 1.5rem;
            --p-radiobutton-width: 1.5rem;
            --p-radiobutton-height: 1.5rem;
            --p-radiobutton-sm-width: 1.5rem;
            --p-radiobutton-sm-height: 1.5rem;
            --p-toggleswitch-height: 1.5rem;
        }
    }

    .p-data-grid-row-move-ui [aria-disabled="true"] {
        opacity: 0.5;
        cursor: default;
    }

    .p-data-grid-set-filter-ui[data-preset="primeone"] .p-data-grid-set-filter-check {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: dt('checkbox.sm.width', '1rem');
        height: dt('checkbox.sm.height', '1rem');
        border: 1px solid dt('checkbox.border.color');
        border-radius: dt('checkbox.border.radius', '4px');
        background: dt('checkbox.background');
        color: dt('checkbox.icon.checked.color');
    }

    .p-data-grid-set-filter-ui[data-preset="primeone"] .p-data-grid-set-filter-check[data-checked] {
        border-color: dt('checkbox.checked.border.color');
        background: dt('checkbox.checked.background');
    }

    .p-data-grid-set-filter-ui[data-preset="primeone"] .p-data-grid-set-filter-check svg {
        width: dt('checkbox.icon.sm.size', '.75rem');
        height: dt('checkbox.icon.sm.size', '.75rem');
    }

    .p-data-grid-sort-icons-ui svg {
        flex: 0 0 auto;
        width: 0.875rem;
        height: 0.875rem;
    }

    .p-data-grid-filter-builder-ui {
        --_filter-builder-rest-color: dt('togglebutton.color');
        display: block;
        container-type: inline-size;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-group-header .p-selectbutton {
        --p-togglebutton-color: var(--_filter-builder-rest-color);
    }

    @supports (color: color-mix(in lab, red, red)) {
        .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-group-header .p-selectbutton {
            --p-togglebutton-color: color-mix(in srgb, var(--_filter-builder-rest-color) 50%, dt('togglebutton.hover.color'));
        }
    }

    .p-data-grid-cell-editor {
        --p-inputtext-sm-font-size: 1em;
        --p-inputtext-lg-font-size: 1em;
        --p-select-sm-font-size: 1em;
        --p-select-lg-font-size: 1em;
        --p-multiselect-sm-font-size: 1em;
        --p-multiselect-lg-font-size: 1em;
    }

    .p-data-grid-cell-editor :is(.p-inputtext, p-select, p-multiselect, .p-select, .p-multiselect) {
        box-sizing: border-box;
        height: calc(var(--px-data-grid-row-height) - 8px);
        font-size: inherit;
    }

    .p-data-grid-cell-editor .p-inputtext {
        padding-block: 0px;
        line-height: normal;
    }

    .p-data-grid-cell-editor :is(p-select, p-multiselect, .p-select, .p-multiselect) {
        align-items: center;
    }

    .p-data-grid-cell-editor-content > :is(p-select, p-multiselect, p-inputnumber, p-datepicker, p-autocomplete, p-cascadeselect, p-treeselect, p-inputmask, p-password, .p-select, .p-multiselect, .p-inputnumber, .p-datepicker, .p-autocomplete, .p-cascadeselect, .p-treeselect, .p-inputmask, .p-password) {
        flex: 1 1 auto;
        min-width: 0px;
    }

    .p-data-grid-cell[data-align="end"] .p-data-grid-cell-editor .p-inputtext {
        text-align: end;
    }

    .p-data-grid-cell-editor :is(.p-select-label, .p-multiselect-label) {
        padding-block: 0px;
        font-size: inherit;
    }

    @media (forced-colors: active) {
        .p-data-grid-set-filter-ui .p-data-grid-set-filter-list:focus-visible .p-data-grid-set-filter-option[data-active] {
            outline: highlight solid 2px;
            outline-offset: -2px;
        }
    }

    .p-data-grid-cell[data-selection-cell],
    .p-data-grid-thead-cell[data-selection-cell] {
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .p-data-grid[data-header-height="auto"] .p-data-grid-thead-cell[data-selection-cell] {
        align-items: flex-start;
    }

    .p-data-grid[data-tool-panel] {
        flex-flow: wrap;
        align-content: flex-start;
    }

    .p-data-grid[data-tool-panel] > * {
        flex: 0 0 100%;
    }

    .p-data-grid[data-tool-panel] > .p-data-grid-table-container {
        flex: 1 1 0px;
        min-width: 0px;
    }

    .p-data-grid[data-tool-panel] > .p-data-grid-tool-panel,
    .p-data-grid-tool-panel-ui > .p-data-grid-tool-panel {
        flex: 0 0 auto;
    }

    .p-data-grid-tool-panel-body > .p-data-grid-part-ui > .p-data-grid-group-panel,
    .p-data-grid-tool-panel-body > .p-data-grid-part-ui > .p-data-grid-pivot-panel {
        flex: 1 1 0px;
        align-content: flex-start;
        min-height: 0px;
        padding: 0px;
        overflow-y: auto;
        overscroll-behavior: contain;
        background: transparent;
        border: 0px;
    }

    :where(.p-data-grid-part-ui) {
        display: contents;
    }

    .p-data-grid-export-ui {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
    }

    .p-data-grid-set-filter-ui > .p-data-grid-set-filter {
        font-size: 0.875rem;
        font-weight: 400;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-search {
        display: flex;
        width: 100%;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-search input {
        box-sizing: border-box;
        flex: 1 1 auto;
        width: 100%;
        min-width: 0px;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-search input::placeholder {
        color: dt('dataGrid.muted.text.color');
        opacity: 1;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-select-all,
    .p-data-grid-set-filter-ui .p-data-grid-set-filter-option {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        box-sizing: border-box;
        min-height: 24px;
        padding-inline: 0.5rem;
        cursor: pointer;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-select-all > label {
        cursor: pointer;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-list {
        position: relative;
        min-height: calc(var(--px-data-grid-set-filter-list-height, 0px) + 2px);
        overflow: auto;
        overscroll-behavior: contain;
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 6px;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-list:focus-visible {
        outline: 2px solid dt('dataGrid.focus.ring.color');
        outline-offset: -2px;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter[data-loading] .p-data-grid-set-filter-list {
        --_bar: .75rem;
        --_gap: calc((var(--px-data-grid-set-filter-item-height, 32px) - var(--_bar)) / 2);
        min-height: min(var(--px-data-grid-set-filter-scroll-height, 240px),calc(var(--px-data-grid-set-filter-item-height, 32px) * 5));
        background-image: linear-gradient(to bottom,transparent var(--_gap),dt('dataGrid.skeleton.background') var(--_gap),dt('dataGrid.skeleton.background') calc(var(--_gap) + var(--_bar)),transparent calc(var(--_gap) + var(--_bar)));
        background-size: 60% var(--px-data-grid-set-filter-item-height, 32px);
        background-position: 0.75rem 0px;
        background-repeat: repeat-y;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-option {
        white-space: nowrap;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-list:focus-visible .p-data-grid-set-filter-option[data-active],
    .p-data-grid-set-filter-ui .p-data-grid-set-filter-option:hover {
        background: dt('dataGrid.row.hover.background');
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-option > [data-part="set-filter-option-text"] {
        flex: 1 1 auto;
        overflow: hidden;
        text-overflow: ellipsis;
        unicode-bidi: isolate;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-option > [data-part="set-filter-option-count"] {
        color: dt('dataGrid.muted.text.color');
        font-variant-numeric: tabular-nums;
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-check {
        flex: 0 0 auto;
        pointer-events: none;
    }

    .p-data-grid-set-filter-ui[data-preset="tailwind"] .p-data-grid-set-filter-check {
        box-sizing: border-box;
        width: 1rem;
        height: 1rem;
        border: 1px solid;
        border-radius: 3px;
    }

    .p-data-grid-set-filter-ui[data-preset="tailwind"] .p-data-grid-set-filter-option[aria-selected="true"] > .p-data-grid-set-filter-check {
        background: dt('dataGrid.focus.ring.color');
        box-shadow: inset 0 0 0 2px dt('dataGrid.surface');
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-status {
        font-size: 0.8125rem;
        color: dt('dataGrid.muted.text.color');
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-select-all {
        padding-block-end: 0.5rem;
        border-block-end: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5rem;
        padding-block-start: 0.75rem;
        border-block-start: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-set-filter-ui .p-data-grid-set-filter-search > svg,
    .p-data-grid-set-filter-ui .p-data-grid-set-filter-actions svg {
        flex: 0 0 auto;
        width: 0.875rem;
        height: 0.875rem;
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-empty {
        color: dt('dataGrid.muted.text.color');
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-list {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.375rem;
        margin: 0px;
        padding: 0px;
        list-style: none;
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-item {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        cursor: grab;
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-item[data-dragging] {
        opacity: 0.5;
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-separator {
        flex: 0 0 auto;
        width: 0.75rem;
        height: 0.75rem;
        color: dt('dataGrid.muted.text.color');
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-chip {
        display: inline-flex;
        align-items: center;
        gap: 0.125rem;
        box-sizing: border-box;
        min-height: 2rem;
        padding-inline: 0.75rem 0.25rem;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 999px;
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-item-title {
        max-width: 12rem;
        margin-inline-end: 0.25rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        unicode-bidi: isolate;
    }

    .p-data-grid-group-panel-ui .p-data-grid-group-panel-add {
        flex: 0 0 auto;
        max-width: 14rem;
        margin-inline-start: auto;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-group {
        display: grid;
        gap: 0.75rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-group[data-depth]:not([data-depth="0"]) {
        padding: 0.75rem;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 0.375rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-group-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-remove-group {
        margin-inline-start: auto;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-list {
        display: grid;
        gap: 0.5rem;
        margin: 0px;
        margin-inline-start: 1rem;
        padding: 0px;
        padding-inline-start: 1rem;
        list-style: none;
        border-inline-start: 1px dashed dt('dataGrid.border.color');
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item {
        container-type: inline-size;
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 0.25rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item > :is(.p-data-grid-filter-builder-condition, .p-data-grid-filter-builder-group) {
        flex: 1 1 auto;
        min-width: 0px;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-handle {
        flex: 0 0 auto;
        margin-block-start: 0.375rem;
        cursor: grab;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item[data-dragging] {
        opacity: 0.5;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item[data-drop]::after {
        position: absolute;
        inset-inline: 0px;
        height: 2px;
        content: "";
        background: dt('dataGrid.focus.ring.color');
        border-radius: 1px;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item[data-drop="before"]::after {
        top: -0.3125rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item[data-drop="after"]::after {
        bottom: -0.3125rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-empty[data-drop] {
        outline: 2px dashed dt('dataGrid.focus.ring.color');
        outline-offset: 0.25rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-group-footer {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem;
        margin-inline-start: 1rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-item::before {
        position: absolute;
        inset-inline-start: -1rem;
        top: 1.25rem;
        width: 0.75rem;
        content: "";
        border-top: 1px dashed dt('dataGrid.border.color');
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-condition {
        display: grid;
        grid-template-columns: minmax(8rem, 1fr) minmax(8rem, 1fr) minmax(8rem, 1.25fr) auto;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 0.375rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-condition > :not(.p-data-grid-filter-builder-remove) {
        width: 100%;
        min-width: 0px;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-value {
        display: flex;
        gap: 0.5rem;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-value > * {
        flex: 1 1 0px;
        min-width: 0px;
    }

    .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-empty {
        margin: 0px;
        color: dt('dataGrid.muted.text.color');
    }

    @container (max-width: 34rem) {
        .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-condition {
            grid-template-columns: minmax(0px, 1fr) auto;
        }

        .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-condition > :not(.p-data-grid-filter-builder-remove) {
            grid-column: 1;
        }

        .p-data-grid-filter-builder-ui .p-data-grid-filter-builder-remove {
            grid-area: 1 / 2;
        }
    }

    .p-data-grid-pivot-panel-ui > .p-data-grid-pivot-panel {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
        align-items: start;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-mode {
        display: inline-flex;
        grid-column: 1 / -1;
        align-items: center;
        gap: 0.5rem;
        min-height: 2rem;
        font-weight: 600;
        cursor: pointer;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-mode > label {
        cursor: pointer;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0px;
        box-sizing: border-box;
        padding: 0.625rem;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 8px;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone[data-zone="fields"] {
        grid-row: span 3;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone[data-drop-target] {
        background: dt('dataGrid.row.hover.background');
        border-color: dt('dataGrid.focus.ring.color');
        box-shadow: 0 0 0 1px dt('dataGrid.focus.ring.color');
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        padding-block-end: 0.375rem;
        border-block-end: 1px solid dt('dataGrid.border.color');
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone-title {
        font-weight: 600;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone-count {
        min-width: 1.25rem;
        padding-inline: 0.375rem;
        font-size: 0.75rem;
        line-height: 1.25rem;
        color: dt('dataGrid.muted.text.color');
        font-variant-numeric: tabular-nums;
        text-align: center;
        background: dt('dataGrid.header.background');
        border-radius: 999px;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-empty {
        padding: 0.5rem;
        color: dt('dataGrid.muted.text.color');
        text-align: center;
        border: 1px dashed dt('dataGrid.border.color');
        border-radius: 6px;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-list {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        margin: 0px;
        padding: 0px;
        list-style: none;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone[data-zone="fields"] .p-data-grid-pivot-list {
        max-height: 18rem;
        overflow: auto;
        overscroll-behavior: contain;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-field {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 0.5rem;
        box-sizing: border-box;
        min-height: 2.25rem;
        padding-block: 0.125rem;
        padding-inline: 0.625rem 0.25rem;
        cursor: grab;
        background: dt('dataGrid.surface');
        border: 1px solid dt('dataGrid.border.color');
        border-radius: 6px;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-field[data-dragging] {
        opacity: 0.5;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-zone[data-zone="fields"] .p-data-grid-pivot-field[data-placed] {
        background: dt('dataGrid.header.background');
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-field-title {
        flex: 1 1 4rem;
        min-width: min(4rem, 100%);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        unicode-bidi: isolate;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-placement,
    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-aggregation {
        flex: 0 0 7rem;
        width: 7rem;
        min-width: 0px;
    }

    .p-data-grid-pivot-panel-ui .p-data-grid-pivot-field-actions {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 0.125rem;
        margin-inline-start: auto;
    }

    .p-data-grid-pivot-panel-ui [data-action],
    .p-data-grid-group-panel-ui [data-action] {
        flex: 0 0 auto;
        justify-content: center;
        box-sizing: border-box;
        width: 1.75rem;
        height: 1.75rem;
        min-height: 0px;
        padding: 0px;
    }

    .p-data-grid-pivot-panel-ui [data-action] > svg,
    .p-data-grid-group-panel-ui [data-action] > svg,
    .p-data-grid-group-panel-ui .p-data-grid-group-panel-add > svg {
        flex: 0 0 auto;
        width: 0.875rem;
        height: 0.875rem;
    }

    .p-data-grid-popover-ui > [popover] {
        font-weight: 400;
        line-height: 1.5;
        text-align: start;
        white-space: normal;
        cursor: auto;
        user-select: text;
    }

    @media (forced-colors: active) {
        .p-data-grid-set-filter-ui[data-preset="tailwind"] .p-data-grid-set-filter-option[aria-selected="true"] > .p-data-grid-set-filter-check {
            background: highlight;
            box-shadow: canvas 0px 0px 0px 2px inset;
        }
    }

    .p-data-grid-column-menu-items > .p-button {
        justify-content: flex-start;
    }

    .p-data-grid-density {
        --p-togglebutton-color: color-mix(in srgb, dt('dataGrid.density.rest.color') 50%, dt('togglebutton.hover.color'));
        flex-wrap: wrap;
        max-width: 100%;
    }

    @keyframes p-data-grid-computing {
        0% {
            transform: translate(0px);
        }
        100% {
            transform: translate(300%);
        }
    }

    @keyframes p-data-grid-computing-rtl {
        0% {
            transform: translate(0px);
        }
        100% {
            transform: translate(-300%);
        }
    }

    @keyframes p-data-grid-flash {
        0% {
            opacity: 1;
        }
        100% {
            opacity: 0;
        }
    }

    @keyframes p-data-grid-flash-again {
        0% {
            opacity: 1;
        }
        100% {
            opacity: 0;
        }
    }

    @keyframes p-data-grid-flash-hold {
        0%, 100% {
            opacity: 1;
        }
    }

    @keyframes p-data-grid-flash-hold-again {
        0%, 100% {
            opacity: 1;
        }
    }

    @keyframes p-data-grid-new-rows-in {
        0% {
            opacity: 0;
            transform: translateY(-0.375rem) scale(0.96);
        }
    }
`;
