import type { ContentMatch } from './content';
import { Fragment, Mark, Node, ResolvedPos, Slice } from './model';
import type { Attrs } from './model';
import type { DOMOutputSpec, MarkType, NodeType, ParseRule, Schema } from './schema';

const OPT_PRESERVE_WS = 1;
const OPT_PRESERVE_WS_FULL = 2;
const OPT_OPEN_LEFT = 4;

const WS = /[ \t\r\n\u000c]/;
const WS_TRAILING = /[ \t\r\n\u000c]+$/;

const ignoreTags = new Set(['head', 'noscript', 'object', 'script', 'style', 'title']);
const blockTags = new Set([
    'address',
    'article',
    'aside',
    'blockquote',
    'canvas',
    'dd',
    'div',
    'dl',
    'fieldset',
    'figcaption',
    'figure',
    'footer',
    'form',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'header',
    'hgroup',
    'hr',
    'li',
    'noscript',
    'ol',
    'output',
    'p',
    'pre',
    'section',
    'table',
    'tfoot',
    'ul'
]);
const listTags = new Set(['ol', 'ul']);

/**
 * Options that steer a parse.
 *
 * @group Interface
 */
export interface ParseOptions {
    /**
     * Keep whitespace as it is (true), keep it and newlines (`'full'`), or collapse it (false).
     */
    preserveWhitespace?: boolean | 'full';
    /**
     * Parse the content as the content of this node instead of a whole document.
     */
    topNode?: Node;
    /**
     * Where the parsed content is going, so a stray run of text knows which textblock to become.
     */
    context?: ResolvedPos;
}

function wsOptionsFor(type: NodeType | null, preserve: boolean | 'full' | undefined, base: number): number {
    if (preserve != null) return (preserve ? OPT_PRESERVE_WS : 0) | (preserve === 'full' ? OPT_PRESERVE_WS_FULL : 0);

    return type && type.whitespace === 'pre' ? OPT_PRESERVE_WS | OPT_PRESERVE_WS_FULL : base & ~OPT_OPEN_LEFT;
}

function markMayApply(markType: MarkType, nodeType: NodeType): boolean {
    const nodes = nodeType.schema.nodes;

    for (const name in nodes) {
        const parent = nodes[name];

        if (!parent.allowsMarkType(markType)) continue;

        const seen: ContentMatch[] = [];
        const scan = (match: ContentMatch): boolean => {
            seen.push(match);

            for (let i = 0; i < match.edgeCount; i++) {
                const { type, next } = match.edge(i);

                if (type === nodeType) return true;

                if (seen.indexOf(next) < 0 && scan(next)) return true;
            }

            return false;
        };

        if (scan(parent.contentMatch)) return true;
    }

    return false;
}

class NodeContext {
    content: Node[] = [];

    constructor(
        readonly type: NodeType | null,
        readonly attrs: Attrs | null,
        readonly solid: boolean,
        public match: ContentMatch | null,
        readonly options: number
    ) {
        if (!match) this.match = type ? type.contentMatch : null;
    }

    findWrapping(node: Node): readonly NodeType[] | null {
        if (!this.match) {
            if (!this.type) return [];

            const fill = this.type.contentMatch.fillBefore(Fragment.from(node));

            if (fill) {
                this.match = this.type.contentMatch.matchFragment(fill);
            } else {
                const start = this.type.contentMatch;
                const wrap = start.findWrapping(node.type);

                if (wrap) {
                    this.match = start;

                    return wrap;
                }

                return null;
            }
        }

        return this.match!.findWrapping(node.type);
    }

    finish(openEnd: boolean): Node | Fragment {
        if (!(this.options & OPT_PRESERVE_WS)) {
            const last = this.content[this.content.length - 1];
            let match: RegExpExecArray | null;

            if (last && last.isText && (match = WS_TRAILING.exec(last.text!))) {
                if (last.text!.length === match[0].length) this.content.pop();
                else this.content[this.content.length - 1] = (last as any).withText(last.text!.slice(0, last.text!.length - match[0].length));
            }
        }

        let content = Fragment.from(this.content);

        if (!openEnd && this.match) content = content.append(this.match.fillBefore(Fragment.empty, true)!);

        return this.type ? this.type.create(this.attrs, content) : content;
    }

