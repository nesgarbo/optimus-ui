import { ContentMatch } from './content';
import { Fragment, Mark, Node, TextNode } from './model';
import type { Attrs } from './model';

/**
 * What `toDOM` returns: a tag name with optional attributes and children, where `0` marks the hole
 * the node's content goes into. A DOM node or a string is accepted as well.
 *
 * @group Interface
 */
export type DOMOutputSpec = string | globalThis.Node | { dom: globalThis.Node; contentDOM?: HTMLElement } | readonly [string, ...any[]];

/**
 * One rule for reading a DOM element or style back into the model.
 *
 * @group Interface
 */
export interface ParseRule {
    tag?: string;
    namespace?: string;
    style?: string;
    priority?: number;
    consuming?: boolean;
    context?: string;
    node?: string;
    mark?: string;
    clearMark?: (mark: Mark) => boolean;
    ignore?: boolean;
    closeParent?: boolean;
    skip?: boolean;
    attrs?: Attrs;
    getAttrs?: (node: any) => Attrs | false | null | undefined;
    contentElement?: string | HTMLElement | ((node: HTMLElement) => HTMLElement);
    getContent?: (node: globalThis.Node, schema: Schema) => Fragment;
    preserveWhitespace?: boolean | 'full';
}

/**
 * Declares one attribute of a node or mark.
 *
 * @group Interface
 */
export interface AttributeSpec {
    default?: any;
    validate?: string | ((value: any) => void);
}

/**
 * Declares a node type of the schema.
 *
 * @group Interface
 */
export interface NodeSpec {
    content?: string;
    marks?: string;
    group?: string;
    inline?: boolean;
    atom?: boolean;
    attrs?: Record<string, AttributeSpec>;
    selectable?: boolean;
    draggable?: boolean;
    code?: boolean;
    whitespace?: 'pre' | 'normal';
    definingAsContext?: boolean;
    definingForContent?: boolean;
    defining?: boolean;
    isolating?: boolean;
    toDOM?: (node: Node) => DOMOutputSpec;
    parseDOM?: readonly ParseRule[];
    leafText?: (node: Node) => string;
    [key: string]: any;
}

/**
 * Declares a mark type of the schema.
 *
 * @group Interface
 */
export interface MarkSpec {
    attrs?: Record<string, AttributeSpec>;
    inclusive?: boolean;
    excludes?: string;
    group?: string;
    spanning?: boolean;
    code?: boolean;
    toDOM?: (mark: Mark, inline: boolean) => DOMOutputSpec;
    parseDOM?: readonly ParseRule[];
    [key: string]: any;
}

/**
 * The full declaration an editor schema is built from.
 *
 * @group Interface
 */
export interface SchemaSpec {
    nodes: Readonly<Record<string, NodeSpec>>;
    marks?: Readonly<Record<string, MarkSpec>>;
    topNode?: string;
}

class Attribute {
    readonly hasDefault: boolean;

    readonly default: any;

    constructor(
        readonly name: string,
        options: AttributeSpec
    ) {
        this.hasDefault = Object.prototype.hasOwnProperty.call(options, 'default');
        this.default = options.default;
    }

    get isRequired(): boolean {
        return !this.hasDefault;
    }
}

function initAttrs(typeName: string, attrs?: Record<string, AttributeSpec> | null): Record<string, Attribute> {
    const result: Record<string, Attribute> = Object.create(null);

    if (attrs) for (const name in attrs) result[name] = new Attribute(name, attrs[name]);

    return result;
}

function computeAttrs(attrs: Record<string, Attribute>, value: Attrs | null | undefined): Attrs {
    const built: Record<string, any> = Object.create(null);

    for (const name in attrs) {
        let given = value && value[name];

        if (given === undefined) {
            const attr = attrs[name];

            if (attr.hasDefault) given = attr.default;
            else throw new RangeError(`No value supplied for attribute ${name}`);
        }

        built[name] = given;
    }

    return built;
}

function defaultAttrs(attrs: Record<string, Attribute>): Attrs | null {
    const defaults: Record<string, any> = Object.create(null);

    for (const attrName in attrs) {
        const attr = attrs[attrName];

        if (!attr.hasDefault) return null;

        defaults[attrName] = attr.default;
    }

    return defaults;
}

/**
 * A kind of node: its name, its spec, and the compiled content rule. Nodes are created through it.
 *
 * @group Interface
 */
export class NodeType {
    groups!: readonly string[];

    attrs!: Record<string, Attribute>;

    defaultAttrs!: Attrs;

    contentMatch!: ContentMatch;

    inlineContent!: boolean;

