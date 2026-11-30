import type { BlockEditorDesignTokens, BlockEditorTokenSections } from '@openng/optimus-ui-themes/types/blockeditor';

export const root: BlockEditorTokenSections.Root = {
    background: '{form.field.background}',
    color: '{form.field.color}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    borderRadius: '{form.field.border.radius}',
    shadow: '{form.field.shadow}',
    disabledOpacity: '0.6',
    minHeight: '12rem',
    padding: '1rem',
    gutter: '3.25rem',
    transitionDuration: '{form.field.transition.duration}'
};

export const focus: BlockEditorTokenSections.Focus = {
    borderColor: '{form.field.focus.border.color}',
    ringWidth: '{form.field.focus.ring.width}',
    ringStyle: '{form.field.focus.ring.style}',
    ringColor: '{form.field.focus.ring.color}',
    ringOffset: '{form.field.focus.ring.offset}',
    ringShadow: '{form.field.focus.ring.shadow}'
};

export const invalid: BlockEditorTokenSections.Invalid = {
    borderColor: '{form.field.invalid.border.color}'
};

export const placeholder: BlockEditorTokenSections.Placeholder = {
    color: '{form.field.placeholder.color}'
};

export const content: BlockEditorTokenSections.Content = {
    lineHeight: '1.65',
    gap: '0.5rem'
};

export const heading: BlockEditorTokenSections.Heading = {
    color: '{text.color}',
    fontWeight: '600',
    lineHeight: '1.3',
    marginTop: '1.25rem',
    fontSizeH1: '2rem',
    fontSizeH2: '1.5rem',
    fontSizeH3: '1.25rem'
};

export const list: BlockEditorTokenSections.List = {
    indent: '1.5rem',
    gap: '0.125rem'
};

export const quote: BlockEditorTokenSections.Quote = {
    borderColor: '{content.border.color}',
    borderWidth: '3px',
    color: '{text.muted.color}',
    indent: '1rem'
};

export const code: BlockEditorTokenSections.Code = {
    background: '{content.hover.background}',
    color: '{text.color}',
    borderRadius: '{border.radius.sm}',
    padding: '0.125rem 0.375rem',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
};

export const codeBlock: BlockEditorTokenSections.CodeBlock = {
    background: '{content.hover.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{border.radius.md}',
    padding: '0.75rem 1rem'
};

export const link: BlockEditorTokenSections.Link = {
    color: '{primary.color}',
    hoverColor: '{primary.hover.color}'
};

export const divider: BlockEditorTokenSections.Divider = {
    borderColor: '{content.border.color}',
    margin: '1.25rem'
};

export const task: BlockEditorTokenSections.Task = {
    size: '1.25rem',
    gap: '0.625rem',
    borderRadius: '{border.radius.sm}',
    background: '{form.field.background}',
    borderColor: '{form.field.border.color}',
    hoverBorderColor: '{form.field.hover.border.color}',
    checkedBackground: '{primary.color}',
    checkedBorderColor: '{primary.color}',
    checkedColor: '{primary.contrast.color}',
    doneColor: '{text.muted.color}'
};

export const image: BlockEditorTokenSections.Image = {
    borderRadius: '{border.radius.md}',
    selectedOutlineColor: '{primary.color}'
};

export const overlay: BlockEditorTokenSections.Overlay = {
    background: '{overlay.popover.background}',
    borderColor: '{overlay.popover.border.color}',
    color: '{overlay.popover.color}',
    borderRadius: '{overlay.popover.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '{navigation.list.padding}',
    gap: '{navigation.list.gap}',
    width: '20rem',
    maxHeight: '20rem'
};

export const item: BlockEditorTokenSections.Item = {
    hoverBackground: '{navigation.item.focus.background}',
    activeBackground: '{highlight.background}',
    activeColor: '{highlight.color}',
    padding: '{navigation.item.padding}',
    borderRadius: '{navigation.item.border.radius}',
    gap: '{navigation.item.gap}',
    color: '{navigation.item.color}',
    focusColor: '{navigation.item.focus.color}',
    descriptionColor: '{text.muted.color}'
};

export const group: BlockEditorTokenSections.Group = {
    padding: '{navigation.submenu.label.padding}',
    fontWeight: '{navigation.submenu.label.font.weight}',
    color: '{navigation.submenu.label.color}',
    background: '{navigation.submenu.label.background}'
};

export const shortcut: BlockEditorTokenSections.Shortcut = {
    color: '{text.muted.color}',
    background: '{content.hover.background}',
    borderRadius: '{border.radius.sm}',
    fontSize: '0.75rem'
};

export const icon: BlockEditorTokenSections.Icon = {
    size: '2.25rem',
    color: '{text.muted.color}',
    focusColor: '{navigation.item.icon.focus.color}',
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '{border.radius.md}'
};

export const bubble: BlockEditorTokenSections.Bubble = {
    gap: '0.125rem',
    padding: '0.25rem'
};

export const handle: BlockEditorTokenSections.Handle = {
    size: '1.5rem',
    gap: '0.125rem',
    color: '{text.muted.color}'
};

export const drop: BlockEditorTokenSections.Drop = {
    color: '{primary.color}',
    height: '2px'
};

export default {
    root,
    focus,
    invalid,
    placeholder,
    content,
    heading,
    list,
    quote,
    code,
    codeBlock,
    link,
    divider,
    task,
    image,
    overlay,
    item,
    group,
    shortcut,
    icon,
    bubble,
    handle,
    drop
} satisfies BlockEditorDesignTokens;