    inlineContext(node: globalThis.Node): boolean {
        if (this.type) return this.type.inlineContent;

        if (this.content.length) return this.content[0].isInline;

        return !!node.parentNode && !blockTags.has((node.parentNode as Element).nodeName.toLowerCase());
    }
}

class ParseContext {
    open = 0;

    needsBlock: boolean;

    nodes: NodeContext[];

    constructor(
        private readonly parser: DOMParser,
        private readonly options: ParseOptions,
        readonly isOpen: boolean
    ) {
        const topOptions = wsOptionsFor(null, options.preserveWhitespace, 0) | (isOpen ? OPT_OPEN_LEFT : 0);
        let topContext: NodeContext;

        if (options.topNode) topContext = new NodeContext(options.topNode.type, options.topNode.attrs, true, null, topOptions);
        else if (isOpen) topContext = new NodeContext(null, null, true, null, topOptions);
        else topContext = new NodeContext(parser.schema.topNodeType, null, true, null, topOptions);

        this.nodes = [topContext];
        this.needsBlock = false;
    }

    get top(): NodeContext {
        return this.nodes[this.open];
    }

    addDOM(dom: globalThis.Node, marks: readonly Mark[]): void {
        if (dom.nodeType === 3) this.addTextNode(dom as Text, marks);
        else if (dom.nodeType === 1) this.addElement(dom as HTMLElement, marks);
    }

    addAll(parent: globalThis.Node, marks: readonly Mark[]): void {
        for (let dom = parent.firstChild; dom; dom = dom.nextSibling) this.addDOM(dom, marks);
    }

    finish(): Node | Fragment {
        this.open = 0;
        this.closeExtra(this.isOpen);

        return this.nodes[0].finish(!!(this.isOpen || (this.options as { topOpen?: boolean }).topOpen));
    }

    private addTextNode(dom: Text, marks: readonly Mark[]): void {
        let value = dom.nodeValue ?? '';
        const top = this.top;
        const preserve = top.options & OPT_PRESERVE_WS_FULL ? 'full' : top.options & OPT_PRESERVE_WS ? true : false;

        if (preserve === 'full' || top.inlineContext(dom) || /[^ \t\r\n\u000c]/.test(value)) {
            if (!preserve) {
                value = value.replace(/[ \t\r\n\u000c]+/g, ' ');

                /* A leading space with nothing before it, after a hard break or after text that already
                   ends in a space is markup whitespace, not content. */
                if (/^[ \t\r\n\u000c]/.test(value) && this.open === this.nodes.length - 1) {
                    const nodeBefore = top.content[top.content.length - 1];
                    const domNodeBefore = dom.previousSibling;

                    if (!nodeBefore || (domNodeBefore && domNodeBefore.nodeName === 'BR') || (nodeBefore.isText && WS.test(nodeBefore.text!.slice(-1)))) value = value.slice(1);
                }
            } else if (preserve !== 'full') {
                value = value.replace(/\r?\n|\r/g, ' ');
            } else {
                value = value.replace(/\r\n?/g, '\n');
            }

            if (value) this.insertNode(this.parser.schema.text(value), marks, !/\S/.test(value));
        }
    }

    private addElement(dom: HTMLElement, marks: readonly Mark[], matchAfter?: ParseRule): void {
        const name = dom.nodeName.toLowerCase();

        if (listTags.has(name)) normalizeList(dom);

        const rule = this.parser.matchTag(dom, matchAfter);

        if (rule ? rule.ignore : ignoreTags.has(name)) {
            this.ignoreFallback(dom);
        } else if (!rule || rule.skip || rule.closeParent) {
            if (rule && rule.closeParent) this.open = Math.max(0, this.open - 1);

            let sync = false;
            let top = this.top;
            const oldNeedsBlock = this.needsBlock;

            if (blockTags.has(name)) {
                if (top.content.length && top.content[0].isInline && this.open) {
                    this.open--;
                    top = this.top;
                }

                sync = true;

                if (!top.type) this.needsBlock = true;
            } else if (!dom.firstChild) {
                this.leafFallback(dom);

                return;
            }

            const innerMarks = rule && rule.skip ? marks : this.readStyles(dom, marks);

            if (innerMarks) this.addAll(dom, innerMarks);

            if (sync) this.sync(top);

            this.needsBlock = oldNeedsBlock;
        } else {
            const innerMarks = this.readStyles(dom, marks);

            if (innerMarks) this.addElementByRule(dom, rule, innerMarks, rule.consuming === false ? rule : undefined);
        }
    }

