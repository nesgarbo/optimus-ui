// The stylesheet of the original Gantt (style.css + themes/primeone.css + the copied PrimeOne widget rules), rule for rule: the same selectors, class names, custom properties, fallbacks
// and at-rules. `.p-gantt-*` classes name a part and a state (`.p-gantt-row-selected`, `.p-gantt-label-outside`...); there are no data-scope attributes. Tokens are the original's
// `--p-gantt-*` (`dt('gantt.border.color')`); the PrimeOne mapping of the public tokens lives in the presets, so a token the theme leaves unset falls back inside the rule.
// `--_p-gantt-*` are private, `--p-gantt-grid-width|rows-height|indent` are written inline by the workspace and the grid cells.
export const style = /*css*/ `
    .p-gantt-root {
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        border: 1px solid dt('gantt.border.color', '#d1d5db');
        border-radius: dt('gantt.border.radius', '.5rem');
        background: dt('gantt.background', '#fff');
        color: dt('gantt.color', '#1f2937');
        font: inherit;
        font-size: .875rem;
        overflow: hidden;
    }

    .p-gantt-root *,
    .p-gantt-root *:before,
    .p-gantt-root *:after {
        box-sizing: border-box;
    }

    .p-gantt-grid,
    .p-gantt-timeline {
        display: grid;
        grid-template-columns: minmax(0,1fr);
        grid-template-rows: auto minmax(0,1fr) auto;
        grid-row: 1 / 4;
        flex: 1;
        min-width: 0;
        min-height: 0;
    }

    .p-gantt-timeline {
        grid-column: 3;
    }

    .p-gantt-header-scroll {
        grid-row: 1;
        overflow: hidden;
        min-width: 0;
        background: dt('gantt.header.background', '#f8fafc');
    }

    .p-gantt-grid-scroll,
    .p-gantt-timeline-scroll {
        grid-row: 2;
        overflow: hidden;
        min-width: 0;
        min-height: 0;
        overflow-anchor: none;
    }

    .p-gantt-timeline-scroll {
        container: gantt-timeline-paint / inline-size;
        overflow-y: auto;
    }

    .p-gantt-horizontal-scroll {
        grid-row: 3;
        overflow-x: auto;
        overflow-y: hidden;
        overscroll-behavior-x: contain;
        min-width: 0;
        align-self: start;
    }

    .p-gantt-horizontal-scroll>div {
        height: 1px;
    }

    .p-gantt-grid-content,
    .p-gantt-timeline-content {
        min-height: 100%;
        overflow-x: clip;
    }

    .p-gantt-grid-header,
    .p-gantt-timeline-header {
        position: relative;
        height: calc(2 * dt('gantt.header.tier.height', '32px'));
        background: dt('gantt.header.background', '#f8fafc');
        font-weight: 600;
    }

    .p-gantt-timeline-header {
        box-shadow: inset 0 -1px dt('gantt.border.color', '#d1d5db');
    }

    .p-gantt-grid-header:after,
    .p-gantt-grid-row:after,
    .p-gantt-timeline-row:after {
        content: "";
        position: absolute;
        inset: auto 0 0;
        height: min(1px,100%);
        background: dt('gantt.border.color', '#d1d5db');
        pointer-events: none;
        z-index: 2;
    }

    .p-gantt-grid-row[aria-selected=true],
    .p-gantt-grid-row.p-gantt-row-selected,
    .p-gantt-timeline-row.p-gantt-row-selected {
        background: dt('gantt.selected.background', '#eff6ff');
    }

    .p-gantt-grid-cell:not(.p-gantt-grid-last-column):after,
    .p-gantt-time-cell:after,
    .p-gantt-time-group:after {
        content: "";
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        inline-size: min(1px,100%);
        background: dt('gantt.border.color', '#d1d5db');
        pointer-events: none;
    }

    .p-gantt-timeline-row {
        position: relative;
    }

    .p-gantt-unscheduled {
        position: relative;
        display: flex;
        align-items: center;
        height: 100%;
        padding-inline: .75rem;
        color: dt('gantt.muted.color', '#64748b');
    }

    .p-gantt-workspace:focus-visible,
    .p-gantt-grid:has(>.p-gantt-treegrid:focus-visible),
    .p-gantt-grid-scroll:focus-visible,
    .p-gantt-timeline-scroll:focus-visible,
    .p-gantt-disclosure:focus-visible {
        outline: 2px solid var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        outline-offset: -2px;
    }

    .p-gantt-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .5rem;
        padding: .75rem;
        border-bottom: 1px solid dt('gantt.border.color', '#d1d5db');
    }

    .p-gantt-resize-start,
    .p-gantt-resize-finish {
        position: absolute;
        inset-block: 0;
        width: min(5px,50%);
        cursor: ew-resize;
        touch-action: pan-x pan-y;
        z-index: 2;
    }

    .p-gantt-taskbar:hover:not(.p-gantt-label-recovered:has(>.p-gantt-taskbar-content:hover))~.p-gantt-link-create,
    .p-gantt-taskbar:focus-within:not(.p-gantt-label-recovered:has(>.p-gantt-taskbar-content:hover:active))~.p-gantt-link-create,
    .p-gantt-timeline-row:has(>.p-gantt-link-create:is(:hover,:focus))>.p-gantt-link-create,
    .p-gantt-linking .p-gantt-link-create,
    .p-gantt-link-create[aria-pressed=true] {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
    }

    .p-gantt-tooltip {
        display: none;
        padding: .5rem;
        pointer-events: none;
    }

    .p-gantt-taskbar:hover+.p-gantt-tooltip,
    .p-gantt-taskbar:is(:focus-visible,:has(:focus-visible))+.p-gantt-tooltip {
        display: block;
    }

    :is(.p-gantt-taskbar.p-gantt-taskbar-source+.p-gantt-tooltip,.p-gantt-linking .p-gantt-tooltip,.p-gantt-tooltip:empty) {
        display: none;
    }

    :is(.p-gantt-tooltip,.p-gantt-gesture-handoff,.p-gantt-link-feedback) {
        position: fixed;
        inset: auto;
        z-index: 6;
        width: max-content;
        max-width: 28rem;
        border: 1px solid dt('gantt.border.color', '#d1d5db');
        border-radius: 4px;
        background: dt('gantt.background', '#fff');
        color: dt('gantt.color', '#1f2937');
        white-space: normal;
        overflow-wrap: anywhere;
        overflow: auto;
    }

    .p-gantt-license-banner {
        padding: .5rem .75rem;
        font-size: .75rem;
    }

    .p-gantt-taskbar:focus-visible,
    .p-gantt-link-create:focus-visible,
    .p-gantt-gesture-handoff button:focus-visible,
    .p-gantt-link-feedback button:focus-visible {
        outline: 2px solid var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
        .p-gantt-root * {
            scroll-behavior: auto;
        }
    }

    .p-gantt-grid-content,
    .p-gantt-timeline-content {
        position: relative;
    }

    .p-gantt-grid-row,
    .p-gantt-timeline-row {
        position: absolute;
        inset-inline: 0;
    }

    .p-gantt-grid-header,
    .p-gantt-timeline-header {
        display: block;
        z-index: 4;
    }

    .p-gantt-grid-cell,
    .p-gantt-time-cell {
        position: absolute;
        inset-block: 0;
    }

    .p-gantt-announcement {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }

    .p-gantt-workspace[hidden],
    .p-gantt-resource-panel[hidden] {
        display: none;
    }

    .p-gantt-resource-panel,
    .p-gantt-histogram {
        display: block;
        min-inline-size: 0;
        overflow: auto;
        padding: clamp(.75rem,2vw,1rem);
    }

    .p-gantt-resource-panel {
        flex: 1;
        min-height: 0;
    }

    .p-gantt-resource-panel:not([hidden])+.p-gantt-histogram {
        border-block-start: 1px solid dt('gantt.border.color', 'currentColor');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-resource-panel:not([hidden])+.p-gantt-histogram {
            border-block-start: 1px solid var(--p-gantt-border-color, color-mix(in srgb, currentColor 20%, transparent));
        }
    }

    .p-gantt-resource-title {
        margin: 0 0 .75rem;
        font-size: 1rem;
        font-weight: 600;
    }

    .p-gantt-resource-group,
    .p-gantt-histogram table {
        --_p-gantt-resource-border: dt('gantt.border.color', 'currentColor');
        border: 1px solid var(--_p-gantt-resource-border);
        border-radius: dt('gantt.border.radius', '.5rem');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-resource-group,
        .p-gantt-histogram table {
            --_p-gantt-resource-border: var(--p-gantt-border-color, color-mix(in srgb, currentColor 20%, transparent));
        }
    }

    .p-gantt-resource-heading h4,
    .p-gantt-resource-empty,
    .p-gantt-resource-tasks {
        margin: 0;
    }

    .p-gantt-resource-name,
    .p-gantt-resource-task,
    .p-gantt-load-drill {
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
        min-block-size: 2.5rem;
        text-align: start;
        overflow-wrap: anywhere;
    }

    :is(.p-gantt-resource-name,.p-gantt-resource-task,.p-gantt-load-drill):focus-visible {
        outline: 2px solid var(--p-gantt-focus-color, var(--_p-gantt-focus-color, Highlight));
        outline-offset: -2px;
    }

    .p-gantt-assignment-meta,
    .p-gantt-load-summary dt,
    .p-gantt-load-period,
    .p-gantt-load-available,
    .p-gantt-load-status,
    .p-gantt-resource-empty {
        color: dt('gantt.muted.color', 'currentColor');
        font-size: .8125rem;
    }

    .p-gantt-resource-empty {
        padding: .5rem .625rem;
    }

    .p-gantt-assignment-meta,
    .p-gantt-load-period {
        display: flex;
        flex-wrap: wrap;
        gap: .125rem .625rem;
        font-weight: 400;
    }

    .p-gantt-timeline-header {
        display: grid;
        grid-template-rows: repeat(2,minmax(0,1fr));
    }

    .p-gantt-timeline-scroll[data-task-gesture=move] {
        --_p-gantt-gesture-cursor: grabbing;
    }

    .p-gantt-timeline-scroll[data-task-gesture=resize] {
        --_p-gantt-gesture-cursor: ew-resize;
    }

    .p-gantt-timeline-scroll[data-task-gesture=invalid] {
        --_p-gantt-gesture-cursor: not-allowed;
    }

    .p-gantt-timeline-scroll[data-task-gesture],
    .p-gantt-timeline-scroll[data-task-gesture] * {
        cursor: var(--_p-gantt-gesture-cursor);
    }

    :is(.p-gantt-gesture-handoff,.p-gantt-link-feedback) {
        padding: .25rem .5rem;
        font-size: .75rem;
    }

    .p-gantt-linking .p-gantt-link-feedback {
        pointer-events: none;
    }

    :is(.p-gantt-gesture-handoff,.p-gantt-link-feedback) {
        display: flex;
        align-items: flex-start;
        gap: .5rem;
    }

    .p-gantt-gesture-handoff span,
    .p-gantt-link-feedback span {
        min-width: 0;
    }

    .p-gantt-gesture-handoff button,
    .p-gantt-link-feedback button {
        flex: none;
        padding: 0 .25rem;
        min-height: 1.25rem;
        border: 0;
        border-radius: 2px;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
    }

    @container gantt-timeline-paint (inline-size < 15rem) {
        .p-gantt-gesture-handoff {
            flex-direction: column;
            align-items: stretch;
        }

        .p-gantt-gesture-handoff button {
            align-self: flex-end;
        }
    }

    :is(.p-gantt-column-resizer,.p-gantt-splitter) {
        position: absolute;
        inset-block: 0;
        cursor: col-resize;
        -webkit-user-select: none;
        user-select: none;
    }

    .p-gantt-column-resizer {
        touch-action: none;
    }

    :is(.p-gantt-column-resizer,.p-gantt-splitter):is(:hover,.p-gantt-resizer-dragging):before {
        content: "";
        position: absolute;
        inset-block: 0;
        inset-inline-end: var(--_p-gantt-resizer-line-end);
        inline-size: 2px;
        background: var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        pointer-events: none;
    }

    :is(.p-gantt-column-resizer,.p-gantt-splitter):focus-visible {
        outline: 2px solid var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        outline-offset: var(--_p-gantt-resizer-outline-offset);
    }

    :is(.p-gantt-column-resizer,.p-gantt-splitter):is(.p-gantt-resizer-dragging,[data-p-gantt-resizer-pointer-focus]) {
        outline: none;
    }

    @media (forced-colors: active) {
        :is(.p-gantt-column-resizer,.p-gantt-splitter):is(:hover,.p-gantt-resizer-dragging):before {
            forced-color-adjust: none;
            background: Highlight;
        }
    }

    .p-gantt-workspace {
        display: grid;
        grid-template: minmax(0,1fr) / minmax(0,1fr);
        position: relative;
        flex: 1;
        min-height: 0;
        min-width: 0;
        overflow: hidden;
    }

    .p-gantt-workspace-scroll {
        display: grid;
        grid-template-columns: var(--p-gantt-grid-width, 360px) 4px minmax(0,1fr);
        grid-template-rows: max-content minmax(var(--p-gantt-rows-height, 0px),1fr) max-content;
        overflow: hidden auto;
        overflow-anchor: none;
    }

    .p-gantt-splitter-anchor {
        position: sticky;
        inset-block-start: 0;
        grid-row: 1 / -1;
        grid-column: 2;
        block-size: 0;
        inline-size: 0;
        z-index: 6;
    }

    .p-gantt-splitter {
        --_p-gantt-resizer-line-end: 1px;
        --_p-gantt-resizer-outline-offset: 2px;
        width: 4px;
        inset-inline-start: 0;
        background: dt('gantt.border.color', '#d1d5db');
        touch-action: pan-y pinch-zoom;
    }

    @media (pointer: coarse) {
        .p-gantt-splitter:after {
            content: "";
            position: absolute;
            inset-block: 0;
            inset-inline: -10px;
        }
    }

    .p-gantt-splitter-collapsed {
        --_p-gantt-resizer-outline-offset: -1px;
    }

    .p-gantt-workspace-scroll>.p-gantt-grid,
    .p-gantt-workspace-scroll>.p-gantt-timeline {
        grid-template-rows: subgrid;
    }

    .p-gantt-workspace-scroll :is(.p-gantt-grid-scroll,.p-gantt-timeline-scroll) {
        overflow-y: hidden;
        isolation: isolate;
    }

    .p-gantt-workspace-scroll .p-gantt-header-scroll {
        position: sticky;
        inset-block-start: 0;
        z-index: 5;
    }

    .p-gantt-workspace-scroll .p-gantt-horizontal-scroll {
        position: sticky;
        inset-block-end: 0;
        align-self: stretch;
        z-index: 5;
        background: dt('gantt.background', '#fff');
    }

    .p-gantt-grid {
        grid-column: 1;
    }

    .p-gantt-treegrid>:is(.p-gantt-header-scroll,.p-gantt-grid-scroll) {
        touch-action: pan-y pinch-zoom;
    }

    .p-gantt-grid-collapsed>:is(.p-gantt-treegrid,.p-gantt-horizontal-scroll) {
        visibility: hidden;
    }

    .p-gantt-treegrid {
        display: grid;
        grid-row: 1 / 3;
        grid-template-rows: subgrid;
        min-width: 0;
        min-height: 0;
    }

    .p-gantt-grid-row {
        display: grid;
        z-index: 1;
    }

    .p-gantt-grid-background {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
    }

    .p-gantt-grid-cell {
        display: flex;
        align-items: center;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
    }

    .p-gantt-cell-content {
        --_p-gantt-cell-padding: .75rem;
        --_p-gantt-cell-padding-share: 10%;
        --_p-gantt-cell-gap: .375rem;
        --_p-gantt-disclosure-size: 1.25rem;
        display: flex;
        align-items: center;
        gap: var(--_p-gantt-cell-gap);
        min-inline-size: 0;
        inline-size: 100%;
        max-block-size: 100%;
        padding-inline: min(var(--_p-gantt-cell-padding),var(--_p-gantt-cell-padding-share));
        padding-inline-start: min(calc(var(--_p-gantt-cell-padding) + var(--p-gantt-indent, 0px)),calc(var(--_p-gantt-cell-padding-share) + var(--p-gantt-indent, 0px)),60%);
        overflow: hidden;
    }

    .p-gantt-name-content {
        --_p-gantt-name-padding: min(var(--_p-gantt-cell-padding), calc(var(--_p-gantt-name-width) / 10));
        padding-inline: var(--_p-gantt-name-padding);
        padding-inline-start: min(calc(var(--_p-gantt-name-padding) + var(--p-gantt-indent)),calc(var(--_p-gantt-name-width) * .6),max(0px,calc(var(--_p-gantt-name-width) - var(--_p-gantt-name-padding) - var(--_p-gantt-disclosure-size) - var(--_p-gantt-cell-gap) - 3ch)));
    }

    .p-gantt-cell-content>span {
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .p-gantt-disclosure {
        border: 0;
        background: transparent;
        color: inherit;
        cursor: pointer;
        padding: 0;
        width: var(--_p-gantt-disclosure-size, 1.25rem);
        height: 1.75rem;
        flex: none;
        font: inherit;
    }

    .p-gantt-locked {
        z-index: 2;
        background: dt('gantt.background', '#fff');
    }

    .p-gantt-grid-header .p-gantt-locked {
        background: dt('gantt.header.background', '#f8fafc');
    }

    .p-gantt-grid-row[aria-selected=true] .p-gantt-locked,
    .p-gantt-grid-row.p-gantt-row-selected .p-gantt-locked {
        background-color: dt('gantt.background', '#fff');
        background-image: linear-gradient(dt('gantt.selected.background', '#eff6ff'),dt('gantt.selected.background', '#eff6ff'));
    }

    .p-gantt-grid-cell:focus-visible {
        outline: 2px solid var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        outline-offset: -2px;
    }

    .p-gantt-group {
        display: block;
        color: dt('gantt.muted.color', '#64748b');
        font-size: .625rem;
        line-height: 1.1;
    }

    .p-gantt-grid-scroll {
        overflow-y: auto;
    }

    .p-gantt-disclosure,
    .p-gantt-disclosure-spacer {
        display: grid;
        place-items: center;
        flex: none;
        width: var(--_p-gantt-disclosure-size, 1.25rem);
        height: 1.75rem;
    }

    .p-gantt-column-resizer {
        --_p-gantt-resizer-line-end: -.5px;
        --_p-gantt-resizer-outline-offset: -2px;
        inset-inline-end: 0;
        width: 4px;
        max-width: 100%;
        z-index: 3;
    }

    .p-gantt-grid-header>.p-gantt-grid-cell {
        overflow: visible;
        isolation: isolate;
    }

    .p-gantt-grid-header .p-gantt-cell-content {
        overflow: hidden;
    }

    p-gantt-timeline>:is(.p-gantt-header-scroll,.p-gantt-timeline-scroll) {
        touch-action: pan-y pinch-zoom;
    }

    .p-gantt-time-background {
        display: grid;
        position: absolute;
        inset: 0;
        pointer-events: none;
    }

    .p-gantt-time-cell {
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: clip;
        white-space: nowrap;
    }

    .p-gantt-time-label {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: clip;
        padding-inline: min(2px,5%);
        container-type: inline-size;
    }

    .p-gantt-time-caption {
        min-inline-size: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .p-gantt-time-label>.p-gantt-time-caption,
    .p-gantt-time-group-label {
        position: sticky;
        inset-inline: .5rem;
    }

    .p-gantt-time-label>.p-gantt-time-caption {
        font-size: .8125rem;
        font-variant-numeric: tabular-nums;
    }

    @container (inline-size < 2rem) {
        .p-gantt-time-label>.p-gantt-time-caption {
            visibility: hidden;
        }
    }

    .p-gantt-baseline {
        justify-self: start;
        height: min(2px,60%);
        background: var(--p-gantt-baseline-color, var(--_p-gantt-baseline-color, dt('gantt.muted.color', 'currentColor')));
    }

    .p-gantt-baselines {
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0;
        display: grid;
        grid-template-columns: minmax(0,1fr);
        grid-auto-rows: minmax(0,1fr);
        align-items: center;
        pointer-events: none;
    }

    .p-gantt-time-tier {
        position: relative;
        min-width: 0;
        overflow: clip;
    }

    .p-gantt-upper-tier {
        box-shadow: inset 0 -1px dt('gantt.border.color', '#d1d5db');
    }

    .p-gantt-time-group {
        position: absolute;
        inset-block: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: clip;
    }

    .p-gantt-time-group-label {
        display: flex;
        min-inline-size: 0;
        overflow: hidden;
        white-space: nowrap;
    }

    .p-gantt-nonworking {
        background: dt('gantt.nonworking.background', dt('gantt.muted.color', '#64748b'));
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-nonworking {
            background: var(--p-gantt-nonworking-background, color-mix(in srgb, dt('gantt.muted.color', '#64748b') 8%, transparent));
        }
    }

    .p-gantt-today-line,
    .p-gantt-today-marker {
        position: absolute;
        inset-block: 0;
        width: 2px;
        z-index: 3;
        pointer-events: none;
    }

    .p-gantt-today-marker {
        inset-block-start: auto;
        height: 4px;
    }

    .p-gantt-today-marker:after {
        content: "";
        position: absolute;
        inset-block-end: 0;
        inset-inline-start: -3px;
        width: 8px;
        height: 4px;
        clip-path: polygon(50% 0,100% 100%,0 100%);
    }

    .p-gantt-today-line,
    .p-gantt-today-marker:after {
        background: var(--p-gantt-today-color, var(--_p-gantt-today-color, currentColor));
    }

    @media (forced-colors: active) {
        .p-gantt-baseline,
        .p-gantt-today-line,
        .p-gantt-today-marker:after {
            forced-color-adjust: none;
            background: CanvasText;
        }
    }

    .p-gantt-snap-guide {
        position: absolute;
        border-inline-start: 2px dashed var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        pointer-events: none;
    }

    .p-gantt-link-create {
        position: absolute;
        display: grid;
        place-items: center;
        inset-block-start: 50%;
        transform: translateY(-50%);
        width: min(20px,var(--_p-gantt-row-height, 36px));
        height: min(20px,var(--_p-gantt-row-height, 36px));
        padding: 0;
        border: 0;
        box-shadow: inset 0 0 0 1px dt('gantt.border.color', '#d1d5db');
        border-radius: 50%;
        background: dt('gantt.background', '#fff');
        color: dt('gantt.color', '#1f2937');
        font: inherit;
        line-height: 1;
        cursor: crosshair;
        touch-action: none;
        z-index: 4;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
    }

    .p-gantt-link-create:before {
        content: "";
        position: absolute;
        inset-block: calc((min(20px,var(--_p-gantt-row-height, 36px)) - var(--_p-gantt-row-height, 36px)) / 2);
        inset-inline: -9px 0;
    }

    .p-gantt-link-create-start:not(.p-gantt-link-create-reverse):before,
    .p-gantt-link-create-finish.p-gantt-link-create-reverse:before {
        inset-inline: 0 -9px;
    }

    .p-gantt-link-icon {
        display: block;
        width: min(10px,100%);
        height: min(10px,100%);
        pointer-events: none;
    }

    .p-gantt-link-target,
    .p-gantt-link-create[aria-pressed=true] {
        outline: 2px solid var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        outline-offset: 2px;
    }

    .p-gantt-link {
        position: absolute;
        inset-inline-end: 4px;
        top: 4px;
        font: inherit;
        font-size: .625rem;
        border: 0;
        background: dt('gantt.header.background', '#f8fafc');
        color: dt('gantt.color', '#1f2937');
        cursor: pointer;
    }

    .p-gantt-dependencies {
        position: absolute;
        inset-block-start: 0;
        inset-inline-start: 0;
        overflow: visible;
        pointer-events: none;
        z-index: 2;
    }

    .p-gantt-dependencies .p-gantt-link {
        position: static;
        fill: none;
        stroke: dt('gantt.dependency.color', dt('gantt.muted.color', '#64748b'));
        stroke-width: 1.5;
        pointer-events: stroke;
        cursor: pointer;
    }

    .p-gantt-dependencies marker path {
        fill: dt('gantt.muted.color', '#64748b');
    }

    .p-gantt-dependencies .p-gantt-dependency-arrowhead path {
        fill: dt('gantt.dependency.color', dt('gantt.muted.color', '#64748b'));
    }

    .p-gantt-link-preview {
        fill: none;
        stroke: var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        stroke-width: 2;
        stroke-dasharray: 4 3;
    }

    .p-gantt-link-preview-invalid {
        stroke: dt('gantt.muted.color', '#64748b');
        stroke-dasharray: 2 4;
    }

    .p-gantt-link-hit {
        fill: none;
        stroke: transparent;
        stroke-width: 12px;
        pointer-events: stroke;
        cursor: pointer;
    }

    .p-gantt-link-dragging .p-gantt-dependencies :is(.p-gantt-link,.p-gantt-link-hit) {
        pointer-events: none;
    }

    .p-gantt-dependency:hover .p-gantt-link,
    .p-gantt-dependency.p-gantt-related .p-gantt-link {
        stroke: var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        stroke-width: 2.5px;
    }

    .p-gantt-dependencies .p-gantt-link:focus {
        outline: none;
    }

    .p-gantt-dependencies .p-gantt-link:focus-visible {
        --_p-gantt-link-focus-color: var(--p-gantt-focus-color, var(--_p-gantt-focus-color, Highlight));
        filter: drop-shadow(2px 0 var(--_p-gantt-link-focus-color)) drop-shadow(-2px 0 var(--_p-gantt-link-focus-color)) drop-shadow(0 2px var(--_p-gantt-link-focus-color)) drop-shadow(0 -2px var(--_p-gantt-link-focus-color));
    }

    @media (forced-colors: active) {
        .p-gantt-dependencies .p-gantt-link:focus-visible {
            --_p-gantt-link-focus-color: Highlight;
        }
    }

    .p-gantt-link-invalid-target~.p-gantt-link-create {
        cursor: not-allowed;
    }

    .p-gantt-taskbar {
        position: absolute;
        height: 66.666667%;
        font-size: min(.875rem,calc(var(--_p-gantt-row-height, 36px) * .6));
        border-radius: dt('gantt.task.radius', '4px');
        outline: none;
        color: dt('gantt.task.color', '#fff');
        z-index: 3;
        touch-action: pan-x pan-y;
        user-select: none;
        -webkit-user-select: none;
        cursor: grab;
    }

    .p-gantt-taskbar:hover,
    .p-gantt-taskbar:focus-within {
        z-index: 4;
    }

    .p-gantt-taskbar.p-gantt-taskbar-shell-none {
        background: transparent;
        border: 0;
        border-radius: 0;
        color: inherit;
    }

    .p-gantt-taskbar-paint {
        position: absolute;
        inset: 0;
        display: block;
        overflow: clip;
        contain: paint;
        padding: 0;
        pointer-events: none;
        z-index: 0;
    }

    .p-gantt-taskbar-artwork {
        display: contents;
    }

    .p-gantt-root[aria-readonly=true] .p-gantt-taskbar {
        cursor: default;
    }

    .p-gantt-taskbar :is(input,textarea,[contenteditable]:not([contenteditable=false])) {
        user-select: text;
        -webkit-user-select: text;
    }

    .p-gantt-bar-shape {
        position: absolute;
        inset: 0;
        background: var(--p-gantt-task-background, var(--_p-gantt-task-background, #2563eb));
        border-radius: dt('gantt.task.radius', '4px');
        overflow: hidden;
    }

    .p-gantt-taskbar-content {
        position: absolute;
        inset-block-start: 0;
        inset-inline-start: var(--_p-gantt-label-offset, 0px);
        width: var(--_p-gantt-label-width, auto);
        display: flex;
        align-items: center;
        height: 100%;
        padding-inline: min(6px,10%);
        line-height: 1;
    }

    .p-gantt-taskbar-label {
        display: block;
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        flex: none;
        width: max-content;
        max-width: 100%;
    }

    .p-gantt-summary {
        color: dt('gantt.color', '#1f2937');
        cursor: default;
    }

    .p-gantt-summary .p-gantt-bar-shape {
        inset-block-start: auto;
        inset-block-end: 0;
        height: 33.333333%;
        background: dt('gantt.summary.background', '#475569');
        border-radius: dt('gantt.task.radius', '0');
        clip-path: polygon(0 0,100% 0,100% 100%,calc(100% - 6px) 50%,6px 50%,0 100%);
    }

    .p-gantt-summary .p-gantt-taskbar-content {
        padding: 0;
        font-size: min(.75rem,calc(var(--_p-gantt-row-height, 36px) * .4));
        height: 66.666667%;
    }

    .p-gantt-milestone .p-gantt-bar-shape {
        inset: 50% auto auto 50%;
        width: var(--_p-gantt-diamond-size, 16px);
        height: var(--_p-gantt-diamond-size, 16px);
        transform: translate(-50%,-50%) rotate(45deg);
        border-radius: dt('gantt.task.radius', '2px');
        background: dt('gantt.milestone.background', '#7c3aed');
    }

    .p-gantt-label-outside .p-gantt-taskbar-content {
        color: dt('gantt.color', '#1f2937');
    }

    .p-gantt-label-hidden .p-gantt-taskbar-content {
        visibility: hidden;
    }

    @media (forced-colors: active) {
        .p-gantt-bar-shape {
            background: Highlight;
            border: 1px solid CanvasText;
        }

        .p-gantt-taskbar-content {
            forced-color-adjust: auto;
        }
    }

    .p-gantt-progress {
        --_p-gantt-custom-progress-background: dt('gantt.task.background');
        display: block;
        height: 100%;
        background: var(--p-gantt-progress-background, var(--_p-gantt-custom-progress-background, var(--_p-gantt-progress-background, color-mix(in srgb, #2563eb 75%, #000))));
        pointer-events: none;
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-progress {
            --_p-gantt-custom-progress-background: color-mix(in srgb, dt('gantt.task.background') 75%, #000);
        }
    }

    .p-gantt-taskbar-source {
        opacity: dt('gantt.taskbar.source.opacity', '.6');
    }

    .p-gantt-ghost-layer {
        position: absolute;
        inset: 0;
        overflow: clip;
        pointer-events: none;
        z-index: 6;
    }

    :where(.p-dark) .p-gantt-ghost-layer {
        color-scheme: dark;
    }

    .p-gantt-ghost,
    .p-gantt-ghost-tooltip {
        position: absolute;
        inset: 0 auto auto 0;
        box-sizing: border-box;
        pointer-events: none;
    }

    .p-gantt-ghost {
        display: flex;
        align-items: center;
        min-width: 0;
        color: var(--p-gantt-ghost-color, var(--p-text-color, light-dark(#1f2937, #f1f5f9)));
        font-size: min(.875rem,calc(var(--_p-gantt-row-height, 36px) * .6));
        line-height: 1;
    }

    .p-gantt-ghost-shape {
        position: absolute;
        inset: 0;
        box-sizing: border-box;
        border: 2px solid dt('gantt.ghost.border.color', dt('primary.color', '#2563eb'));
        border-radius: dt('gantt.task.radius', '4px');
        background: var(--p-gantt-ghost-background, light-dark(dt('primary.color', '#2563eb'), dt('primary.color', '#2563eb')));
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-ghost-shape {
            background: var(--p-gantt-ghost-background, light-dark(color-mix(in srgb, dt('primary.color', '#2563eb') 22%, transparent), color-mix(in srgb, dt('primary.color', '#2563eb') 30%, transparent)));
        }
    }

    .p-gantt-ghost-name {
        position: relative;
        padding-inline: min(6px,10%);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .p-gantt-ghost-milestone .p-gantt-ghost-shape {
        inset: 50% auto auto 50%;
        width: var(--_p-gantt-diamond-size, 16px);
        height: var(--_p-gantt-diamond-size, 16px);
        transform: translate(-50%,-50%) rotate(45deg);
        border-radius: dt('gantt.task.radius', '2px');
    }

    .p-gantt-ghost-milestone .p-gantt-ghost-name {
        position: absolute;
        inset-inline-start: 100%;
        max-width: 12rem;
        padding-inline: 4px;
    }

    .p-gantt-ghost-tooltip {
        width: max-content;
        max-width: 28rem;
        padding: .25rem .5rem;
        border: 1px solid var(--p-gantt-border-color, light-dark(#d1d5db, #475569));
        border-radius: 4px;
        background: var(--p-gantt-background, var(--p-content-background, light-dark(#fff, #18181b)));
        color: var(--p-gantt-ghost-color, var(--p-text-color, light-dark(#1f2937, #f1f5f9)));
        font-size: .75rem;
        overflow: clip;
        overflow-wrap: anywhere;
    }

    .p-gantt-ghost-tooltip strong {
        font-weight: 700;
    }

    .p-gantt-ghost.p-gantt-gesture-invalid .p-gantt-ghost-shape {
        border-style: dashed;
    }

    .p-gantt-taskbar.p-gantt-link-invalid-target {
        outline: 2px dashed var(--p-gantt-focus-color, var(--_p-gantt-focus-color, #2563eb));
        outline-offset: 2px;
        box-shadow: none;
        cursor: not-allowed;
    }

    .p-gantt-ghost,
    .p-gantt-ghost-tooltip,
    .p-gantt-taskbar-source {
        transition: none;
    }

    @media (prefers-reduced-motion: reduce) {
        .p-gantt-ghost,
        .p-gantt-ghost-tooltip,
        .p-gantt-taskbar-source {
            animation: none;
            transition: none;
        }
    }

    .p-gantt-diagnostics {
        display: block;
        flex: none;
        max-height: 35%;
        overflow: auto;
    }

    .p-gantt-diagnostics ul {
        margin: 0;
        padding: .75rem 1rem .75rem 2rem;
        border-top: 1px solid dt('gantt.border.color', '#d1d5db');
    }

    .p-gantt-diagnostics li+li {
        margin-top: .5rem;
    }

    .p-gantt-diagnostics li {
        overflow-wrap: anywhere;
    }

    .p-gantt-diagnostics.p-gantt-default-diagnostics {
        max-height: 16rem;
        overscroll-behavior: contain;
    }

    .p-gantt-editor {
        display: block;
        inline-size: 100%;
        min-inline-size: 0;
    }

    .p-gantt-editor:empty {
        display: none;
    }

    .p-gantt-editor>section {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .75rem;
        inline-size: 100%;
        min-inline-size: 0;
        max-height: 28rem;
        overflow: auto;
        padding: .75rem;
        border-block-start: 1px solid dt('gantt.border.color', '#e2e8f0');
    }

    .p-gantt-native-form {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .75rem;
    }

    .p-gantt-editor>section>.p-gantt-native-form input {
        margin-inline-start: .5rem;
    }

    .p-gantt-native-form,
    .p-gantt-native-form label {
        display: grid;
        gap: .5rem;
    }

    .p-gantt-native-form {
        padding: 1rem;
        grid-template-columns: repeat(auto-fit,minmax(12rem,1fr));
    }

    .p-gantt-resource-group+.p-gantt-resource-group {
        margin-block-start: .5rem;
    }

    .p-gantt-resource-heading {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: .5rem;
        padding-inline: .375rem;
        border-radius: inherit;
        background: dt('gantt.header.background', 'currentColor');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-resource-heading {
            background: var(--p-gantt-header-background, color-mix(in srgb, currentColor 5%, transparent));
        }
    }

    .p-gantt-resource-heading h4 {
        min-inline-size: 0;
        font-size: inherit;
        font-weight: 600;
    }

    .p-gantt-resource-tasks {
        list-style: none;
        padding: 0;
    }

    .p-gantt-resource-tasks li {
        border-block-start: 1px solid var(--_p-gantt-resource-border);
    }

    .p-gantt-resource-name,
    .p-gantt-resource-task {
        display: flex;
        align-items: center;
        gap: .375rem;
        padding: .375rem .625rem;
    }

    .p-gantt-resource-name {
        border-radius: dt('gantt.border.radius', '.375rem');
    }

    .p-gantt-resource-task {
        inline-size: 100%;
        flex-wrap: wrap;
        justify-content: space-between;
        padding-inline-start: 1.875rem;
    }

    .p-gantt-resource-marker {
        inline-size: .5rem;
        block-size: .5rem;
        border-radius: 50%;
        flex: 0 0 auto;
        background: var(--p-gantt-task-background, var(--_p-gantt-resource-task-color, currentColor));
    }

    .p-gantt-resource-name:hover,
    .p-gantt-resource-task:hover {
        background: dt('gantt.header.background', 'currentColor');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-resource-name:hover,
        .p-gantt-resource-task:hover {
            background: var(--p-gantt-header-background, color-mix(in srgb, currentColor 8%, transparent));
        }
    }

    .p-gantt-resource-task[aria-pressed=true] {
        background: dt('gantt.selected.background', 'currentColor');
        box-shadow: inset 0 0 0 1px var(--p-gantt-focus-color, var(--_p-gantt-focus-color, currentColor));
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-resource-task[aria-pressed=true] {
            background: var(--p-gantt-selected-background, color-mix(in srgb, currentColor 12%, transparent));
        }
    }

    .p-gantt-load-header {
        margin-block-end: .75rem;
    }

    .p-gantt-load-summary {
        display: flex;
        flex-wrap: wrap;
        gap: .375rem 1.5rem;
        margin: 0;
    }

    .p-gantt-load-summary dd {
        margin: 0;
        font-weight: 600;
        overflow-wrap: anywhere;
    }

    .p-gantt-load-diagnostics {
        margin-block-start: .5rem;
        overflow-wrap: anywhere;
    }

    .p-gantt-load-diagnostics h4 {
        margin: 0;
        font-size: inherit;
        font-weight: 600;
    }

    .p-gantt-load-diagnostics ul {
        margin: .25rem 0 0;
        padding-inline-start: 1.25rem;
        list-style: disc;
    }

    .p-gantt-histogram table {
        --_p-gantt-load-work: var(--p-gantt-task-background, var(--_p-gantt-resource-task-color, currentColor));
        --_p-gantt-load-overload: light-dark(dt('orange.800', 'currentColor'), dt('orange.300', 'currentColor'));
        border-collapse: separate;
        border-spacing: 0;
        inline-size: 100%;
    }

    .p-gantt-histogram th,
    .p-gantt-histogram td {
        text-align: start;
        padding: .5rem clamp(.375rem,1vw,.75rem);
        overflow-wrap: anywhere;
    }

    .p-gantt-histogram thead th,
    .p-gantt-histogram th[scope=rowgroup] {
        background: dt('gantt.header.background', 'currentColor');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-histogram thead th,
        .p-gantt-histogram th[scope=rowgroup] {
            background: var(--p-gantt-header-background, color-mix(in srgb, currentColor 5%, transparent));
        }
    }

    .p-gantt-histogram thead th:first-child {
        border-start-start-radius: dt('gantt.border.radius', '.5rem');
    }

    .p-gantt-histogram thead th:last-child {
        border-start-end-radius: dt('gantt.border.radius', '.5rem');
    }

    .p-gantt-histogram tbody :is(th,td) {
        border-block-start: 1px solid var(--_p-gantt-resource-border);
    }

    .p-gantt-histogram th {
        font-weight: 600;
    }

    .p-gantt-histogram th[scope=row] {
        font-weight: 400;
    }

    .p-gantt-load-legend,
    .p-gantt-load-legend>span {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .25rem .75rem;
    }

    .p-gantt-load-legend>span {
        flex-wrap: nowrap;
        gap: .25rem;
    }

    .p-gantt-load-legend i {
        flex: 0 0 auto;
    }

    .p-gantt-load-legend-work {
        inline-size: .625rem;
        block-size: .375rem;
        border-radius: .125rem;
        background: var(--_p-gantt-load-work);
    }

    .p-gantt-load-legend-capacity {
        inline-size: 2px;
        block-size: .75rem;
        background: currentColor;
    }

    .p-gantt-load-chart {
        display: block;
        inline-size: 100%;
        max-inline-size: 7.5rem;
        margin-block-start: .125rem;
        border-radius: .25rem;
        background: dt('gantt.header.background', 'currentColor');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-load-chart {
            background: var(--p-gantt-header-background, color-mix(in srgb, currentColor 8%, transparent));
        }
    }

    .p-gantt-load-bar {
        fill: var(--_p-gantt-load-work);
    }

    .p-gantt-overload {
        --_p-gantt-load-work: var(--_p-gantt-load-overload);
    }

    .p-gantt-load-drill {
        border-radius: dt('gantt.border.radius', '.375rem');
        padding: .25rem .375rem;
        color: var(--_p-gantt-load-overload);
        overflow-wrap: normal;
        text-decoration: underline;
        text-underline-offset: .125em;
    }

    .p-gantt-load-drill:hover {
        background: dt('gantt.header.background', 'currentColor');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-load-drill:hover {
            background: var(--p-gantt-header-background, color-mix(in srgb, currentColor 8%, transparent));
        }
    }

    @media (max-width: 600px) {
        .p-gantt-load-period {
            display: grid;
        }

        .p-gantt-load-period>span {
            display: none;
        }
    }

    .p-gantt-root {
        --_p-gantt-task-background: light-dark(dt('primary.color'), dt('primary.color'));
        --_p-gantt-task-outline: 1px solid light-dark(transparent, dt('primary.color'));
        --_p-gantt-progress-background: light-dark(dt('primary.color'), dt('primary.color'));
        --_p-gantt-baseline-color: dt('text.muted.color');
        --_p-gantt-today-color: light-dark(dt('primary.700', dt('primary.color')), dt('primary.color'));
        --_p-gantt-resource-task-color: dt('primary.color');
        --_p-gantt-focus-color: dt('primary.color');
    }

    @supports (color: color-mix(in lab,red,red)) {
        .p-gantt-root {
            --_p-gantt-task-background: light-dark(color-mix(in srgb, dt('primary.color') 28%, dt('content.background')), color-mix(in srgb, dt('primary.color') 36%, dt('content.background')));
        }

        .p-gantt-root {
            --_p-gantt-progress-background: light-dark(color-mix(in srgb, dt('primary.color') 72%, dt('content.background')), color-mix(in srgb, dt('primary.color') 52%, dt('content.background')));
        }
    }

    .p-gantt-root :where(.p-gantt-taskbar:not(.p-gantt-summary,.p-gantt-milestone)>.p-gantt-bar-shape) {
        outline: var(--p-gantt-task-background, var(--_p-gantt-task-outline));
        outline-offset: -1px;
    }

    .p-gantt-root .p-gantt-grid-cell {
        --_p-gantt-focus-color: light-dark(dt('primary.700', dt('primary.color')), dt('primary.color'));
    }

    .p-gantt-root .p-gantt-grid-row[aria-selected=true] .p-gantt-grid-cell {
        --_p-gantt-focus-color: dt('highlight.color', dt('primary.color'));
    }

    .p-gantt-root .p-gantt-grid-row[aria-selected=true],
    .p-gantt-root .p-gantt-timeline-row.p-gantt-row-selected :is(.p-gantt-summary,.p-gantt-label-outside .p-gantt-taskbar-content,.p-gantt-unscheduled) {
        color: light-dark(dt('gantt.color', '#1f2937'),dt('highlight.color', dt('gantt.color', '#1f2937')));
    }

    .gantt-primeone-toolbar>label {
        display: grid;
        gap: .375rem;
        min-inline-size: 0;
        max-inline-size: 100%;
        font-size: .75rem;
        color: dt('text.muted.color');
    }

    .gantt-primeone-toolbar>label:has(p-toggleswitch) {
        display: inline-flex;
        align-items: center;
        gap: .5rem;
        min-block-size: calc(1.5 * dt('button.font.size', '1rem') + 2 * dt('button.padding.y', '.375rem') + 2px);
    }

    .gantt-primeone-toolbar>button {
        max-inline-size: 100%;
        white-space: nowrap;
    }

    .gantt-editor-message {
        min-inline-size: 0;
        overflow-wrap: anywhere;
    }

    .gantt-editor-message-list {
        display: grid;
        gap: .25rem;
        max-block-size: 6rem;
        margin: 0;
        padding-inline-start: 1.125rem;
        overflow: auto;
        overscroll-behavior: contain;
        list-style: disc;
        font-size: .875rem;
    }

    .gantt-task-field-wide,
    .gantt-task-reference,
    .gantt-calendar-shift-error,
    .gantt-calendar-overnight,
    .gantt-calendar-shift-note,
    .gantt-calendar-shift-options,
    .gantt-calendar-copy-confirmation {
        grid-column: 1 / -1;
    }

    .gantt-task-protected-record:focus-visible,
    .gantt-resource-record:focus-visible,
    .gantt-calendar-record:focus-visible,
    .gantt-calendar-shift-button:focus-visible,
    .gantt-editor-message-list:focus-visible {
        outline: 2px solid dt('primary.color');
    }

    .gantt-calendar-options,
    .gantt-calendar-rule-actions,
    .gantt-calendar-copy-confirmation {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .375rem;
        min-inline-size: 0;
    }

    .gantt-calendar-shift-editor {
        display: grid;
        grid-template-columns: repeat(2,minmax(0,1fr));
        align-items: end;
        gap: .375rem .5rem;
        min-inline-size: 0;
        padding: .5rem;
        border-radius: dt('content.border.radius');
        background: dt('content.hover.background');
    }

    @container (min-width: 32rem) {
        .gantt-calendar-shift-editor {
            grid-template-columns: repeat(2,minmax(0,1fr)) auto auto;
        }
    }

    .gantt-calendar-shift-error,
    .gantt-calendar-overnight,
    .gantt-calendar-copy-confirmation {
        margin: 0;
        font-size: .875rem;
    }

    .gantt-calendar-overnight {
        display: flex;
        align-items: center;
        gap: .5rem;
        inline-size: fit-content;
    }

    .gantt-calendar-copy-confirmation {
        padding: .375rem .5rem;
        border-radius: dt('content.border.radius');
        background: dt('content.hover.background');
    }
`;
