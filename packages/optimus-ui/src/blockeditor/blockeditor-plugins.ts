import {
    baseKeymap,
    chainCommands,
    Decoration,
    DecorationSet,
    exitCode,
    InputRule,
    inputRules,
    keymap,
    liftListItem,
    newlineInCode,
    Plugin,
    PluginKey,
    redo,
    setBlockType,
    sinkListItem,
    splitListItem,
    undo,
    wrapInList,
    wrappingInputRule,
    textblockTypeInputRule
} from '@openng/optimus-ui/editorengine';
import type { Command, EditorView, MarkType, Node as EditorNode, NodeView, Schema } from '@openng/optimus-ui/editorengine';
import { isSafeLinkHref } from '@openng/optimus-ui/texteditor';
import { blockKindCommand, chain, insertBlock, moveBlockBy, toggleMarkNamed } from './blockeditor-commands';

/* ---- slash typeahead ----------------------------------------------------------------------- */

/** What the slash menu is anchored to: the `/` the user typed and the text after it. */
export interface SlashMatch {
    /** Position of the `/` in the document. */
    from: number;
    /** Position of the cursor, the end of what was typed. */
    to: number;
    /** What was typed after the `/`. */
    query: string;
    /** Where the `/` is on the screen. */
    rect: { left: number; right: number; top: number; bottom: number };
}

interface SlashState {
    active: boolean;
    from: number;
    query: string;
    dismissedAt: number | null;
}

export interface SlashOptions {
    /** Whether the menu can open. */
    enabled: () => boolean;
    /** Told when the match changes, and with `null` when there is none. */
    onChange: (match: SlashMatch | null) => void;
    /** Lets the open menu take Enter, Tab, Escape and the arrows before the editor does. */
    onKeyDown: (event: KeyboardEvent) => boolean;
}

const INACTIVE: SlashState = { active: false, from: 0, query: '', dismissedAt: null };

export const slashPluginKey = new PluginKey<SlashState>('blockeditorSlash');

/** The `/` before the cursor that opens the menu: at the start of a block, or after a space, with no space between it and the cursor. */
function detectSlash(text: string): { start: number; query: string } | null {
    for (let index = text.length - 1; index >= 0; index--) {
        const character = text[index];

        if (/\s/.test(character)) return null;

        if (character !== '/') continue;

        if (index > 0 && !/\s/.test(text[index - 1])) return null;

        return { start: index, query: text.slice(index + 1) };
    }

    return null;
}

export function slashPlugin(options: SlashOptions): Plugin<SlashState> {
    return new Plugin<SlashState>({
        key: slashPluginKey,
        state: {
            init: () => INACTIVE,
            apply: (tr, previous, _old, state) => {
                if (!options.enabled()) return INACTIVE;

                // An Escape outlives the transaction that made it: the menu does not open again on the next letter.
                const dismissedAt = tr.getMeta(slashPluginKey) === 'dismiss' ? (previous.active ? previous.from : previous.dismissedAt) : previous.dismissedAt != null ? tr.mapping.map(previous.dismissedAt) : null;
                const { selection } = state;

                if (!selection.empty) return { ...INACTIVE, dismissedAt };

                const { $from } = selection;

                if ($from.parent.type.spec['code'] || !$from.parent.isTextblock) return INACTIVE;

                const match = detectSlash($from.parent.textBetween(0, $from.parentOffset, undefined, '￼'));

                if (!match) return INACTIVE;

                const from = $from.start() + match.start;

                if (dismissedAt === from) return { ...INACTIVE, dismissedAt };

                return { active: true, from, query: match.query, dismissedAt: null };
            }
        },
        props: {
            handleKeyDown: (view, event) => {
                const state = slashPluginKey.getState(view.state);

                return state?.active ? options.onKeyDown(event) : false;
            }
        },
        view: (view) => {
            let last = '';

            const report = () => {
                const state = slashPluginKey.getState(view.state) ?? INACTIVE;
                const key = state.active ? `${state.from}:${state.query}` : '';

                if (key === last) return;

                last = key;

                if (!state.active) return options.onChange(null);

                const rect = view.coordsAtPos(state.from);

                options.onChange({ from: state.from, to: view.state.selection.from, query: state.query, rect });
            };

            report();

            return { update: report };
        }
    });
}

/** Closes the slash menu and leaves what was typed. */
export function dismissSlash(view: EditorView): void {
    view.dispatch(view.state.tr.setMeta(slashPluginKey, 'dismiss'));
}

/* ---- placeholder --------------------------------------------------------------------------- */

export const placeholderPluginKey = new PluginKey('blockeditorPlaceholder');