    private leafFallback(dom: HTMLElement): void {
        if (dom.nodeName === 'BR' && this.top.type && this.top.type.inlineContent) this.addTextNode(dom.ownerDocument.createTextNode('\n'), Mark.none);
    }

    private ignoreFallback(dom: HTMLElement): void {
        if (dom.nodeName === 'BR' && (!this.top.type || !this.top.type.inlineContent)) this.findPlace(this.parser.schema.text('-'), Mark.none, true);
    }

    private readStyles(dom: HTMLElement, marks: readonly Mark[]): readonly Mark[] | null {
        const styles = dom.style;

        if (styles && styles.length) {
            for (const name of this.parser.matchedStyles) {
                const value = styles.getPropertyValue(name);

                if (!value) continue;

                for (let after: ParseRule | undefined; ;) {
                    const rule = this.parser.matchStyle(name, value, after);

                    if (!rule) break;

                    if (rule.ignore) return null;

                    if (rule.clearMark) marks = marks.filter((mark) => !rule.clearMark!(mark));
                    else marks = marks.concat(this.parser.schema.marks[rule.mark!].create(rule.attrs));

                    if (rule.consuming === false) after = rule;
                    else break;
                }
            }
        }

        return marks;
    }

    private addElementByRule(dom: HTMLElement, rule: ParseRule, marks: readonly Mark[], continueAfter?: ParseRule): void {
        const schema = this.parser.schema;
        let sync = false;
        let nodeType: NodeType | undefined;

        if (rule.node) {
            nodeType = schema.nodes[rule.node];

            if (!nodeType.isLeaf) {
                const inner = this.enter(nodeType, rule.attrs || null, marks, rule.preserveWhitespace);

                if (inner) {
                    sync = true;
                    marks = inner;
                }
            } else if (!this.insertNode(nodeType.create(rule.attrs), marks, dom.nodeName === 'BR')) {
                this.leafFallback(dom);
            }
        } else {
            marks = marks.concat(schema.marks[rule.mark!].create(rule.attrs));
        }

        const startIn = this.top;

        if (nodeType && nodeType.isLeaf) {
            /* A leaf has no content to read. */
        } else if (continueAfter) {
            this.addElement(dom, marks, continueAfter);
        } else if (rule.getContent) {
            rule.getContent(dom, schema).forEach((node) => this.insertNode(node, marks, false));
        } else {
            let contentDOM: globalThis.Node | null = dom;

            if (typeof rule.contentElement === 'string') contentDOM = dom.querySelector(rule.contentElement);
            else if (typeof rule.contentElement === 'function') contentDOM = rule.contentElement(dom);
            else if (rule.contentElement) contentDOM = rule.contentElement;

            if (contentDOM) this.addAll(contentDOM, marks);
        }

        if (sync && this.sync(startIn)) this.open--;
    }

    private sync(to: NodeContext): boolean {
        for (let i = this.open; i >= 0; i--) {
            if (this.nodes[i] === to) {
                this.open = i;

                return true;
            }
        }

        return false;
    }

    private insertNode(node: Node, marks: readonly Mark[], cautious: boolean): boolean {
        if (node.isInline && this.needsBlock && !this.top.type) {
            const block = this.textblockFromContext();

            if (block) marks = this.enterInner(block, null, marks, false) ?? marks;
        }

        const innerMarks = this.findPlace(node, marks, cautious);

        if (innerMarks) {
            this.closeExtra();

            const top = this.top;

            if (top.match) top.match = top.match.matchType(node.type);

            let nodeMarks: readonly Mark[] = Mark.none;

            for (const mark of innerMarks.concat(node.marks)) {
                if (top.type ? top.type.allowsMarkType(mark.type) : markMayApply(mark.type, node.type)) nodeMarks = mark.addToSet(nodeMarks);
            }

            top.content.push(node.mark(nodeMarks));

            return true;
        }

        return false;
    }

