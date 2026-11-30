export const style = /*css*/ `
    .p-pdfeditor {
        display: flex;
        flex-direction: column;
        height: dt('pdfeditor.height');
        min-height: 16rem;
        background: dt('pdfeditor.background');
        color: dt('pdfeditor.color');
        border: 1px solid dt('pdfeditor.border.color');
        border-radius: dt('pdfeditor.border.radius');
        overflow: hidden;
        outline: none;
    }

    .p-pdfeditor:focus-visible {
        outline: dt('focus.ring.width') dt('focus.ring.style') dt('focus.ring.color');
        outline-offset: -1px;
    }

    .p-pdfeditor-toolbar {
        display: flex;
        flex-shrink: 0;
        flex-wrap: wrap;
        align-items: center;
        gap: dt('pdfeditor.toolbar.gap');
        padding: dt('pdfeditor.toolbar.padding');
        background: dt('pdfeditor.toolbar.background');
        border-bottom: 1px solid dt('pdfeditor.border.color');
    }

    .p-pdfeditor-toolbar-group {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }

    .p-pdfeditor-toolbar .p-pdfeditor-divider {
        align-self: center;
        min-height: 0;
        height: 1.5rem;
        margin: 0;
        padding: 0;
    }

    .p-pdfeditor-toolbar-end {
        display: flex;
        align-items: center;
        margin-inline-start: auto;
    }

    .p-pdfeditor-toolbar .p-colorpicker-preview {
        width: 2rem;
        height: 2rem;
        border-radius: dt('pdfeditor.thumbnail.border.radius');
    }

    .p-pdfeditor-zoom {
        min-width: 5.5rem;
    }

    .p-pdfeditor-icon-flip {
        transform: scaleX(-1);
    }

    .p-pdfeditor-status {
        min-width: 3.5rem;
        text-align: center;
        font-size: dt('pdfeditor.toolbar.status.font.size');
        color: dt('pdfeditor.toolbar.status.color');
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }

    .p-pdfeditor-body {
        display: flex;
        flex: 1;
        min-height: 0;
    }

    .p-pdfeditor-sidebar {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        gap: dt('pdfeditor.sidebar.gap');
        box-sizing: border-box;
        width: dt('pdfeditor.sidebar.width');
        padding: dt('pdfeditor.sidebar.padding');
        overflow: auto;
        background: dt('pdfeditor.sidebar.background');
        border-inline-end: 1px solid dt('pdfeditor.border.color');
    }

    .p-pdfeditor-thumbnail {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        align-items: center;
        gap: dt('pdfeditor.thumbnail.gap');
        padding: dt('pdfeditor.thumbnail.padding');
        font: inherit;
        font-size: dt('pdfeditor.thumbnail.font.size');
        color: dt('pdfeditor.thumbnail.color');
        background: transparent;
        border: 1px solid dt('pdfeditor.thumbnail.border.color');
        border-radius: dt('pdfeditor.thumbnail.border.radius');
        cursor: pointer;
        transition:
            background 0.15s,
            border-color 0.15s,
            color 0.15s;
    }

    .p-pdfeditor-thumbnail:hover {
        background: dt('pdfeditor.thumbnail.hover.background');
    }

    .p-pdfeditor-thumbnail:focus-visible {
        outline: dt('focus.ring.width') dt('focus.ring.style') dt('focus.ring.color');
        outline-offset: 1px;
    }

    .p-pdfeditor-thumbnail-active,
    .p-pdfeditor-thumbnail-active:hover {
        background: dt('pdfeditor.thumbnail.active.background');
        border-color: dt('pdfeditor.thumbnail.active.border.color');
        color: dt('pdfeditor.thumbnail.active.color');
        font-weight: 600;
    }

    .p-pdfeditor-thumbnail-over {
        outline: 2px dashed dt('pdfeditor.selection.color');
        outline-offset: 1px;
    }

    .p-pdfeditor-thumbnail-preview {
        position: relative;
        display: block;
        flex-shrink: 0;
        background: dt('pdfeditor.page.background');
        box-shadow: dt('pdfeditor.thumbnail.shadow');
    }

    .p-pdfeditor-thumbnail-preview canvas {
        display: block;
    }

    .p-pdfeditor-thumbnail-skeleton,
    .p-pdfeditor-page-skeleton {
        position: absolute;
        inset: 0;
    }

    .p-pdfeditor-stage {
        position: relative;
        display: flex;
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        overflow: auto;
        padding: dt('pdfeditor.stage.padding');
        background: dt('pdfeditor.stage.background');
        outline: none;
    }

    .p-pdfeditor-page {
        position: relative;
        flex-shrink: 0;
        margin: auto;
        direction: ltr;
        background: dt('pdfeditor.page.background');
        border-radius: dt('pdfeditor.page.border.radius');
        box-shadow: dt('pdfeditor.page.shadow');
    }

    .p-pdfeditor-page[hidden] {
        display: none;
    }

    .p-pdfeditor-canvas {
        display: block;
        width: 100% !important;
        height: 100% !important;
        border-radius: inherit;
    }

    .p-pdfeditor-overlay {
        position: absolute;
        inset: 0;
        touch-action: none;
        user-select: none;
    }

    .p-pdfeditor-overlay[data-tool='select'] {
        cursor: default;
    }

    .p-pdfeditor-overlay[data-tool='select'] [data-annotation] {
        cursor: move;
    }

    .p-pdfeditor-overlay:not([data-tool='select']) {
        cursor: crosshair;
    }

    .p-pdfeditor-readonly .p-pdfeditor-overlay {
        cursor: default;
        pointer-events: none;
    }

    .p-pdfeditor-selection {
        position: absolute;
        box-sizing: border-box;
        pointer-events: none;
        background: dt('pdfeditor.selection.background');
        border: dt('pdfeditor.selection.border.width') solid dt('pdfeditor.selection.color');
    }

    .p-pdfeditor-handle {
        position: absolute;
        box-sizing: border-box;
        width: dt('pdfeditor.handle.size');
        height: dt('pdfeditor.handle.size');
        background: dt('pdfeditor.handle.background');
        border: dt('pdfeditor.handle.border.width') solid dt('pdfeditor.handle.border.color');
        border-radius: dt('pdfeditor.handle.border.radius');
        transform: translate(-50%, -50%);
        pointer-events: auto;
        touch-action: none;
    }

    .p-pdfeditor-handle::before {
        content: '';
        position: absolute;
        inset: -0.5rem;
    }

    .p-pdfeditor-handle:hover {
        background: dt('pdfeditor.handle.border.color');
    }

    .p-pdfeditor-fields {
        position: absolute;
        inset: 0;
        pointer-events: none;
    }

    .p-pdfeditor-field {
        position: absolute;
        box-sizing: border-box;
        margin: 0;
        padding: 0 2px;
        pointer-events: auto;
        color: dt('pdfeditor.field.color');
        background: dt('pdfeditor.field.background');
        border: 1px solid dt('pdfeditor.field.border.color');
        border-radius: dt('pdfeditor.field.border.radius');
        font: inherit;
        accent-color: dt('pdfeditor.selection.color');
        color-scheme: light;
        transition:
            background 0.15s,
            border-color 0.15s;
    }

    .p-pdfeditor-field:focus-visible {
        outline: none;
        background: dt('pdfeditor.field.focus.background');
        border-color: dt('pdfeditor.field.focus.border.color');
        box-shadow: 0 0 0 1px dt('pdfeditor.field.focus.border.color');
    }

    .p-pdfeditor-field:disabled {
        opacity: 0.7;
    }

    textarea.p-pdfeditor-field {
        resize: none;
        padding: 2px;
    }

    .p-pdfeditor-text-editor {
        position: absolute;
        box-sizing: border-box;
        margin: 0;
        overflow: hidden;
        resize: none;
        background: dt('pdfeditor.editor.background');
        border: 1px solid dt('pdfeditor.editor.border.color');
        outline: none;
        caret-color: dt('pdfeditor.editor.color');
        line-height: 1.2;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
    }

    .p-pdfeditor-placeholder {
        display: flex;
        flex: 1;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: dt('pdfeditor.placeholder.gap');
        min-height: 8rem;
        color: dt('pdfeditor.placeholder.color');
    }

    .p-pdfeditor-placeholder-icon {
        font-size: 2.5rem;
    }
`;