/** The text shown in the empty block with the cursor, and in the only block of an empty document. A decoration: the text is not in the document. */
export function placeholderPlugin(text: () => string): Plugin {
    return new Plugin({
        key: placeholderPluginKey,
        props: {
            decorations: (state) => {
                const { doc, selection } = state;
                const label = text();

                if (!label || !selection.empty) return null;

                const decorations: Decoration[] = [];
                const only = doc.childCount === 1 && doc.firstChild!.isTextblock && doc.firstChild!.content.size === 0;

                doc.descendants((node, pos) => {
                    if (!node.isTextblock) return true;

                    if (node.content.size === 0 && !node.type.spec['code'] && (only || (selection.$from.depth > 0 && selection.$from.before() === pos))) {
                        decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: 'p-blockeditor-placeholder', 'data-placeholder': label }));
                    }

                    return false;
                });

                return decorations.length ? DecorationSet.create(doc, decorations) : null;
            }
        }
    });
}

/* ---- to-do item ---------------------------------------------------------------------------- */

/** A to-do item with a check box that is not part of the value: `toDOM` writes the markup a stored document has, this one makes it live. */
export class TaskItemView implements NodeView {
    readonly dom: HTMLLIElement;

    readonly contentDOM: HTMLElement;

    private readonly checkbox: HTMLInputElement;

    constructor(
        private node: EditorNode,
        private readonly view: EditorView,
        private readonly getPos: () => number | undefined
    ) {
        const document = view.dom.ownerDocument;
        const label = document.createElement('label');

        this.dom = document.createElement('li');
        this.dom.setAttribute('data-type', 'taskItem');
        this.dom.setAttribute('data-checked', String(!!node.attrs['checked']));

        label.contentEditable = 'false';

        this.checkbox = document.createElement('input');
        this.checkbox.type = 'checkbox';
        this.checkbox.checked = !!node.attrs['checked'];
        this.checkbox.addEventListener('mousedown', (event) => event.preventDefault());
        this.checkbox.addEventListener('change', () => this.toggle());

        label.append(this.checkbox, document.createElement('span'));
        this.contentDOM = document.createElement('div');
        this.dom.append(label, this.contentDOM);
    }

    update(node: EditorNode): boolean {
        if (node.type !== this.node.type) return false;

        this.node = node;
        this.checkbox.checked = !!node.attrs['checked'];
        this.dom.setAttribute('data-checked', String(!!node.attrs['checked']));

        return true;
    }

    stopEvent(event: Event): boolean {
        return event.target === this.checkbox;
    }

    ignoreMutation(mutation: MutationRecord): boolean {
        return !this.contentDOM.contains(mutation.target);
    }

    private toggle(): void {
        const pos = this.getPos();

        if (pos == null || !this.view.editable) {
            this.checkbox.checked = !!this.node.attrs['checked'];

            return;
        }

        this.view.dispatch(this.view.state.tr.setNodeMarkup(pos, undefined, { ...this.node.attrs, checked: !this.node.attrs['checked'] }));
    }
}

/* ---- keys ---------------------------------------------------------------------------------- */

function liftEmptyListItem(schema: Schema): Command {
    return (state, dispatch, view) => {
        const { $from, empty } = state.selection;

        if (!empty || $from.parentOffset > 0 || $from.parent.content.size > 0) return false;

        return chainCommands(liftListItem(schema.nodes['listItem']), liftListItem(schema.nodes['taskItem']))(state, dispatch, view);
    };
}

/** Backspace at the start of a heading or a code block makes it a paragraph, as it does in every block editor. */
function unsetBlockAtStart(schema: Schema): Command {
    return (state, dispatch, view) => {
        const { $from, empty } = state.selection;
        const type = $from.parent.type;

        if (!empty || $from.parentOffset > 0 || (type !== schema.nodes['heading'] && type !== schema.nodes['codeBlock'])) return false;

        return setBlockType(schema.nodes['paragraph'])(state, dispatch, view);
    };
}

const hardBreak = (schema: Schema): Command => {
    return (state, dispatch) => {
        const type = schema.nodes['hardBreak'];

        if (!type) return false;

        dispatch?.(state.tr.replaceSelectionWith(type.create()).scrollIntoView());

        return true;
    };
};

export interface KeyOptions {
    /** Opens the field of the link, for `Mod-k`. */
    onLink: () => void;
}

