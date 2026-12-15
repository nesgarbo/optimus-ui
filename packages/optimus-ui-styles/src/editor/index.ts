export const style = /*css*/ `
    .p-editor {
        display: flex;
        flex-direction: column;
        position: relative;
        min-width: 0;
        background: dt('editor.background');
        color: dt('editor.color');
        border: 1px solid dt('editor.border.color');
        border-radius: dt('editor.border.radius');
        overflow: hidden;
    }

    .p-editor-disabled {
        opacity: dt('editor.disabled.opacity');
        pointer-events: none;
    }

    /* The picker is the transport behind commands.uploadImages(); it never shows, and it must not
       take part in layout, or an editor with no upload UI would grow by a file input. */
    .p-editor-file-input {
        display: none;
    }

    .p-editor-mount {
        display: contents;
    }

    /******************** Toolbar ********************/

    .p-editor-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        flex: 0 0 auto;
        background: dt('editor.toolbar.background');
        border-bottom: 1px solid dt('editor.border.color');
    }

    .p-editor-toolbar button,
    .p-editor-context-toolbar button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: 0 none;
        border-radius: dt('editor.border.radius');
        color: dt('editor.muted.color');
        cursor: pointer;
        transition: background dt('editor.transition.duration'), color dt('editor.transition.duration');
    }

    .p-editor-toolbar button:hover,
    .p-editor-context-toolbar button:hover {
        background: dt('editor.emphasis.background');
        color: dt('editor.emphasis.color');
    }

    .p-editor-toolbar button[aria-pressed='true'],
    .p-editor-context-toolbar button[aria-pressed='true'] {
        background: dt('editor.emphasis.background');
        color: dt('editor.accent.color');
    }

    .p-editor-toolbar button:disabled,
    .p-editor-context-toolbar button:disabled {
        opacity: dt('editor.disabled.opacity');
        cursor: default;
    }

    .p-editor :is(button, [tabindex]):focus-visible {
        outline: dt('editor.focus.ring.width') dt('editor.focus.ring.style') dt('editor.focus.ring.color');
        outline-offset: dt('editor.focus.ring.offset');
    }

    /******************** Body and content ********************/

    .p-editor-body {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
    }

    .p-editor-content {
        padding: dt('editor.content.padding');
        outline: 0 none;
        min-height: 100%;
        white-space: pre-wrap;
        word-wrap: break-word;
        caret-color: dt('editor.color');
    }

    .p-editor-content:focus-visible {
        outline: 0 none;
    }

    .p-editor-content ::selection {
        background: dt('editor.selection.background');
        color: dt('editor.selection.color');
    }

    /* The selection stays visible while focus is on a toolbar input: without it, picking a colour
       for a selection you can no longer see is guesswork. */
    .p-editor-selection-preserved ::selection,
    .p-editor-selection {
        background: dt('editor.selection.background');
        color: dt('editor.selection.color');
    }

    /******************** Content formatting ********************/

    .p-editor-content > * {
        margin: 1rem 0;
    }

    .p-editor-content > *:first-child {
        margin-top: 0;
    }

    .p-editor-content > *:last-child {
        margin-bottom: 0;
    }

    .p-editor-content :is(h1, h2, h3, h4, h5, h6) {
        font-weight: 600;
        line-height: 1.5;
        color: dt('editor.heading.color');
    }

    .p-editor-content h1 {
        font-size: 2rem;
    }

    .p-editor-content h2 {
        font-size: 1.5rem;
    }

    .p-editor-content h3 {
        font-size: 1.25rem;
    }

    .p-editor-content h4 {
        font-size: 1.125rem;
    }

    .p-editor-content h5 {
        font-size: 1rem;
    }

    .p-editor-content h6 {
        font-size: 0.875rem;
    }

    .p-editor-content ul {
        list-style: disc;
        padding-inline-start: 1.5rem;
    }

    .p-editor-content ol {
        list-style: decimal;
        padding-inline-start: 1.5rem;
    }

    .p-editor-content li {
        margin: 0.25rem 0;
    }

    .p-editor-content li > p {
        margin: 0;
    }

    .p-editor-content code {
        font-family: dt('editor.code.font.family');
        font-size: 0.875em;
        padding: 2px 6px;
        border-radius: dt('editor.border.radius');
        background: dt('editor.emphasis.background');
    }

    .p-editor-content pre {
        font-family: dt('editor.code.font.family');
        background: dt('editor.emphasis.background');
        border-radius: dt('editor.border.radius');
        padding: 0.75rem 1rem;
        overflow-x: auto;
    }

    .p-editor-content pre code {
        background: transparent;
        padding: 0;
        font-size: inherit;
    }

    .p-editor-content blockquote {
        border-inline-start: 3px solid dt('editor.accent.color');
        background: dt('editor.emphasis.background');
        padding: 0.5rem 1rem;
        border-radius: 0 dt('editor.border.radius') dt('editor.border.radius') 0;
    }

    .p-editor-content blockquote > * {
        margin: 0.5rem 0;
    }

    .p-editor-content a {
        color: dt('editor.accent.color');
        text-decoration: underline;
    }

    .p-editor-content img {
        max-width: 100%;
        height: auto;
        border-radius: dt('editor.border.radius');
    }

    .p-editor-content hr {
        border: 0 none;
        border-top: 1px solid dt('editor.border.color');
    }

    /******************** Checklists ********************/

    .p-editor-content ul[data-p-checked-list] {
        list-style: none;
        padding-inline-start: 0;
    }

    .p-editor-content li[data-p-checked] {
        display: flex;
        align-items: flex-start;
        gap: 0.5rem;
    }

    .p-editor-content li[data-p-checked] > div {
        flex: 1 1 auto;
        min-width: 0;
    }

    /* The label is not editable on purpose: a checkbox that Backspace can delete leaves an item that
       can never be ticked again. */
    .p-editor-content li[data-p-checked] > label {
        display: inline-flex;
        align-items: center;
        height: 1.5rem;
        user-select: none;
    }

    .p-editor-content li[data-p-checked] input[type='checkbox'] {
        appearance: none;
        width: 1rem;
        height: 1rem;
        margin: 0;
        border: 1px solid dt('editor.border.color');
        border-radius: 4px;
        background: dt('editor.background');
        cursor: pointer;
        position: relative;
        transition: background dt('editor.transition.duration'), border-color dt('editor.transition.duration');
    }

    .p-editor-content li[data-p-checked] input[type='checkbox']:checked {
        background: dt('editor.accent.color');
        border-color: dt('editor.accent.color');
    }

    .p-editor-content li[data-p-checked] input[type='checkbox']:checked::after {
        content: '';
        position: absolute;
        inset-inline-start: 4px;
        top: 1px;
        width: 4px;
        height: 8px;
        border: solid dt('editor.accent.contrast.color');
        border-width: 0 2px 2px 0;
        transform: rotate(45deg);
    }

    .p-editor-content li[data-p-checked='true'] > div {
        text-decoration: line-through;
        opacity: 0.6;
    }

    /******************** Placeholders ********************/

    .p-editor-placeholder::before {
        content: attr(data-placeholder);
        color: dt('editor.muted.color');
        pointer-events: none;
        height: 0;
        float: inline-start;
    }

    .p-editor-block-placeholder::before {
        font: inherit;
    }

    /******************** Inline decorations ********************/

    .p-editor-mention {
        background: dt('editor.highlight.background');
        color: dt('editor.highlight.color');
        border-radius: dt('editor.border.radius');
        padding: 1px 4px;
        white-space: nowrap;
    }

    .p-editor-mention-typing,
    .p-editor-slash-typing {
        color: dt('editor.accent.color');
    }

    .p-editor-image-upload-placeholder,
    .p-editor-document-upload-placeholder {
        height: 6rem;
        border: 1px dashed dt('editor.border.color');
        border-radius: dt('editor.border.radius');
        background: dt('editor.emphasis.background');
    }

    /******************** Tables ********************/

    .p-editor-content table {
        border-collapse: collapse;
        table-layout: fixed;
        width: 100%;
        overflow: hidden;
    }

    .p-editor-content :is(th, td) {
        border: 1px solid dt('editor.border.color');
        padding: 0.5rem 0.75rem;
        vertical-align: top;
        position: relative;
    }

    .p-editor-content th {
        background: dt('editor.emphasis.background');
        font-weight: 600;
        text-align: start;
    }

    .p-editor-content .selectedCell::after {
        content: '';
        position: absolute;
        inset: 0;
        background: dt('editor.selection.background');
        pointer-events: none;
    }

    .p-editor-content .column-resize-handle {
        position: absolute;
        inset-block: 0;
        inset-inline-end: -2px;
        width: 4px;
        background: dt('editor.accent.color');
        pointer-events: none;
    }

    .p-editor-table-overlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
    }

    .p-editor-table-selection-outline {
        position: absolute;
        border: 1px solid dt('editor.accent.color');
        border-radius: 2px;
        pointer-events: none;
    }

    .p-editor-table-trigger {
        position: absolute;
        width: 1rem;
        height: 1rem;
        padding: 0;
        border: 0 none;
        border-radius: 999px;
        background: dt('editor.accent.color');
        cursor: pointer;
        pointer-events: auto;
    }

    /* The column and row triggers are the same dot in different places; both classes exist because
       a theme has to be able to reach one without the other. */
    .p-editor-table-trigger-col {
        transform: translateX(0);
    }

    .p-editor-table-trigger-row {
        transform: translateY(0);
    }

    .p-editor-table-trigger-cell {
        width: 0.625rem;
        height: 0.625rem;
    }

    .p-editor-table-add {
        position: absolute;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px dashed dt('editor.border.color');
        border-radius: dt('editor.border.radius');
        background: dt('editor.background');
        color: dt('editor.muted.color');
        cursor: pointer;
        pointer-events: auto;
        opacity: 0;
        transition: opacity dt('editor.transition.duration');
    }

    .p-editor-table-add-col {
        width: 1rem;
    }

    .p-editor-table-add-row {
        height: 1rem;
    }

    .p-editor-body:hover .p-editor-table-add {
        opacity: 1;
    }

    /******************** Block mode ********************/

    /* A gutter wide enough for the hover bar: the handles sit beside the block, and without room
       for them inside the editor they would be clipped by the root's overflow. */
    .p-editor-block-mode .p-editor-content {
        padding-inline-start: 3rem;
    }

    .p-editor-block {
        position: relative;
    }

    .p-editor-block[data-dragging] {
        opacity: 0.4;
    }

    .p-editor-block-content {
        outline: 0 none;
    }

    .p-editor-block-controls {
        display: flex;
        align-items: center;
        gap: 0.125rem;
        transform: translateX(-100%);
        padding-inline-end: 0.25rem;
        color: dt('editor.muted.color');
        z-index: 1100;
    }

    .p-editor-block-controls[data-block-type^='heading'] {
        align-items: flex-start;
        padding-block-start: 0.25rem;
    }

    /* A real 2px box with negative margins: it is visible to the user and measurable in a test,
       and the margins keep it from pushing the blocks apart as it moves between them. */
    .p-editor-block-drop-indicator {
        height: 2px;
        margin: -1px 0;
        border-radius: 2px;
        background: dt('editor.accent.color');
    }

    .p-editor-drop-cursor {
        border-color: dt('editor.accent.color');
    }

    /******************** Navigator ********************/

    .p-editor-navigator {
        position: absolute;
        inset-block-start: 0.75rem;
        inset-inline-end: 0.75rem;
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        align-items: flex-end;
    }

    .p-editor-navigator-bar {
        height: 2px;
        border-radius: 2px;
        background: dt('editor.muted.color');
        opacity: 0.5;
        transition: opacity dt('editor.transition.duration'), background dt('editor.transition.duration');
    }

    .p-editor-navigator-bar[data-level='1'] {
        width: 1.25rem;
    }

    .p-editor-navigator-bar[data-level='2'] {
        width: 1rem;
    }

    .p-editor-navigator-bar[data-level='3'] {
        width: 0.75rem;
    }

    .p-editor-navigator-bar[data-level='4'],
    .p-editor-navigator-bar[data-level='5'],
    .p-editor-navigator-bar[data-level='6'] {
        width: 0.5rem;
    }

    .p-editor-navigator-bar[data-active] {
        background: dt('editor.accent.color');
        opacity: 1;
    }

    /******************** Overlays ********************/

    .p-editor-popover-menu,
    .p-editor-popover-submenu,
    .p-editor-navigator-popover,
    .p-editor-context-toolbar,
    .p-editor-context-toolbar-more {
        position: fixed;
        z-index: 1100;
        background: dt('editor.overlay.background');
        border: 1px solid dt('editor.border.color');
        border-radius: dt('editor.border.radius');
        box-shadow: dt('editor.overlay.shadow');
        max-height: 20rem;
        overflow: auto;
        outline: 0 none;
    }

    .p-editor-context-toolbar {
        display: flex;
        align-items: center;
        max-height: none;
        overflow: visible;
    }

    /* A part that sets its own display beats the user agent rule for the hidden attribute, so a
       closed toolbar stayed on screen with the attribute set. */
    .p-editor-context-toolbar[hidden],
    .p-editor-context-toolbar-more[hidden],
    .p-editor-popover-menu[hidden],
    .p-editor-popover-submenu[hidden],
    .p-editor-navigator-popover[hidden],
    .p-editor-block-controls[hidden] {
        display: none;
    }

    .p-editor-popover-menu [role='option'],
    .p-editor-popover-menu [role='menuitem'],
    .p-editor-popover-submenu [role='menuitem'],
    .p-editor-navigator-popover [role='menuitem'] {
        cursor: pointer;
    }

    .p-editor-popover-menu [data-p-focus],
    .p-editor-popover-submenu [data-p-focus],
    .p-editor-navigator-popover [data-p-focus] {
        background: dt('editor.emphasis.background');
        color: dt('editor.emphasis.color');
    }

    .p-editor-anchored-overlay-enter-active {
        animation: p-editor-overlay-in 120ms ease-out;
    }

    .p-editor-anchored-overlay-leave-active {
        animation: p-editor-overlay-in 120ms ease-in reverse;
    }

    @keyframes p-editor-overlay-in {
        from {
            opacity: 0;
            transform: scale(0.96);
        }
        to {
            opacity: 1;
            transform: scale(1);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .p-editor *,
        .p-editor-popover-menu,
        .p-editor-popover-submenu,
        .p-editor-context-toolbar {
            animation: none !important;
            transition: none !important;
        }
    }
`;
