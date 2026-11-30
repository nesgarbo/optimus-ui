import { Fragment, Mark } from './model';
import type { Node } from './model';
import { Schema } from './schema';
import { EditorState, NodeSelection, TextSelection } from './state';
import type { Command, Plugin, Selection } from './state';
import {
    autoJoin,
    chainCommands,
    createParagraphNear,
    deleteSelection,
    exitCode,
    joinBackward,
    joinDown,
    joinForward,
    joinUp,
    lift,
    liftEmptyBlock,
    newlineInCode,
    selectAll,
    selectNodeBackward,
    selectNodeForward,
    selectParentNode,
    selectTextblockEnd,
    selectTextblockStart,
    setBlockType,
    splitBlock,
    splitBlockKeepMarks,
    toggleMark,
    wrapIn
} from './commands';
import { liftListItem, sinkListItem, splitListItem, splitListItemKeepMarks, wrapInList } from './schemalist';

/**
 * A schema shaped like the editor's own, for the command tests: paragraphs, headings, quotes, three
 * kinds of list, code blocks, rules and the usual marks.
 */
export const testSchema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { content: 'inline*', group: 'block', toDOM: () => ['p', 0] },
        heading: { content: 'inline*', group: 'block', attrs: { level: { default: 1 } }, defining: true, toDOM: (node) => [`h${node.attrs['level']}`, 0] },
        blockquote: { content: 'block+', group: 'block', defining: true, toDOM: () => ['blockquote', 0] },
        bulletList: { content: 'listItem+', group: 'block', toDOM: () => ['ul', 0] },
        orderedList: { content: 'listItem+', group: 'block', attrs: { order: { default: 1 } }, toDOM: () => ['ol', 0] },
        checkList: { content: 'checkListItem+', group: 'block', toDOM: () => ['ul', 0] },
        listItem: { content: 'paragraph block*', defining: true, toDOM: () => ['li', 0] },
        checkListItem: { content: 'paragraph block*', defining: true, attrs: { checked: { default: false } }, toDOM: () => ['li', 0] },
        codeBlock: { content: 'text*', group: 'block', code: true, marks: '', defining: true, toDOM: () => ['pre', ['code', 0]] },
        horizontalRule: { group: 'block', toDOM: () => ['hr'] },
        hardBreak: { inline: true, group: 'inline', selectable: false, toDOM: () => ['br'] },
        text: { group: 'inline' }
    },
    marks: {
        bold: { toDOM: () => ['strong', 0] },
        italic: { toDOM: () => ['em', 0] },
        code: { code: true, toDOM: () => ['code', 0] },
        link: { inclusive: false, attrs: { href: { default: '' } }, toDOM: (mark) => ['a', { href: mark.attrs['href'] }, 0] }
    }
});

export const { paragraph, heading, blockquote, bulletList, orderedList, checkList, listItem, checkListItem, codeBlock, horizontalRule, hardBreak } = testSchema.nodes;

export const bold = testSchema.marks['bold'];
export const italic = testSchema.marks['italic'];
export const link = testSchema.marks['link'];
export const codeMark = testSchema.marks['code'];

type Content = string | Node;

function inline(content: readonly Content[], marks?: readonly Mark[]): Node[] {
    return content.map((child) => (typeof child === 'string' ? testSchema.text(child, marks) : child));
}

export const doc = (...blocks: Node[]): Node => testSchema.topNodeType.create(null, blocks);
export const p = (...content: Content[]): Node => paragraph.create(null, inline(content));
export const h = (level: number, ...content: Content[]): Node => heading.create({ level }, inline(content));
export const bq = (...blocks: Node[]): Node => blockquote.create(null, blocks);
export const ul = (...items: Node[]): Node => bulletList.create(null, items);
export const ol = (...items: Node[]): Node => orderedList.create(null, items);
export const cl = (...items: Node[]): Node => checkList.create(null, items);
export const li = (...blocks: Node[]): Node => listItem.create(null, blocks);
export const cli = (...blocks: Node[]): Node => checkListItem.create(null, blocks);
export const code = (text: string): Node => codeBlock.create(null, text ? testSchema.text(text) : null);
export const hr = (): Node => horizontalRule.create();
export const br = (): Node => hardBreak.create();
export const b = (text: string): Node => testSchema.text(text, [bold.create()]);
export const i = (text: string): Node => testSchema.text(text, [italic.create()]);
export const a = (text: string, href = 'https://x.test'): Node => testSchema.text(text, [link.create({ href })]);

function stripMarkers(node: Node): Node {
    if (node.isText) return node;

    const children: Node[] = [];

    node.forEach((child) => {
        if (child.isText) {
            const text = child.text!.replace(/[|<>]/g, '');

            if (text) children.push(testSchema.text(text, child.marks));
        } else {
            children.push(stripMarkers(child));
        }
    });

    return node.copy(Fragment.fromArray(children));
}

