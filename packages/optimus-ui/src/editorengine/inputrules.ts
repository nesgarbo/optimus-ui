import type { Attrs, Node } from './model';
import type { NodeType } from './schema';
import { Plugin, Selection, TextSelection } from './state';
import type { Command, EditorState, Transaction } from './state';
import { canJoin, findWrapping } from './transform';
import type { EditorView } from './view';

type RuleHandler = (state: EditorState, match: RegExpMatchArray, start: number, end: number) => Transaction | null;

/**
 * What a rule leaves behind for `undoInputRule`.
 */
interface Undoable {
    /**
     * The document as it was before the rule ran.
     */
    before: Node;
    from: number;
    to: number;
    text: string;
}

/**
 * Options of an input rule.
 *
 * @group Interface
 */
export interface InputRuleOptions {
    /**
     * Whether Backspace right after the rule fired undoes it, restoring what was typed. On by default.
     */
    undoable?: boolean;
    /**
     * Whether the rule applies inside code blocks. `'only'` restricts it to them. Off by default.
     */
    inCode?: boolean | 'only';
    /**
     * Whether the rule applies where a code mark is active. On by default.
     */
    inCodeMark?: boolean;
}

function stringHandler(string: string): RuleHandler {
    return (state, match, start, end) => {
        let insert = string;

        if (match[1]) {
            const offset = match[0].lastIndexOf(match[1]);

            insert += match[0].slice(offset + match[1].length);
            start += offset;

            const cutOff = start - end;

            if (cutOff > 0) {
                insert = match[0].slice(offset - cutOff, offset) + insert;
                start = end;
            }
        }

        return state.tr.insertText(insert, start, end);
    };
}

/**
 * An input rule is a regular expression describing a piece of text that, when typed, causes
 * something to happen: two dashes becoming an em dash, `> ` wrapping a paragraph in a blockquote.
 *
 * The rule applies when the text typed, together with the text directly before the cursor, matches
 * `match` - which should end with `$`. The handler is either a string, replacing the matched text (or
 * the first matched group) with it, or a function that gets the state, the match and the range of the
 * matched text and returns a transaction, or null when it does not apply.
 *
 * @group Interface
 */
export class InputRule {
    readonly handler: RuleHandler;

    readonly undoable: boolean;

    readonly inCode: boolean | 'only';

    readonly inCodeMark: boolean;

    constructor(
        readonly match: RegExp,
        handler: string | RuleHandler,
        options: InputRuleOptions = {}
    ) {
        this.handler = typeof handler === 'string' ? stringHandler(handler) : handler;
        this.undoable = options.undoable !== false;
        this.inCode = options.inCode || false;
        this.inCodeMark = options.inCodeMark !== false;
    }
}

const MAX_MATCH = 500;

function hasCodeMark(marks: readonly { type: { spec: { code?: boolean } } }[]): boolean {
    return marks.some((mark) => mark.type.spec.code);
}

function run(view: EditorView, from: number, to: number, text: string, rules: readonly InputRule[], plugin: Plugin<Undoable | null>): boolean {
    if (view.composing) return false;

    const state = view.state;
    const $from = state.doc.resolve(from);
    const textBefore = $from.parent.textBetween(Math.max(0, $from.parentOffset - MAX_MATCH), $from.parentOffset, undefined, '￼') + text;

    for (const rule of rules) {
        if (!rule.inCodeMark && hasCodeMark($from.marks())) continue;

        if (($from.parent.type.spec as { code?: boolean }).code) {
            if (!rule.inCode) continue;
        } else if (rule.inCode === 'only') {
            continue;
        }

        const match = rule.match.exec(textBefore);

        if (!match || match[0].length < text.length) continue;

        const startPos = from - (match[0].length - text.length);

        if (!rule.inCodeMark) {
            let marked = false;

            state.doc.nodesBetween(startPos, $from.pos, (node) => {
                if (node.isInline && hasCodeMark(node.marks)) marked = true;
            });

            if (marked) continue;
        }

        const tr = rule.handler(state, match, startPos, to);

        if (!tr) continue;

        if (rule.undoable) tr.setMeta(plugin, { before: state.doc, from, to, text } satisfies Undoable);

        view.dispatch(tr);

        return true;
    }

    return false;
}

/**
 * Creates an input rules plugin. Text input that matches one of the rules triggers its action.
 *
 * The plugin remembers the last rule that fired, until the next change or selection move, so that
 * `undoInputRule` can take it back.
 *
 * @group Function
 */