    markSet!: readonly MarkType[] | null;

    readonly isBlock: boolean;

    readonly isText: boolean;

    constructor(
        readonly name: string,
        readonly schema: Schema,
        readonly spec: NodeSpec
    ) {
        this.isBlock = !(spec.inline || name === 'text');
        this.isText = name === 'text';
        this.attrs = initAttrs(name, spec.attrs);
        this.defaultAttrs = defaultAttrs(this.attrs)!;
        this.groups = spec.group ? spec.group.split(' ') : [];
    }

    get isInline(): boolean {
        return !this.isBlock;
    }

    get isTextblock(): boolean {
        return this.isBlock && this.inlineContent;
    }

    get isLeaf(): boolean {
        return this.contentMatch === ContentMatch.empty;
    }

    get isAtom(): boolean {
        return this.isLeaf || !!this.spec.atom;
    }

    get whitespace(): 'pre' | 'normal' {
        return this.spec.whitespace || (this.spec.code ? 'pre' : 'normal');
    }

    isInGroup(group: string): boolean {
        return this.groups.indexOf(group) > -1;
    }

    hasRequiredAttrs(): boolean {
        for (const n in this.attrs) if (this.attrs[n].isRequired) return true;

        return false;
    }

    compatibleContent(other: NodeType): boolean {
        return this === other || this.contentMatch.compatible(other.contentMatch);
    }

    computeAttrs(attrs?: Attrs | null): Attrs {
        if (!attrs && this.defaultAttrs) return this.defaultAttrs;

        return computeAttrs(this.attrs, attrs);
    }

    create(attrs: Attrs | null = null, content?: Fragment | Node | readonly Node[] | null, marks?: readonly Mark[]): Node {
        if (this.isText) throw new Error("NodeType.create can't construct text nodes");

        return new Node(this, this.computeAttrs(attrs), Fragment.from(content), Mark.setFrom(marks));
    }

    createChecked(attrs: Attrs | null = null, content?: Fragment | Node | readonly Node[] | null, marks?: readonly Mark[]): Node {
        const fragment = Fragment.from(content);

        this.checkContent(fragment);

        return new Node(this, this.computeAttrs(attrs), fragment, Mark.setFrom(marks));
    }

    /**
     * Creates a node and fills in whatever required children the given content is missing, or
     * returns null when it cannot be made valid.
     */
    createAndFill(attrs: Attrs | null = null, content?: Fragment | Node | readonly Node[] | null, marks?: readonly Mark[]): Node | null {
        const computed = this.computeAttrs(attrs);
        let fragment = Fragment.from(content);

        if (fragment.size) {
            const before = this.contentMatch.fillBefore(fragment);

            if (!before) return null;

            fragment = before.append(fragment);
        }

        const matched = this.contentMatch.matchFragment(fragment);
        const after = matched && matched.fillBefore(Fragment.empty, true);

        if (!after) return null;

        return new Node(this, computed, fragment.append(after), Mark.setFrom(marks));
    }

    validContent(content: Fragment): boolean {
        const result = this.contentMatch.matchFragment(content);

        if (!result || !result.validEnd) return false;

        for (let i = 0; i < content.childCount; i++) if (!this.allowsMarks(content.child(i).marks)) return false;

        return true;
    }

    checkContent(content: Fragment): void {
        if (!this.validContent(content)) throw new RangeError(`Invalid content for node ${this.name}: ${content.toString().slice(0, 50)}`);
    }

    allowsMarkType(markType: MarkType): boolean {
        return this.markSet === null || this.markSet.indexOf(markType) > -1;
    }

    allowsMarks(marks: readonly Mark[]): boolean {
        if (this.markSet === null) return true;

        for (let i = 0; i < marks.length; i++) if (!this.allowsMarkType(marks[i].type)) return false;

        return true;
    }

    allowedMarks(marks: readonly Mark[]): readonly Mark[] {
        if (this.markSet === null) return marks;

        let copy: Mark[] | undefined;

        for (let i = 0; i < marks.length; i++) {
            if (!this.allowsMarkType(marks[i].type)) {
                if (!copy) copy = marks.slice(0, i);
            } else if (copy) {
                copy.push(marks[i]);
            }
        }

        return !copy ? marks : copy.length ? copy : Mark.none;
    }

    toString(): string {
        return this.name;
    }
}

/**
 * A kind of mark: its name, its spec and its position in the schema's mark order.
 *
 * @group Interface
 */
export class MarkType {
    attrs: Record<string, Attribute>;

    excluded!: readonly MarkType[];

    private instance: Mark | null = null;