/**
 * Builds an editor state from a document whose text carries cursor markers: one `|` is a cursor,
 * `<` and `>` an anchor and a head. The markers are removed and the selection set to where they were.
 */
export function stateOf(source: Node, plugins: readonly Plugin[] = []): EditorState {
    const markers: Array<{ pos: number; char: string }> = [];

    source.descendants((node, pos) => {
        if (!node.isText) return;

        for (let k = 0; k < node.text!.length; k++) {
            const char = node.text![k];

            if (char === '|' || char === '<' || char === '>') markers.push({ pos: pos + k, char });
        }
    });

    const clean = stripMarkers(source);
    // Each marker before a position shifts it back by one.
    const positions = markers.map((marker, index) => ({ pos: marker.pos - index, char: marker.char }));
    let selection: Selection | undefined;

    if (positions.length) {
        const anchor = positions.find((m) => m.char === '<' || m.char === '|')!.pos;
        const head = positions.find((m) => m.char === '>' || m.char === '|')?.pos ?? anchor;

        selection = TextSelection.create(clean, anchor, head);
    }

    return EditorState.create({ doc: clean, selection, plugins });
}

/**
 * Runs a command against a state. Reports whether it applied and the state it left, and checks that
 * calling it without `dispatch` answers the same.
 */
export function run(state: EditorState, command: Command): { applied: boolean; state: EditorState } {
    const probe = command(state);
    let next = state;
    const applied = command(state, (tr) => {
        next = next.apply(tr);
    });

    if (probe !== applied) throw new Error(`Probe answered ${probe}, dispatching answered ${applied}`);

    return { applied, state: next };
}

const SHORT_NAMES: Record<string, string> = { paragraph: 'p', blockquote: 'bq', bulletList: 'ul', orderedList: 'ol', checkList: 'cl', listItem: 'li', checkListItem: 'cli', codeBlock: 'code', horizontalRule: 'hr', hardBreak: 'br' };
const MARK_NAMES: Record<string, string> = { bold: 'b', italic: 'i', link: 'a' };

/**
 * A compact text rendering of a state - `doc(p(a|b), hr)` - with the selection drawn in: `|` for a
 * cursor, `<` and `>` around a range, `{}` around a selected node and `‸` for a gap cursor.
 */
export function show(state: EditorState): string {
    const { selection } = state;
    const isNode = selection instanceof NodeSelection;
    const isGap = !selection.visible;
    const marker = (pos: number): string => {
        if (isNode) return '';

        if (selection.empty) return pos === selection.head ? (isGap ? '‸' : '|') : '';

        return pos === selection.from ? '<' : pos === selection.to ? '>' : '';
    };

    const renderContent = (node: Node, start: number): string => {
        const parts: string[] = [];
        const inlineParent = node.inlineContent;
        let pos = start;

        node.forEach((child, _offset, index) => {
            if (child.isText) {
                const text = child.text!;
                const afterText = index > 0 && node.child(index - 1).isText;
                let out = '';
                let last = 0;

                for (let k = afterText ? 1 : 0; k <= text.length; k++) {
                    const mark = marker(pos + k);

                    if (mark) {
                        out += text.slice(last, k) + mark;
                        last = k;
                    }
                }

                out += text.slice(last);
                parts.push(child.marks.reduceRight((str, mark) => `${MARK_NAMES[mark.type.name]}[${str}]`, out));
            } else {
                if (!inlineParent && marker(pos)) parts.push(marker(pos));

                let rendered: string;

                if (child.isLeaf) {
                    rendered = SHORT_NAMES[child.type.name] ?? child.type.name;
                } else {
                    const name = child.type.name === 'heading' ? `h${child.attrs['level']}` : (SHORT_NAMES[child.type.name] ?? child.type.name);
                    const inner = renderContent(child, pos + 1);

                    rendered = `${name}(${inner || (child.isTextblock ? marker(pos + 1) : '')})`;
                }

                parts.push(isNode && selection.from === pos ? `{${rendered}}` : rendered);
            }

            pos += child.nodeSize;
        });

        if (!inlineParent && node.childCount && marker(pos)) parts.push(marker(pos));

        return inlineParent ? parts.join('') : parts.join(', ');
    };

    const stored = state.storedMarks ? ` +[${state.storedMarks.map((mark) => mark.type.name).join(',')}]` : '';

    return `doc(${renderContent(state.doc, 0)})${stored}`;
}

const TEXTBLOCKS = /^(p|h[1-6]|code)$/;

/**
 * Parses the compact notation `show` prints - `p(a|b), ul(li(p(x)))` - into a document, a selection
 * marker in the text (`|`, or `<` and `>`) or around a block (`{hr}`).
 */