    private enter(type: NodeType, attrs: Attrs | null, marks: readonly Mark[], preserveWS?: boolean | 'full'): readonly Mark[] | null {
        const innerMarks = this.findPlace(type.create(attrs), marks, false);

        if (innerMarks) return this.enterInner(type, attrs, innerMarks, true, preserveWS);

        return null;
    }

    private enterInner(type: NodeType, attrs: Attrs | null, marks: readonly Mark[], solid = false, preserveWS?: boolean | 'full'): readonly Mark[] | null {
        this.closeExtra();

        const top = this.top;

        top.match = top.match && top.match.matchType(type);

        let options = wsOptionsFor(type, preserveWS, top.options);

        if (top.options & OPT_OPEN_LEFT && top.content.length === 0) options |= OPT_OPEN_LEFT;

        this.nodes.push(new NodeContext(type, attrs, solid, null, options));
        this.open++;

        return marks;
    }

    private closeExtra(openEnd = false): void {
        let i = this.nodes.length - 1;

        if (i > this.open) {
            for (; i > this.open; i--) this.nodes[i - 1].content.push(this.nodes[i].finish(openEnd) as Node);

            this.nodes.length = this.open + 1;
        }
    }

    /**
     * Looks, from the innermost open node outwards, for a place the node fits - possibly after
     * wrapping it in required parents - and opens the wrappers.
     */
    private findPlace(node: Node, marks: readonly Mark[], cautious: boolean): readonly Mark[] | null {
        let route: readonly NodeType[] | undefined;
        let sync: NodeContext | undefined;

        for (let depth = this.open, penalty = 0; depth >= 0; depth--) {
            const cx = this.nodes[depth];
            const found = cx.findWrapping(node);

            if (found && (!route || route.length > found.length + penalty)) {
                route = found;
                sync = cx;

                if (!found.length) break;
            }

            if (cx.solid) {
                if (cautious) break;

                penalty += 2;
            }
        }

        if (!route) return null;

        this.sync(sync!);

        for (const type of route) marks = this.enterInner(type, null, marks, false) ?? marks;

        return marks;
    }

    private textblockFromContext(): NodeType | null {
        const $context = this.options.context;

        if ($context) {
            for (let d = $context.depth; d >= 0; d--) {
                const deflt = $context.node(d).contentMatchAt($context.indexAfter(d)).defaultType;

                if (deflt && deflt.isTextblock && deflt.defaultAttrs) return deflt;
            }
        }

        for (const name in this.parser.schema.nodes) {
            const type = this.parser.schema.nodes[name];

            if (type.isTextblock && type.defaultAttrs) return type;
        }

        return null;
    }
}

/**
 * Some producers nest a list straight inside another list. Move it into the item before it, where
 * HTML says it belongs, so the schema sees a list item that contains a list.
 */
function normalizeList(dom: HTMLElement): void {
    let prevItem: globalThis.Node | null = null;

    for (let child: ChildNode | null = dom.firstChild; child; child = child ? child.nextSibling : null) {
        const name = child.nodeType === 1 ? child.nodeName.toLowerCase() : null;

        if (name && listTags.has(name) && prevItem) {
            const moved: ChildNode = child;

            child = prevItem as ChildNode;
            prevItem.appendChild(moved);
        } else if (name === 'li') {
            prevItem = child;
        } else if (name) {
            prevItem = null;
        }
    }
}

/**
 * Reads DOM into the model by applying the `parseDOM` rules of the schema.
 *
 * @group Interface
 */
export class DOMParser {
    readonly tags: ParseRule[] = [];

    readonly styles: ParseRule[] = [];

    readonly matchedStyles: string[] = [];

    constructor(readonly schema: Schema) {
        const rules = schemaRules(schema);

        for (const rule of rules) {
            if (rule.tag) {
                this.tags.push(rule);
            } else if (rule.style) {
                const prop = rule.style.replace(/=.*/, '');

                if (this.matchedStyles.indexOf(prop) < 0) this.matchedStyles.push(prop);

                this.styles.push(rule);
            }
        }
    }

    parse(dom: globalThis.Node, options: ParseOptions = {}): Node {
        const context = new ParseContext(this, options, false);

        context.addAll(dom, Mark.none);

        return context.finish() as Node;
    }