    constructor(
        readonly name: string,
        readonly rank: number,
        readonly schema: Schema,
        readonly spec: MarkSpec
    ) {
        this.attrs = initAttrs(name, spec.attrs);

        const defaults = defaultAttrs(this.attrs);

        this.instance = defaults ? new Mark(this, defaults) : null;
    }

    create(attrs: Attrs | null = null): Mark {
        if (!attrs && this.instance) return this.instance;

        return new Mark(this, computeAttrs(this.attrs, attrs));
    }

    removeFromSet(set: readonly Mark[]): readonly Mark[] {
        for (let i = 0; i < set.length; i++) {
            if (set[i].type === this) {
                set = set.slice(0, i).concat(set.slice(i + 1));
                i--;
            }
        }

        return set;
    }

    isInSet(set: readonly Mark[]): Mark | undefined {
        for (let i = 0; i < set.length; i++) if (set[i].type === this) return set[i];

        return undefined;
    }

    excludes(other: MarkType): boolean {
        return this.excluded.indexOf(other) > -1;
    }
}

/**
 * The set of node and mark types a document is made of, built from a declarative spec.
 *
 * @group Interface
 */
export class Schema {
    readonly nodes!: Readonly<Record<string, NodeType>>;

    readonly marks!: Readonly<Record<string, MarkType>>;

    readonly topNodeType: NodeType;

    cached: Record<string, any> = Object.create(null);

    constructor(readonly spec: SchemaSpec) {
        const nodes: Record<string, NodeType> = Object.create(null);
        const marks: Record<string, MarkType> = Object.create(null);

        for (const name of Object.keys(spec.nodes)) {
            if (name in (spec.marks ?? {})) throw new RangeError(`${name} can not be both a node and a mark`);

            nodes[name] = new NodeType(name, this, spec.nodes[name]);
        }

        Object.keys(spec.marks ?? {}).forEach((name, rank) => {
            marks[name] = new MarkType(name, rank, this, spec.marks![name]);
        });

        (this as { nodes: Record<string, NodeType> }).nodes = nodes;
        (this as { marks: Record<string, MarkType> }).marks = marks;

        for (const name in nodes) {
            const type = nodes[name];

            if (!type.spec.content && name !== 'text') {
                type.contentMatch = ContentMatch.empty;
            } else {
                type.contentMatch = ContentMatch.parse(type.spec.content || '', nodes);
            }

            type.inlineContent = type.contentMatch.inlineContent;

            if (type.spec.marks === '_') type.markSet = null;
            else if (type.spec.marks) type.markSet = gatherMarks(this, type.spec.marks.split(' '));
            else type.markSet = type.spec.marks === '' || !type.inlineContent ? [] : null;
        }

        for (const name in marks) {
            const type = marks[name];
            const excl = type.spec.excludes;

            type.excluded = excl == null ? [type] : excl === '' ? [] : gatherMarks(this, excl.split(' '));
        }

        this.topNodeType = nodes[spec.topNode || 'doc'];
    }

    /**
     * Creates a node of the given type.
     */
    node(type: string | NodeType, attrs: Attrs | null = null, content?: Fragment | Node | readonly Node[], marks?: readonly Mark[]): Node {
        if (typeof type === 'string') type = this.nodeType(type);
        else if (!(type instanceof NodeType)) throw new RangeError(`Invalid node type: ${type}`);
        else if (type.schema !== this) throw new RangeError(`Node type from different schema used (${type.name})`);

        return type.createChecked(attrs, content, marks);
    }

    text(text: string, marks?: readonly Mark[] | null): Node {
        const type = this.nodes['text'];

        return new TextNode(type, type.defaultAttrs, text, Mark.setFrom(marks));
    }

    mark(type: string | MarkType, attrs?: Attrs | null): Mark {
        if (typeof type === 'string') type = this.marks[type];

        return type.create(attrs);
    }

    nodeType(name: string): NodeType {
        const found = this.nodes[name];

        if (!found) throw new RangeError(`Unknown node type: ${name}`);

        return found;
    }
}

function gatherMarks(schema: Schema, marks: readonly string[]): MarkType[] {
    const found: MarkType[] = [];

    for (const name of marks) {
        const mark = schema.marks[name];
        let ok = mark;

        if (mark) {
            found.push(mark);
        } else {
            for (const prop in schema.marks) {
                const candidate = schema.marks[prop];

                if (name === '_' || (candidate.spec.group && candidate.spec.group.split(' ').indexOf(name) > -1)) found.push((ok = candidate));
            }
        }

        if (!ok) throw new SyntaxError(`Unknown mark type: '${name}'`);
    }

    return found;
}