export function parseState(source: string, plugins: readonly Plugin[] = []): EditorState {
    let at = 0;
    let nodeSel: number | null = null;
    let markers = 0;

    const skip = (): void => {
        while (source[at] === ' ') at++;
    };

    const parseInline = (marks: readonly Mark[]): Node[] => {
        const out: Node[] = [];
        let run = '';
        const flush = (): void => {
            if (run) out.push(testSchema.text(run, marks));

            run = '';
        };

        while (at < source.length && source[at] !== ')' && source[at] !== ']') {
            const char = source[at];

            if (char === '~') {
                flush();
                out.push(hardBreak.create(null, null, marks));
                at++;
            } else if ((char === 'b' || char === 'i' || char === 'a') && source[at + 1] === '[') {
                flush();

                const mark = testSchema.marks[char === 'b' ? 'bold' : char === 'i' ? 'italic' : 'link'].create();

                at += 2;
                out.push(...parseInline(mark.addToSet(marks) as Mark[]));
                at++;
            } else {
                if (char === '|' || char === '<' || char === '>') markers++;

                run += char;
                at++;
            }
        }

        flush();

        return out;
    };

    const parseBlocks = (start: number): Node[] => {
        const out: Node[] = [];
        let pos = start;

        for (;;) {
            skip();

            if (at >= source.length || source[at] === ')') break;

            const selected = source[at] === '{';

            if (selected) {
                at++;
                nodeSel = pos - markers;
            }

            const nameStart = at;

            while (/[a-z0-9]/.test(source[at] ?? '')) at++;

            const name = source.slice(nameStart, at);
            let node: Node;

            if (source[at] === '(') {
                at++;

                const heading_ = /^h([1-6])$/.exec(name);
                const type = heading_ ? heading : testSchema.nodes[{ p: 'paragraph', bq: 'blockquote', ul: 'bulletList', ol: 'orderedList', cl: 'checkList', li: 'listItem', cli: 'checkListItem', code: 'codeBlock' }[name] as string];
                const content = TEXTBLOCKS.test(name) ? parseInline(Mark.none) : parseBlocks(pos + 1);

                node = type.create(heading_ ? { level: +heading_[1] } : null, content);
                at++;
            } else {
                node = horizontalRule.create();
            }

            if (selected) at++;

            out.push(node);
            pos += node.nodeSize;
            skip();

            if (source[at] === ',') at++;
        }

        return out;
    };

    const blocks = parseBlocks(0);
    const state = stateOf(doc(...blocks), plugins);

    return nodeSel == null ? state : EditorState.create({ doc: state.doc, selection: NodeSelection.create(state.doc, nodeSel), plugins });
}

const BACKSPACE = chainCommands(deleteSelection, joinBackward, selectNodeBackward);
const DELETE = chainCommands(deleteSelection, joinForward, selectNodeForward);
const ENTER = chainCommands(newlineInCode, createParagraphNear, liftEmptyBlock, splitBlock);

/**
 * Looks a command up by the name the differential cases use: `joinBackward`, `wrapIn:blockquote`,
 * `setBlockType:heading:2`, `splitListItem:listItem`. `backspace`, `delete` and `enter` are the
 * chains the base keymap binds.
 */
export function commandFor(spec: string): Command {
    const [name, first, second] = spec.split(':');
    const type = (testSchema.nodes as Record<string, import('./schema').NodeType>)[first];

    switch (name) {
        case 'backspace':
            return BACKSPACE;
        case 'delete':
            return DELETE;
        case 'enter':
            return ENTER;
        case 'wrapIn':
            return wrapIn(type);
        case 'setBlockType':
            return setBlockType(type, second ? { level: +second } : null);
        case 'toggleMark':
            return toggleMark(testSchema.marks[first]);
        case 'wrapInList':
            return wrapInList(type);
        case 'splitListItem':
            return splitListItem(type);
        case 'splitListItemKeepMarks':
            return splitListItemKeepMarks(type);
        case 'liftListItem':
            return liftListItem(type);
        case 'sinkListItem':
            return sinkListItem(type);
        default: {
            const plain: Record<string, Command> = {
                deleteSelection,
                joinBackward,
                joinForward,
                selectNodeBackward,
                selectNodeForward,
                joinUp,
                joinDown,
                newlineInCode,
                exitCode,
                createParagraphNear,
                liftEmptyBlock,
                splitBlock,
                splitBlockKeepMarks,
                selectParentNode,
                selectAll,
                selectTextblockStart,
                selectTextblockEnd,
                lift,
                autoJoin: autoJoin(splitBlock, ['bulletList'])
            };

            if (!plain[name]) throw new Error(`Unknown command ${name}`);

            return plain[name];
        }
    }
}