export function blockKeymap(schema: Schema, options: KeyOptions): Plugin[] {
    const { listItem, taskItem } = schema.nodes;
    const split = chainCommands(splitListItem(listItem), splitListItem(taskItem));
    const sink = chainCommands(sinkListItem(listItem), sinkListItem(taskItem));
    const lift = chainCommands(liftListItem(listItem), liftListItem(taskItem));
    const kind = (id: string): Command => blockKindCommand(schema, id) ?? (() => false);
    const bindings: Record<string, Command> = {
        'Mod-z': undo,
        'Shift-Mod-z': redo,
        'Mod-y': redo,
        'Mod-b': toggleMarkNamed(schema, 'bold'),
        'Mod-i': toggleMarkNamed(schema, 'italic'),
        'Mod-u': toggleMarkNamed(schema, 'underline'),
        'Mod-e': toggleMarkNamed(schema, 'code'),
        'Shift-Mod-s': toggleMarkNamed(schema, 'strike'),
        'Mod-k': (state) => {
            if (state.selection.empty) return false;

            options.onLink();

            return true;
        },
        Enter: split,
        'Shift-Enter': chainCommands(newlineInCode, hardBreak(schema)),
        'Mod-Enter': chainCommands(exitCode, hardBreak(schema)),
        Backspace: chainCommands(liftEmptyListItem(schema), unsetBlockAtStart(schema)),
        Tab: sink,
        'Shift-Tab': lift,
        'Alt-ArrowUp': moveBlockBy(-1),
        'Alt-ArrowDown': moveBlockBy(1),
        'Mod-Alt-0': kind('paragraph'),
        'Mod-Alt-1': kind('heading1'),
        'Mod-Alt-2': kind('heading2'),
        'Mod-Alt-3': kind('heading3'),
        'Shift-Mod-7': kind('taskList'),
        'Shift-Mod-8': kind('bulletList'),
        'Shift-Mod-9': kind('orderedList'),
        'Shift-Mod-b': kind('blockquote'),
        'Mod-Alt-c': kind('codeBlock')
    };

    return [keymap(bindings), keymap(baseKeymap)];
}

/* ---- markdown shortcuts -------------------------------------------------------------------- */

function markRule(pattern: RegExp, type: MarkType | undefined, prefix: (match: RegExpMatchArray) => number = () => 0): InputRule[] {
    if (!type) return [];

    return [
        new InputRule(pattern, (state, match, start, end) => {
            const text = match[match.length - 1];

            if (!text) return null;

            const tr = state.tr;
            const open = start + prefix(match);
            const from = start + match[0].lastIndexOf(text);
            const to = from + text.length;

            if (to < end) tr.delete(to, end);

            if (from > open) tr.delete(open, from);

            tr.addMark(open, open + text.length, type.create());
            // Without this the mark stays on, and the character typed after the closing mark would carry it.
            tr.removeStoredMark(type);

            return tr;
        })
    ];
}

/** Text that makes a block when it is typed at the start of one: `# `, `- `, `1. `, `[ ] `, `> `, three backticks, `---`. Text between marks makes marks. */
export function markdownRules(schema: Schema): Plugin {
    const { heading, blockquote, bulletList, orderedList, taskList, codeBlock, horizontalRule } = schema.nodes;
    const rules: InputRule[] = [
        textblockTypeInputRule(/^(#{1,3})\s$/, heading, (match) => ({ level: match[1].length })),
        wrappingInputRule(/^\s*>\s$/, blockquote),
        wrappingInputRule(/^\s*([-+*])\s$/, bulletList),
        wrappingInputRule(
            /^(\d+)\.\s$/,
            orderedList,
            (match) => ({ start: Number(match[1]) }),
            (match, node) => node.childCount + node.attrs['start'] === Number(match[1])
        ),
        new InputRule(/^\s*\[([ xX]?)\]\s$/, (state, match, start, end) => {
            const tr = chain(state, (s, d) => (d?.(s.tr.delete(start, end)), true), wrapInList(taskList));

            if (!tr) return null;

            // The item is two levels above the text: the paragraph, then the item, then the list.
            if (match[1].toLowerCase() === 'x') tr.setNodeMarkup(start - 2, undefined, { checked: true });

            return tr;
        }),
        textblockTypeInputRule(/^```([a-z]*)?\s$/, codeBlock, (match) => ({ language: match[1] || null })),
        new InputRule(/^(?:---|___|\*\*\*)\s$/, (state, _match, start, end) => chain(state, (s, d) => (d?.(s.tr.delete(start, end)), true), insertBlock(horizontalRule.create()))),
        ...markRule(/(?:\*\*)([^*]+)(?:\*\*)$/, schema.marks['bold']),
        ...markRule(/(?:__)([^_]+)(?:__)$/, schema.marks['bold']),
        ...markRule(/(^|[^*])\*([^*]+)\*$/, schema.marks['italic'], (match) => match[1].length),
        ...markRule(/(^|[^_])_([^_]+)_$/, schema.marks['italic'], (match) => match[1].length),
        ...markRule(/(?:~~)([^~]+)(?:~~)$/, schema.marks['strike']),
        ...markRule(/(?:`)([^`]+)(?:`)$/, schema.marks['code'])
    ];

    // An address typed and followed by a space becomes a link.
    const link = schema.marks['link'];

    if (link) {
        rules.push(
            new InputRule(/(?:^|\s)((?:https?:\/\/|mailto:)[^\s]+)\s$/, (state, match, start, end) => {
                const href = match[1];

                if (!isSafeLinkHref(href)) return null;

                const from = start + match[0].indexOf(href);
                const to = from + href.length;

                return state.tr.addMark(from, to, link.create({ href })).insertText(' ', end).removeStoredMark(link);
            })
        );
    }

    return inputRules({ rules });
}
