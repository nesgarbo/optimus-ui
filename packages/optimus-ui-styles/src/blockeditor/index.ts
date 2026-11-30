export const style = /*css*/ `
    .p-blockeditor {
        position: relative;
        display: block;
        background: dt('blockeditor.background');
        color: dt('blockeditor.color');
        border: 1px solid dt('blockeditor.border.color');
        border-radius: dt('blockeditor.border.radius');
        box-shadow: dt('blockeditor.shadow');
        transition: border-color dt('blockeditor.transition.duration'), outline-color dt('blockeditor.transition.duration'), box-shadow dt('blockeditor.transition.duration');
    }

    .p-blockeditor:not(.p-disabled):not(.p-blockeditor-readonly):hover {
        border-color: dt('blockeditor.hover.border.color');
    }

    .p-blockeditor-focused,
    .p-blockeditor:not(.p-disabled):not(.p-blockeditor-readonly).p-blockeditor-focused:hover {
        border-color: dt('blockeditor.focus.border.color');
        outline: dt('blockeditor.focus.ring.width') dt('blockeditor.focus.ring.style') dt('blockeditor.focus.ring.color');
        outline-offset: dt('blockeditor.focus.ring.offset');
        box-shadow: dt('blockeditor.focus.ring.shadow');
    }

    .p-blockeditor-invalid,
    .p-blockeditor-invalid:not(.p-disabled):not(.p-blockeditor-readonly):hover {
        border-color: dt('blockeditor.invalid.border.color');
    }

    .p-blockeditor.p-disabled {
        opacity: dt('blockeditor.disabled.opacity');
        pointer-events: none;
    }

    .p-blockeditor-content {
        min-height: dt('blockeditor.min.height');
        padding: dt('blockeditor.padding');
        padding-inline-start: calc(dt('blockeditor.padding') + dt('blockeditor.gutter'));
        display: flex;
        flex-direction: column;
    }

    .p-blockeditor-editable {
        flex: 1 1 auto;
        min-height: inherit;
        outline: 0 none;
        line-height: dt('blockeditor.content.line.height');
        overflow-wrap: anywhere;
        caret-color: dt('blockeditor.color');
    }

    .p-blockeditor-editable p,
    .p-blockeditor-editable h1,
    .p-blockeditor-editable h2,
    .p-blockeditor-editable h3,
    .p-blockeditor-editable blockquote,
    .p-blockeditor-editable pre {
        margin: 0;
    }

    .p-blockeditor-editable > * + * {
        margin-top: dt('blockeditor.content.gap');
    }

    .p-blockeditor-placeholder::before {
        content: attr(data-placeholder);
        float: inline-start;
        height: 0;
        pointer-events: none;
        color: dt('blockeditor.placeholder.color');
    }

    .p-blockeditor-editable h1,
    .p-blockeditor-editable h2,
    .p-blockeditor-editable h3 {
        color: dt('blockeditor.heading.color');
        font-weight: dt('blockeditor.heading.font.weight');
        line-height: dt('blockeditor.heading.line.height');
    }

    .p-blockeditor-editable > h1,
    .p-blockeditor-editable > h2,
    .p-blockeditor-editable > h3 {
        margin-top: dt('blockeditor.heading.margin.top');
    }

    .p-blockeditor-editable > :first-child {
        margin-top: 0;
    }

    .p-blockeditor-editable h1 {
        font-size: dt('blockeditor.heading.font.size.h1');
    }

    .p-blockeditor-editable h2 {
        font-size: dt('blockeditor.heading.font.size.h2');
    }

    .p-blockeditor-editable h3 {
        font-size: dt('blockeditor.heading.font.size.h3');
    }

    .p-blockeditor-editable ul,
    .p-blockeditor-editable ol {
        padding-inline-start: dt('blockeditor.list.indent');
        margin: 0;
    }

    .p-blockeditor-editable ul {
        list-style: disc;
    }

    .p-blockeditor-editable ol {
        list-style: decimal;
    }

    .p-blockeditor-editable li > * + * {
        margin-top: dt('blockeditor.list.gap');
    }

    .p-blockeditor-editable li + li {
        margin-top: dt('blockeditor.list.gap');
    }

    .p-blockeditor-editable li > p,
    .p-blockeditor-editable blockquote > p {
        margin: 0;
    }

    .p-blockeditor-editable li::marker {
        color: dt('blockeditor.item.description.color');
    }

    .p-blockeditor-editable ul[data-type='taskList'] {
        list-style: none;
        padding-inline-start: 0;
    }

    .p-blockeditor-editable ul[data-type='taskList'] li {
        display: flex;
        align-items: flex-start;
        gap: dt('blockeditor.task.gap');
    }

    .p-blockeditor-editable ul[data-type='taskList'] li > label {
        flex: none;
        display: inline-flex;
        height: calc(1em * dt('blockeditor.content.line.height'));
        align-items: center;
        user-select: none;
    }

    .p-blockeditor-editable ul[data-type='taskList'] li > label > span {
        display: none;
    }

    .p-blockeditor-editable ul[data-type='taskList'] li > div {
        flex: 1 1 auto;
        min-width: 0;
    }

    .p-blockeditor-editable ul[data-type='taskList'] li[data-checked='true'] > div {
        text-decoration: line-through;
        color: dt('blockeditor.task.done.color');
    }

    .p-blockeditor-editable ul[data-type='taskList'] input[type='checkbox'] {
        appearance: none;
        position: relative;
        flex: none;
        width: dt('blockeditor.task.size');
        height: dt('blockeditor.task.size');
        margin: 0;
        cursor: pointer;
        background: dt('blockeditor.task.background');
        border: 1px solid dt('blockeditor.task.border.color');
        border-radius: dt('blockeditor.task.border.radius');
        transition: background dt('blockeditor.transition.duration'), border-color dt('blockeditor.transition.duration');
    }

    .p-blockeditor-editable ul[data-type='taskList'] input[type='checkbox']:hover {
        border-color: dt('blockeditor.task.hover.border.color');
    }

    .p-blockeditor-editable ul[data-type='taskList'] input[type='checkbox']:checked {
        background: dt('blockeditor.task.checked.background');
        border-color: dt('blockeditor.task.checked.border.color');
    }

    .p-blockeditor-editable ul[data-type='taskList'] input[type='checkbox']::after {
        content: '';
        position: absolute;
        inset: 0;
        background: dt('blockeditor.task.checked.color');
        mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14' fill='none'%3E%3Cpath d='M11.5 3.75 5.4 10.25 2.5 7.4' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 70% no-repeat;
        opacity: 0;
    }

    .p-blockeditor-editable ul[data-type='taskList'] input[type='checkbox']:checked::after {
        opacity: 1;
    }

    .p-blockeditor-editable ul[data-type='taskList'] input[type='checkbox']:focus-visible {
        outline: dt('blockeditor.focus.ring.width') dt('blockeditor.focus.ring.style') dt('blockeditor.focus.ring.color');
        outline-offset: dt('blockeditor.focus.ring.offset');
    }

    .p-blockeditor-editable blockquote {
        padding-inline-start: dt('blockeditor.quote.indent');
        border-inline-start: dt('blockeditor.quote.border.width') solid dt('blockeditor.quote.border.color');
        color: dt('blockeditor.quote.color');
    }

    .p-blockeditor-editable code {
        padding: dt('blockeditor.code.padding');
        font-family: dt('blockeditor.code.font.family');
        font-size: 0.9em;
        color: dt('blockeditor.code.color');
        background: dt('blockeditor.code.background');
        border-radius: dt('blockeditor.code.border.radius');
    }

    .p-blockeditor-editable pre {
        padding: dt('blockeditor.code.block.padding');
        overflow-x: auto;
        color: dt('blockeditor.code.block.color');
        background: dt('blockeditor.code.block.background');
        border: 1px solid dt('blockeditor.code.block.border.color');
        border-radius: dt('blockeditor.code.block.border.radius');
        white-space: pre;
    }

    .p-blockeditor-editable pre code {
        padding: 0;
        background: none;
        border-radius: 0;
    }

    .p-blockeditor-editable hr {
        margin: dt('blockeditor.divider.margin') 0;
        border: 0;
        border-top: 1px solid dt('blockeditor.divider.border.color');
    }

    .p-blockeditor-editable a {
        color: dt('blockeditor.link.color');
        text-decoration: underline;
        text-underline-offset: 0.15em;
        cursor: pointer;
    }

    .p-blockeditor-editable a:hover {
        color: dt('blockeditor.link.hover.color');
    }

    .p-blockeditor-editable img {
        display: block;
        max-width: 100%;
        height: auto;
        border-radius: dt('blockeditor.image.border.radius');
    }

    .p-blockeditor-editable .ProseMirror-selectednode {
        outline: 2px solid dt('blockeditor.image.selected.outline.color');
        outline-offset: 2px;
    }

    .p-blockeditor-editable .ProseMirror-gapcursor {
        display: block;
        position: relative;
        height: 0;
        pointer-events: none;
    }

    .p-blockeditor-editable .ProseMirror-gapcursor::after {
        content: '';
        position: absolute;
        top: -1px;
        width: 1.25rem;
        border-top: 1px solid dt('blockeditor.color');
        animation: p-blockeditor-blink 1.1s steps(2, start) infinite;
    }

    .p-blockeditor-drop-cursor {
        background: dt('blockeditor.drop.color');
    }

    @keyframes p-blockeditor-blink {
        to {
            visibility: hidden;
        }
    }

    .p-blockeditor-editable ::selection {
        background: color-mix(in srgb, dt('blockeditor.focus.ring.color') 30%, transparent);
    }

    .p-blockeditor-bubble,
    .p-blockeditor-menu {
        position: absolute;
        z-index: 10;
        background: dt('blockeditor.overlay.background');
        color: dt('blockeditor.overlay.color');
        border: 1px solid dt('blockeditor.overlay.border.color');
        border-radius: dt('blockeditor.overlay.border.radius');
        box-shadow: dt('blockeditor.overlay.shadow');
    }

    .p-blockeditor-bubble {
        display: flex;
        align-items: center;
        gap: dt('blockeditor.bubble.gap');
        padding: dt('blockeditor.bubble.padding');
        transform: translate(-50%, -100%);
    }

    .p-blockeditor-bubble[data-placement='bottom'] {
        transform: translate(-50%, 0);
    }

    .p-blockeditor-bubble-button.p-button {
        flex: none;
    }

    .p-blockeditor-bubble-button-active.p-button {
        background: dt('blockeditor.item.active.background');
        color: dt('blockeditor.item.active.color');
    }

    .p-blockeditor-bubble-bold .p-button-label {
        font-weight: 700;
    }

    .p-blockeditor-bubble-italic .p-button-label {
        font-style: italic;
    }

    .p-blockeditor-bubble-underline .p-button-label {
        text-decoration: underline;
    }

    .p-blockeditor-bubble-strike .p-button-label {
        text-decoration: line-through;
    }

    .p-blockeditor-bubble .p-blockeditor-bubble-divider {
        align-self: stretch;
        margin: 0.25rem 0.125rem;
    }

    .p-blockeditor-link-input {
        width: 14rem;
    }

    .p-blockeditor-menu {
        display: flex;
        flex-direction: column;
        gap: dt('blockeditor.overlay.gap');
        width: dt('blockeditor.overlay.width');
        max-width: calc(100% - 1rem);
        max-height: dt('blockeditor.overlay.max.height');
        padding: dt('blockeditor.overlay.padding');
        overflow-y: auto;
        outline: 0 none;
    }

    .p-blockeditor-menu[role='menu'] {
        width: 12rem;
    }

    .p-blockeditor-menu-group {
        padding: dt('blockeditor.group.padding');
        font-size: 0.875rem;
        font-weight: dt('blockeditor.group.font.weight');
        color: dt('blockeditor.group.color');
        background: dt('blockeditor.group.background');
    }

    .p-blockeditor-menu-item {
        display: flex;
        align-items: center;
        gap: dt('blockeditor.item.gap');
        padding: dt('blockeditor.item.padding');
        color: dt('blockeditor.item.color');
        border-radius: dt('blockeditor.item.border.radius');
        cursor: pointer;
        user-select: none;
    }

    .p-blockeditor-menu-item-active {
        background: dt('blockeditor.item.hover.background');
        color: dt('blockeditor.item.focus.color');
    }

    .p-blockeditor-menu-icon {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: dt('blockeditor.icon.size');
        height: dt('blockeditor.icon.size');
        font-size: 0.875rem;
        font-weight: 600;
        color: dt('blockeditor.icon.color');
        background: dt('blockeditor.icon.background');
        border: 1px solid dt('blockeditor.icon.border.color');
        border-radius: dt('blockeditor.icon.border.radius');
    }

    .p-blockeditor-menu-item-active .p-blockeditor-menu-icon {
        color: dt('blockeditor.icon.focus.color');
    }

    .p-blockeditor-menu[role='menu'] .p-blockeditor-menu-icon {
        width: auto;
        height: auto;
        background: none;
        border: 0;
    }

    .p-blockeditor-menu-text {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        min-width: 0;
    }

    .p-blockeditor-menu-description {
        color: dt('blockeditor.item.description.color');
        font-size: 0.8125rem;
    }

    .p-blockeditor-menu-shortcut {
        flex: none;
        padding: 0 0.375rem;
        font-family: inherit;
        font-size: dt('blockeditor.shortcut.font.size');
        color: dt('blockeditor.shortcut.color');
        background: dt('blockeditor.shortcut.background');
        border-radius: dt('blockeditor.shortcut.border.radius');
    }

    .p-blockeditor-menu-empty {
        padding: dt('blockeditor.item.padding');
        color: dt('blockeditor.item.description.color');
    }

    .p-blockeditor-handles {
        position: absolute;
        inset-inline-start: calc(dt('blockeditor.padding') - 0.5rem);
        z-index: 5;
        display: flex;
        align-items: center;
        gap: dt('blockeditor.handle.gap');
        transform: translateY(-50%);
        color: dt('blockeditor.handle.color');
    }

    .p-blockeditor-handles .p-button {
        width: dt('blockeditor.handle.size');
        height: dt('blockeditor.handle.size');
        padding: 0;
        color: dt('blockeditor.handle.color');
    }

    .p-blockeditor-grip {
        cursor: grab;
        touch-action: none;
    }

    .p-blockeditor-grip:active {
        cursor: grabbing;
    }

    .p-blockeditor-grip-icon {
        fill: currentColor;
    }

    .p-blockeditor-drop {
        position: absolute;
        inset-inline: 0.5rem;
        z-index: 5;
        height: dt('blockeditor.drop.height');
        margin-top: -1px;
        border-radius: 1px;
        pointer-events: none;
        background: dt('blockeditor.drop.color');
    }

    @media (prefers-reduced-motion: reduce) {
        .p-blockeditor,
        .p-blockeditor * {
            animation: none !important;
            transition: none !important;
        }
    }
`;