export function inputRules({ rules }: { rules: readonly InputRule[] }): Plugin {
    const plugin: Plugin<Undoable | null> = new Plugin<Undoable | null>({
        state: {
            init: () => null,
            apply: (tr, prev) => {
                const stored = tr.getMeta(plugin) as Undoable | undefined;

                if (stored) return stored;

                return tr.selectionSet || tr.docChanged ? null : prev;
            }
        },
        props: {
            handleTextInput: (view, from, to, text) => run(view, from, to, text, rules, plugin),
            handleDOMEvents: {
                compositionend: (view) => {
                    setTimeout(() => {
                        const selection = view.state.selection;
                        const $cursor = selection instanceof TextSelection ? selection.$cursor : null;

                        if ($cursor) run(view, $cursor.pos, $cursor.pos, '', rules, plugin);
                    });
                }
            }
        },
        isInputRules: true
    });

    return plugin;
}

/**
 * A command that undoes an input rule, if applying such a rule was the last thing the user did.
 *
 * @group Command
 */
export const undoInputRule: Command = (state, dispatch) => {
    for (const plugin of state.plugins) {
        const undoable = plugin.spec['isInputRules'] ? (plugin.getState(state) as Undoable | null | undefined) : null;

        if (!undoable) continue;

        if (dispatch) {
            const tr = state.tr;

            tr.replaceDoc(undoable.before);

            if (undoable.text) {
                const marks = tr.doc.resolve(undoable.from).marks();

                tr.replaceWith(undoable.from, undoable.to, state.schema.text(undoable.text, marks));
            } else {
                tr.delete(undoable.from, undoable.to);
            }

            const cursor = Math.min(undoable.from + undoable.text.length, tr.doc.content.size);

            tr.setSelection(Selection.near(tr.doc.resolve(cursor), -1));
            dispatch(tr);
        }

        return true;
    }

    return false;
};

/**
 * Converts double dashes to an em dash.
 *
 * @group Variable
 */
export const emDash = new InputRule(/--$/, '—', { inCodeMark: false });

/**
 * Converts three dots to an ellipsis character.
 *
 * @group Variable
 */
export const ellipsis = new InputRule(/\.\.\.$/, '…', { inCodeMark: false });

/**
 * Smart opening double quotes.
 *
 * @group Variable
 */
export const openDoubleQuote = new InputRule(/(?:^|[\s{[(<'"‘“])(")$/, '“', { inCodeMark: false });

/**
 * Smart closing double quotes.
 *
 * @group Variable
 */
export const closeDoubleQuote = new InputRule(/"$/, '”', { inCodeMark: false });

/**
 * Smart opening single quotes.
 *
 * @group Variable
 */
export const openSingleQuote = new InputRule(/(?:^|[\s{[(<'"‘“])(')$/, '‘', { inCodeMark: false });

/**
 * Smart closing single quotes.
 *
 * @group Variable
 */
export const closeSingleQuote = new InputRule(/'$/, '’', { inCodeMark: false });

/**
 * The four smart-quote rules.
 *
 * @group Variable
 */
export const smartQuotes: readonly InputRule[] = [openDoubleQuote, closeDoubleQuote, openSingleQuote, closeSingleQuote];

/**
 * An input rule that wraps a textblock when a given string is typed. The expression usually starts
 * with `^` so that it only matches at the start of a textblock. Attributes of the wrapper are given
 * directly or computed from the match. When the node before the new wrapper has the same type the two
 * are joined, unless `joinPredicate` says otherwise.
 *
 * @group Function
 */
export function wrappingInputRule(regexp: RegExp, nodeType: NodeType, getAttrs: Attrs | null | ((matches: RegExpMatchArray) => Attrs | null) = null, joinPredicate?: (match: RegExpMatchArray, node: Node) => boolean): InputRule {
    return new InputRule(regexp, (state, match, start, end) => {
        const attrs = getAttrs instanceof Function ? getAttrs(match) : getAttrs;
        const tr = state.tr.delete(start, end);
        const $start = tr.doc.resolve(start);
        const range = $start.blockRange();
        const wrapping = range && findWrapping(range, nodeType, attrs);

        if (!range || !wrapping) return null;

        tr.wrap(range, wrapping);

        const before = tr.doc.resolve(start - 1).nodeBefore;

        if (before && before.type === nodeType && canJoin(tr.doc, start - 1) && (!joinPredicate || joinPredicate(match, before))) tr.join(start - 1);

        return tr;
    });
}

/**
 * An input rule that changes the type of a textblock when the matched text is typed into it. The
 * expression usually starts with `^`. Attributes are given directly or computed from the match.
 *
 * @group Function
 */
export function textblockTypeInputRule(regexp: RegExp, nodeType: NodeType, getAttrs: Attrs | null | ((match: RegExpMatchArray) => Attrs | null) = null): InputRule {
    return new InputRule(regexp, (state, match, start, end) => {
        const $start = state.doc.resolve(start);
        const attrs = getAttrs instanceof Function ? getAttrs(match) : getAttrs;

        if (!$start.node(-1).canReplaceWith($start.index(-1), $start.indexAfter(-1), nodeType)) return null;

        return state.tr.delete(start, end).setBlockType(start, start, nodeType, attrs);
    });
}