    parseSlice(dom: globalThis.Node, options: ParseOptions = {}): Slice {
        const context = new ParseContext(this, options, true);

        context.addAll(dom, Mark.none);

        return Slice.maxOpen(context.finish() as Fragment);
    }

    matchTag(dom: HTMLElement, after?: ParseRule): ParseRule | undefined {
        let skipping = !!after;

        for (const rule of this.tags) {
            if (skipping) {
                if (rule === after) skipping = false;

                continue;
            }

            if (!dom.matches(rule.tag!)) continue;

            if (rule.getAttrs) {
                const result = rule.getAttrs(dom);

                if (result === false) continue;

                return { ...rule, attrs: result || undefined };
            }

            return rule;
        }

        return undefined;
    }

    matchStyle(prop: string, value: string, after?: ParseRule): ParseRule | undefined {
        let skipping = !!after;

        for (const rule of this.styles) {
            if (skipping) {
                if (rule === after) skipping = false;

                continue;
            }

            const style = rule.style!;

            if (style.indexOf(prop) !== 0) continue;

            if (style.length > prop.length && (style.charCodeAt(prop.length) !== 61 || style.slice(prop.length + 1) !== value)) continue;

            if (rule.getAttrs) {
                const result = rule.getAttrs(value);

                if (result === false) continue;

                return { ...rule, attrs: result || undefined };
            }

            return rule;
        }

        return undefined;
    }

    private static cache = new WeakMap<Schema, DOMParser>();

    static fromSchema(schema: Schema): DOMParser {
        let parser = DOMParser.cache.get(schema);

        if (!parser) {
            parser = new DOMParser(schema);
            DOMParser.cache.set(schema, parser);
        }

        return parser;
    }
}

function schemaRules(schema: Schema): ParseRule[] {
    const result: ParseRule[] = [];

    function insert(rule: ParseRule): void {
        const priority = rule.priority == null ? 50 : rule.priority;
        let i = 0;

        for (; i < result.length; i++) {
            const next = result[i];
            const nextPriority = next.priority == null ? 50 : next.priority;

            if (nextPriority < priority) break;
        }

        result.splice(i, 0, rule);
    }

    for (const name in schema.marks) {
        schema.marks[name].spec.parseDOM?.forEach((original) => {
            const rule = { ...original };

            insert(rule);

            if (!(rule.mark || rule.ignore || rule.clearMark)) rule.mark = name;
        });
    }

    for (const name in schema.nodes) {
        schema.nodes[name].spec.parseDOM?.forEach((original) => {
            const rule = { ...original };

            insert(rule);

            if (!(rule.node || rule.ignore || rule.mark)) rule.node = name;
        });
    }

    return result;
}

/* ---- serialization --------------------------------------------------------------------- */

function renderSpec(doc: Document, structure: DOMOutputSpec, xmlNS: string | null = null): { dom: globalThis.Node; contentDOM?: HTMLElement } {
    if (typeof structure === 'string') return { dom: doc.createTextNode(structure) };

    if ((structure as globalThis.Node).nodeType != null) return { dom: structure as globalThis.Node };

    if ((structure as { dom?: globalThis.Node }).dom && (structure as { dom: globalThis.Node }).dom.nodeType != null) return structure as { dom: globalThis.Node; contentDOM?: HTMLElement };

    const spec = structure as readonly [string, ...any[]];
    const tagName = spec[0];
    const space = tagName.indexOf(' ');

    if (space > 0) {
        xmlNS = tagName.slice(0, space);
    }

    const dom = xmlNS ? doc.createElementNS(xmlNS, tagName.slice(space + 1)) : doc.createElement(tagName);
    const attrs = spec[1];
    let start = 1;
    let contentDOM: HTMLElement | undefined;

    if (attrs && typeof attrs === 'object' && attrs.nodeType == null && !Array.isArray(attrs)) {
        start = 2;

        for (const name in attrs) {
            if (attrs[name] == null) continue;

            /* Through the style object, so the browser normalizes the declarations the way it does for any parsed markup. */
            if (name === 'style') (dom as HTMLElement).style.cssText = attrs[name];
            else dom.setAttribute(name, attrs[name]);
        }
    }

    for (let i = start; i < spec.length; i++) {
        const child = spec[i];

        if (child === 0) {
            if (i < spec.length - 1 || i > start) throw new RangeError('Content hole must be the only child of its parent node');

            return { dom, contentDOM: dom as HTMLElement };
        }

        const { dom: inner, contentDOM: innerContent } = renderSpec(doc, child, xmlNS);

        dom.appendChild(inner);

        if (innerContent) {
            if (contentDOM) throw new RangeError('Multiple content holes');

            contentDOM = innerContent;
        }
    }

    return { dom, contentDOM };
}

