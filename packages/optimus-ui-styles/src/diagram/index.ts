export const style = /*css*/ `
    .p-diagram {
        display: block;
        position: relative;
        min-width: 0;
        color: dt('diagram.color');
        font-family: dt('diagram.font.family');
    }

    .p-diagram-diagnostics {
        display: grid;
        gap: 0.25rem;
        margin: 0 0 0.5rem;
        padding: dt('diagram.overlay.padding');
        color: dt('diagram.error.color');
        background: dt('diagram.overlay.background');
        border: 1px solid dt('diagram.error.color');
        border-radius: dt('diagram.overlay.border.radius');
    }

    .p-diagram-diagnostics ul {
        margin: 0;
        padding-inline-start: 1.25rem;
    }

    .p-diagram-viewport {
        position: relative;
        display: block;
        box-sizing: border-box;
        height: dt('diagram.height');
        min-height: 8rem;
        overflow: hidden;
        color: dt('diagram.color');
        background: dt('diagram.canvas.background');
        border: 1px solid dt('diagram.border.color');
        border-radius: dt('diagram.border.radius');
        font-family: dt('diagram.font.family');
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        outline: none;
        cursor: default;
    }

    .p-diagram-viewport:focus-visible {
        outline: 2px solid dt('diagram.selection.focus.color');
        outline-offset: -2px;
    }

    .p-diagram-viewport-pan {
        cursor: grab;
    }

    .p-diagram-viewport-pan.p-diagram-viewport-interacting {
        cursor: grabbing;
    }

    .p-diagram-viewport-connect,
    .p-diagram-viewport-draw {
        cursor: crosshair;
    }

    .p-diagram-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
        border: 0;
    }

    .p-diagram-aids {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
    }

    .p-diagram-aids-grid {
        stroke: dt('diagram.canvas.grid.color');
        fill: none;
        opacity: dt('diagram.canvas.grid.opacity');
    }

    .p-diagram-aids-ruler {
        fill: dt('diagram.overlay.background');
        opacity: 0.85;
    }

    .p-diagram-aids-tick {
        stroke: dt('diagram.canvas.grid.color');
        stroke-width: 1px;
    }

    .p-diagram-aids-text {
        fill: dt('diagram.color');
        font-size: 10px;
    }

    .p-diagram-world {
        position: absolute;
        left: 0;
        top: 0;
        width: 1px;
        height: 1px;
        transform-origin: 0 0;
    }

    .p-diagram-aggregate {
        position: absolute;
        left: 0;
        top: 0;
        overflow: visible;
        pointer-events: none;
    }

    .p-diagram-aggregate-node {
        fill: dt('diagram.node.background');
        stroke: dt('diagram.node.border.color');
        stroke-width: dt('diagram.node.border.width');
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-aggregate-node[data-selected='true'] {
        stroke: dt('diagram.selection.color');
        stroke-width: 2px;
    }

    .p-diagram-aggregate-connector {
        fill: none;
        stroke: dt('diagram.connector.color');
        stroke-width: dt('diagram.connector.width');
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-aggregate-connector[data-selected='true'] {
        stroke: dt('diagram.selection.color');
    }

    .p-diagram-node {
        position: absolute;
        left: 0;
        top: 0;
        box-sizing: border-box;
        transform-origin: 0 0;
        color: dt('diagram.node.color');
        pointer-events: none;
    }

    .p-diagram-node-shape {
        position: absolute;
        left: 0;
        top: 0;
        overflow: visible;
        pointer-events: none;
    }

    .p-diagram-node-shape-path {
        fill: dt('diagram.node.background');
        stroke: dt('diagram.node.border.color');
        stroke-width: dt('diagram.node.border.width');
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-node-card {
        rx: dt('diagram.node.border.radius');
        ry: dt('diagram.node.border.radius');
    }

    .p-diagram-node-compartment-row {
        fill: dt('diagram.node.color');
        font-family: inherit;
        user-select: none;
        pointer-events: none;
    }

    .p-diagram-node-compartment-separator {
        stroke: dt('diagram.node.border.color');
        stroke-width: dt('diagram.node.border.width');
        vector-effect: non-scaling-stroke;
    }

    /* Pools draw their lanes and headers themselves; the lane records only own geometry and clip content. */
    .p-diagram-node[data-lane] .p-diagram-node-shape-path {
        fill: none;
        stroke: none;
    }

    .p-diagram-pool-header,
    .p-diagram-pool-lane-header,
    .p-diagram-pool-phase-header {
        fill: color-mix(in srgb, dt('diagram.node.border.color') 14%, dt('diagram.node.background'));
        stroke: dt('diagram.node.border.color');
        stroke-width: dt('diagram.node.border.width');
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-pool-divider {
        stroke: dt('diagram.node.border.color');
        stroke-width: dt('diagram.node.border.width');
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-pool-title,
    .p-diagram-pool-name {
        fill: dt('diagram.node.color');
        font-family: inherit;
        font-size: 0.8125rem;
        font-weight: 600;
        user-select: none;
        pointer-events: none;
    }

    .p-diagram-node-frame .p-diagram-node-shape-path {
        fill: none;
        stroke-dasharray: 6 4;
    }

    .p-diagram-node[data-selected='true'] .p-diagram-node-shape-path {
        fill: dt('diagram.node.background');
        stroke: dt('diagram.selection.color');
        stroke-width: 2px;
    }

    .p-diagram-node-focused .p-diagram-node-shape-path {
        stroke: dt('diagram.selection.focus.color');
        stroke-width: 2px;
        stroke-dasharray: 4 3;
    }

    /* Notation artwork that is stretched with its node keeps its strokes at one width */
    .p-diagram-node-symbol[data-symbol^='sequence.'] * {
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-node-symbol {
        fill: none;
        stroke: none;
        pointer-events: none;
    }

    /* The outline of a symbol node is only a hit area and a selection mark: the artwork is the visible shape */
    .p-diagram-node-shape-path.p-diagram-node-hit {
        fill: none;
        stroke: none;
    }

    .p-diagram-node[data-selected='true'] .p-diagram-node-shape-path.p-diagram-node-hit {
        fill: none;
        stroke: dt('diagram.selection.color');
        stroke-width: 2px;
    }

    .p-diagram-node-focused .p-diagram-node-shape-path.p-diagram-node-hit {
        fill: none;
        stroke: dt('diagram.selection.focus.color');
        stroke-width: 2px;
        stroke-dasharray: 4 3;
    }

    .p-diagram-viewport input,
    .p-diagram-viewport textarea {
        user-select: text;
        -webkit-user-select: text;
    }

    .p-diagram-node-content {
        position: absolute;
        left: 0;
        top: 0;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        overflow: hidden;
        pointer-events: auto;
        font-size: 0.875rem;
        line-height: 1.4;
    }

    .p-diagram-node-content-measured {
        width: max-content;
        height: max-content;
        overflow: visible;
    }

    .p-diagram-node-content-card {
        border-radius: dt('diagram.node.border.radius');
    }

    .p-diagram-node-default-content {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        padding: dt('diagram.node.content.padding');
        text-align: center;
        font-weight: 600;
        overflow-wrap: anywhere;
    }

    .p-diagram-node-unavailable {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        padding: 0.5rem;
        color: dt('diagram.error.color');
        border: 1px dashed dt('diagram.error.color');
        text-align: center;
        font-size: 0.75rem;
    }

    .p-diagram-node-link {
        position: absolute;
        top: 4px;
        right: 4px;
        font-size: 0.75rem;
        line-height: 1;
        color: dt('diagram.selection.color');
        pointer-events: none;
    }

    .p-diagram-node-ports {
        position: absolute;
        left: 0;
        top: 0;
        width: 0;
        height: 0;
        overflow: visible;
        pointer-events: none;
    }

    .p-diagram-port {
        position: absolute;
        box-sizing: border-box;
        width: 10px;
        height: 10px;
        margin: 0;
        padding: 0;
        transform: translate(-50%, -50%);
        border: 1px solid dt('diagram.handle.border.color');
        border-radius: 50%;
        background: dt('diagram.handle.background');
        opacity: 0.55;
        pointer-events: auto;
        cursor: crosshair;
    }

    .p-diagram-node[data-selected='true'] .p-diagram-port,
    .p-diagram-node-exposed .p-diagram-port,
    .p-diagram-viewport-connect .p-diagram-port,
    .p-diagram-port:focus-visible {
        opacity: 1;
    }

    .p-diagram-port:focus-visible {
        outline: 2px solid dt('diagram.selection.focus.color');
        outline-offset: 2px;
    }

    .p-diagram-port[disabled] {
        cursor: not-allowed;
        opacity: 0.3;
    }

    .p-diagram-connector {
        position: absolute;
        left: 0;
        top: 0;
        width: 1px;
        height: 1px;
        overflow: visible;
        pointer-events: none;
    }

    .p-diagram-connector-path {
        fill: none;
        stroke: dt('diagram.connector.color');
        stroke-width: dt('diagram.connector.width');
        stroke-linejoin: round;
        stroke-linecap: butt;
    }

    .p-diagram-connector-scaling-viewport .p-diagram-connector-path,
    .p-diagram-connector-scaling-viewport .p-diagram-connector-decoration,
    .p-diagram-connector-scaling-viewport .p-diagram-connector-adornment {
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-connector-decoration {
        fill: dt('diagram.connector.color');
        stroke: dt('diagram.connector.color');
        stroke-width: dt('diagram.connector.width');
        stroke-linejoin: round;
    }

    .p-diagram-connector-decoration[data-fill='none'] {
        fill: none;
    }

    .p-diagram-connector-decoration[data-fill='surface'] {
        fill: dt('diagram.connector.adornment.background');
    }

    .p-diagram-connector-adornment {
        fill: dt('diagram.connector.adornment.background');
        stroke: dt('diagram.connector.color');
        stroke-width: dt('diagram.connector.width');
    }

    .p-diagram-connector-adornment[data-fill='muted'] {
        fill: dt('diagram.canvas.grid.color');
    }

    .p-diagram-connector-adornment-stroke {
        fill: none;
    }

    .p-diagram-connector:hover .p-diagram-connector-path {
        stroke: dt('diagram.connector.hover.color');
    }

    .p-diagram-connector-selected .p-diagram-connector-path,
    .p-diagram-connector-selected .p-diagram-connector-decoration {
        stroke: dt('diagram.selection.color');
    }

    .p-diagram-connector-selected .p-diagram-connector-decoration:not([data-fill='none']):not([data-fill='surface']) {
        fill: dt('diagram.selection.color');
    }

    .p-diagram-connector-focused .p-diagram-connector-path {
        stroke: dt('diagram.selection.focus.color');
        stroke-dasharray: 6 3;
    }

    .p-diagram-label {
        position: absolute;
        left: 0;
        top: 0;
        box-sizing: border-box;
        transform-origin: 0 0;
        color: dt('diagram.node.color');
        white-space: pre;
        line-height: 1.25;
        pointer-events: none;
    }

    .p-diagram-label-raised {
        background: transparent;
    }

    .p-diagram-label-text {
        display: inline-block;
        white-space: pre;
        pointer-events: none;
    }

    .p-diagram-label-editable {
        pointer-events: none;
    }

    .p-diagram-label-editable:focus-visible {
        outline: 2px solid dt('diagram.selection.focus.color');
        outline-offset: 2px;
    }

    .p-diagram-label-selected {
        outline: 1px dashed dt('diagram.selection.color');
        outline-offset: 2px;
    }

    .p-diagram-label-editor {
        position: absolute;
        left: 0;
        top: 0;
        box-sizing: border-box;
        min-width: 4em;
        margin: 0;
        padding: 0 0.25em;
        color: inherit;
        background: dt('diagram.overlay.background');
        border: 1px solid dt('diagram.selection.color');
        border-radius: 2px;
        font: inherit;
        line-height: inherit;
        resize: none;
        overflow: hidden;
        white-space: pre;
        pointer-events: auto;
        user-select: text;
        -webkit-user-select: text;
        z-index: 2;
    }

    .p-diagram-overlay {
        position: absolute;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
    }

    .p-diagram-overlay-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
    }

    .p-diagram-handle {
        position: absolute;
        box-sizing: border-box;
        width: dt('diagram.handle.size');
        height: dt('diagram.handle.size');
        margin: 0;
        padding: 0;
        transform: translate(-50%, -50%);
        border: 1px solid dt('diagram.handle.border.color');
        border-radius: 2px;
        background: dt('diagram.handle.background');
        pointer-events: auto;
        cursor: pointer;
    }

    .p-diagram-handle::after {
        content: '';
        position: absolute;
        inset: -6px;
    }

    .p-diagram-handle[data-transform-kind='rotate'] {
        border-radius: 50%;
        cursor: alias;
    }

    .p-diagram-handle[data-handle-id='resize-nw'],
    .p-diagram-handle[data-handle-id='resize-se'] {
        cursor: nwse-resize;
    }

    .p-diagram-handle[data-handle-id='resize-ne'],
    .p-diagram-handle[data-handle-id='resize-sw'] {
        cursor: nesw-resize;
    }

    .p-diagram-handle[data-handle-id='resize-n'],
    .p-diagram-handle[data-handle-id='resize-s'] {
        cursor: ns-resize;
    }

    .p-diagram-handle[data-handle-id='resize-e'],
    .p-diagram-handle[data-handle-id='resize-w'] {
        cursor: ew-resize;
    }

    .p-diagram-handle[data-connection-kind='insertion'] {
        opacity: 0.55;
        border-radius: 50%;
    }

    .p-diagram-handle[data-connection-kind='source'],
    .p-diagram-handle[data-connection-kind='target'] {
        border-radius: 50%;
    }

    .p-diagram-handle[data-compact='true'] {
        opacity: 0.4;
    }

    .p-diagram-handle:focus-visible {
        outline: 2px solid dt('diagram.selection.focus.color');
        outline-offset: 2px;
    }

    .p-diagram-handle[aria-disabled='true'] {
        opacity: 0.4;
        cursor: not-allowed;
    }

    .p-diagram-swimlane-divider {
        width: calc(dt('diagram.handle.size') * 2.5);
        border-radius: 3px;
    }

    .p-diagram-swimlane-divider[data-axis='y'] {
        cursor: ns-resize;
    }

    .p-diagram-swimlane-divider[data-axis='x'] {
        width: dt('diagram.handle.size');
        height: calc(dt('diagram.handle.size') * 2.5);
        cursor: ew-resize;
    }

    .p-diagram-swimlane-button {
        position: absolute;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 1.25rem;
        height: 1.25rem;
        margin: 0;
        padding: 0;
        transform: translate(-50%, -50%);
        border: 1px solid dt('diagram.handle.border.color');
        border-radius: 3px;
        background: dt('diagram.handle.background');
        color: dt('diagram.node.color');
        font-size: 0.625rem;
        pointer-events: auto;
        cursor: pointer;
    }

    .p-diagram-swimlane-button:focus-visible {
        outline: 2px solid dt('diagram.selection.focus.color');
        outline-offset: 2px;
    }

    .p-diagram-swimlane-button[aria-disabled='true'] {
        opacity: 0.4;
        cursor: not-allowed;
    }

    .p-diagram-swimlane-transfer {
        cursor: grab;
    }

    .p-diagram-swimlane-preview path {
        fill: none;
        stroke: dt('diagram.selection.color');
        stroke-width: 1.5px;
        stroke-dasharray: 5 3;
    }

    .p-diagram-marquee {
        position: absolute;
        box-sizing: border-box;
        border: 1px solid dt('diagram.selection.color');
        background: dt('diagram.selection.background');
        pointer-events: none;
    }

    .p-diagram-guides line {
        stroke: dt('diagram.guide.color');
        stroke-width: 1px;
    }

    .p-diagram-connection-preview {
        fill: none;
        stroke: dt('diagram.selection.color');
        stroke-width: dt('diagram.connector.width');
        stroke-dasharray: 6 4;
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-connection-preview[data-valid='false'] {
        stroke: dt('diagram.error.color');
    }

    .p-diagram-drawing-preview {
        fill: dt('diagram.selection.background');
        stroke: dt('diagram.selection.color');
        stroke-width: 1.5px;
        stroke-dasharray: 6 4;
        vector-effect: non-scaling-stroke;
    }

    .p-diagram-drawing-preview[data-valid='false'] {
        stroke: dt('diagram.error.color');
    }

    .p-diagram-context-menu {
        position: fixed;
        inset: auto;
        margin: 0;
        min-width: 10rem;
        padding: dt('diagram.overlay.padding');
        color: dt('diagram.color');
        background: dt('diagram.overlay.background');
        border: 1px solid dt('diagram.overlay.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        box-shadow: dt('diagram.overlay.shadow');
        font-family: dt('diagram.font.family');
    }

    .p-diagram-context-menu[data-default-presentation='false'] {
        padding: 0;
        background: transparent;
        border: 0;
        border-radius: 0;
        box-shadow: none;
    }

    .p-diagram-context-menu-item {
        display: flex;
        align-items: center;
        width: 100%;
        padding: 0.375rem 0.625rem;
        color: inherit;
        background: transparent;
        border: 0;
        border-radius: calc(dt('diagram.overlay.border.radius') / 2);
        font: inherit;
        text-align: start;
        cursor: pointer;
    }

    .p-diagram-context-menu-item:hover,
    .p-diagram-context-menu-item:focus-visible {
        background: dt('diagram.selection.background');
        outline: none;
    }

    .p-diagram-context-menu-item[aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .p-diagram-tooltip {
        position: fixed;
        inset: auto;
        margin: 0;
        max-width: 20rem;
        padding: dt('diagram.overlay.padding');
        color: dt('diagram.color');
        background: dt('diagram.overlay.background');
        border: 1px solid dt('diagram.overlay.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        box-shadow: dt('diagram.overlay.shadow');
        font-family: dt('diagram.font.family');
        font-size: 0.8125rem;
        pointer-events: none;
    }

    .p-diagram-tooltip[data-default-presentation='false'] {
        padding: 0;
        background: transparent;
        border: 0;
        border-radius: 0;
        box-shadow: none;
    }

    .p-diagram-user-handle {
        position: absolute;
        transform: translate(-50%, -100%);
        pointer-events: auto;
    }

    .p-diagram-user-handle-button {
        padding: 0.25rem 0.625rem;
        color: dt('diagram.color');
        background: dt('diagram.overlay.background');
        border: 1px solid dt('diagram.overlay.border.color');
        border-radius: dt('diagram.overlay.border.radius');
        font: inherit;
        cursor: pointer;
    }

    .p-diagram-user-handle-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .p-diagram.p-disabled {
        opacity: dt('diagram.disabled.opacity');
        pointer-events: none;
    }

    @media (prefers-reduced-motion: reduce) {
        .p-diagram-viewport * {
            transition: none !important;
            animation: none !important;
        }
    }
`;