/**
 * Writes the model out as DOM through the `toDOM` functions of the schema.
 *
 * @group Interface
 */
export class DOMSerializer {
    constructor(
        readonly nodes: Record<string, ((node: Node) => DOMOutputSpec) | undefined>,
        readonly marks: Record<string, ((mark: Mark, inline: boolean) => DOMOutputSpec) | undefined>
    ) {}

    serializeFragment(fragment: Fragment, options: { document?: Document } = {}, target?: HTMLElement | DocumentFragment): HTMLElement | DocumentFragment {
        const doc = options.document || document;

        target = target || doc.createDocumentFragment();

        let top: globalThis.Node = target;
        const active: Array<[Mark, globalThis.Node]> = [];

        fragment.forEach((node) => {
            if (active.length || node.marks.length) {
                let keep = 0;
                let rendered = 0;

                while (keep < active.length && rendered < node.marks.length) {
                    const next = node.marks[rendered];

                    if (!this.marks[next.type.name]) {
                        rendered++;
                        continue;
                    }

                    if (!next.eq(active[keep][0]) || next.type.spec.spanning === false) break;

                    keep++;
                    rendered++;
                }

                while (keep < active.length) top = active.pop()![1];

                while (rendered < node.marks.length) {
                    const add = node.marks[rendered++];
                    const markDOM = this.serializeMark(add, node.isInline, options);

                    if (markDOM) {
                        active.push([add, top]);
                        top.appendChild(markDOM.dom);
                        top = markDOM.contentDOM || markDOM.dom;
                    }
                }
            }

            top.appendChild(this.serializeNodeInner(node, options));
        });

        return target;
    }

    serializeNodeInner(node: Node, options: { document?: Document } = {}): globalThis.Node {
        const toDOM = this.nodes[node.type.name];

        if (!toDOM) throw new RangeError(`No DOM serializer for node type ${node.type.name}`);

        const { dom, contentDOM } = renderSpec(options.document || document, toDOM(node));

        if (contentDOM) {
            if (node.isLeaf) throw new RangeError('Content hole not allowed in a leaf node spec');

            this.serializeFragment(node.content, options, contentDOM);
        }

        return dom;
    }

    serializeNode(node: Node, options: { document?: Document } = {}): globalThis.Node {
        let dom = this.serializeNodeInner(node, options);

        for (let i = node.marks.length - 1; i >= 0; i--) {
            const wrap = this.serializeMark(node.marks[i], node.isInline, options);

            if (wrap) {
                (wrap.contentDOM || wrap.dom).appendChild(dom);
                dom = wrap.dom;
            }
        }

        return dom;
    }

    serializeMark(mark: Mark, inline: boolean, options: { document?: Document } = {}): { dom: globalThis.Node; contentDOM?: HTMLElement } | null {
        const toDOM = this.marks[mark.type.name];

        return toDOM ? renderSpec(options.document || document, toDOM(mark, inline)) : null;
    }

    private static cache = new WeakMap<Schema, DOMSerializer>();

    static fromSchema(schema: Schema): DOMSerializer {
        let serializer = DOMSerializer.cache.get(schema);

        if (!serializer) {
            const nodes: Record<string, ((node: Node) => DOMOutputSpec) | undefined> = {};
            const marks: Record<string, ((mark: Mark, inline: boolean) => DOMOutputSpec) | undefined> = {};

            for (const name in schema.nodes) nodes[name] = schema.nodes[name].spec.toDOM;

            nodes['text'] = (node) => node.text!;

            for (const name in schema.marks) marks[name] = schema.marks[name].spec.toDOM;

            serializer = new DOMSerializer(nodes, marks);
            DOMSerializer.cache.set(schema, serializer);
        }

        return serializer;
    }
}
