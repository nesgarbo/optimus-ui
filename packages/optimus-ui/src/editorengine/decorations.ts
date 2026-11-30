import type { Node } from './model';
import type { Mapping } from './transform';
import type { EditorView } from './view';

/**
 * Attributes a decoration puts on the DOM it touches. `class` and `style` are added to what is
 * there; every other attribute replaces it.
 *
 * @group Interface
 */
export interface DecorationAttrs {
    class?: string;
    style?: string;
    nodeName?: string;
    [attribute: string]: string | undefined;
}

/**
 * Options of a widget decoration.
 *
 * @group Interface
 */
export interface WidgetDecorationSpec {
    /**
     * Which side of the position's content the widget sits on: negative before, zero or positive after.
     */
    side?: number;
    /**
     * Identifies the widget between updates, so its DOM is reused instead of rebuilt.
     */
    key?: string;
    /**
     * Whether the editor ignores events that happen inside the widget.
     */
    stopEvent?: (event: Event) => boolean;
    destroy?: (node: globalThis.Node) => void;
    [key: string]: any;
}

type WidgetToDOM = HTMLElement | ((view: EditorView, getPos: () => number | undefined) => HTMLElement);

/**
 * A piece of presentation laid over the document without being part of it: a class on a range of
 * text (inline), attributes on a whole node (node) or a bit of DOM at a position (widget).
 *
 * Decorations are not stored in the state. A plugin returns them from its `decorations` prop on
 * every update and the view paints exactly that, so there is nothing to map when the document
 * changes.
 *
 * @group Interface
 */
export class Decoration {
    private constructor(
        readonly from: number,
        readonly to: number,
        readonly type: 'inline' | 'node' | 'widget',
        readonly attrs: DecorationAttrs | null,
        readonly spec: Record<string, any>,
        readonly widget: WidgetToDOM | null
    ) {}

    /**
     * Decorates a range of inline content.
     */
    static inline(from: number, to: number, attrs: DecorationAttrs, spec: Record<string, any> = {}): Decoration {
        return new Decoration(from, to, 'inline', attrs, spec, null);
    }

    /**
     * Decorates one node; `from` is the position before it and `to` the position after it.
     */
    static node(from: number, to: number, attrs: DecorationAttrs, spec: Record<string, any> = {}): Decoration {
        return new Decoration(from, to, 'node', attrs, spec, null);
    }

    /**
     * Puts DOM at a position.
     */
    static widget(pos: number, toDOM: WidgetToDOM, spec: WidgetDecorationSpec = {}): Decoration {
        return new Decoration(pos, pos, 'widget', null, spec, toDOM);
    }

    get side(): number {
        return this.spec['side'] ?? 0;
    }

    /**
     * The same decoration moved through a mapping, or null when the mapping deleted what it covers.
     */
    map(mapping: Mapping): Decoration | null {
        if (this.type === 'widget') return new Decoration(mapping.map(this.from, this.side < 0 ? -1 : 1), mapping.map(this.from, this.side < 0 ? -1 : 1), 'widget', null, this.spec, this.widget);

        const from = mapping.map(this.from, this.type === 'node' ? 1 : -1);
        const to = mapping.map(this.to, -1);

        return from >= to && this.type === 'inline' ? null : new Decoration(from, to, this.type, this.attrs, this.spec, null);
    }
}

/**
 * A collection of decorations, as a plugin returns it from its `decorations` prop.
 *
 * @group Interface
 */
export class DecorationSet {
    static empty = new DecorationSet([]);

    private constructor(readonly decorations: readonly Decoration[]) {}

    static create(_doc: Node, decorations: readonly Decoration[]): DecorationSet {
        return decorations.length ? new DecorationSet(decorations.slice()) : DecorationSet.empty;
    }

    find(start?: number, end?: number, predicate?: (spec: Record<string, any>) => boolean): Decoration[] {
        return this.decorations.filter((decoration) => (start == null || decoration.to >= start) && (end == null || decoration.from <= end) && (!predicate || predicate(decoration.spec)));
    }

    add(_doc: Node, decorations: readonly Decoration[]): DecorationSet {
        return decorations.length ? new DecorationSet(this.decorations.concat(decorations)) : this;
    }

    remove(decorations: readonly Decoration[]): DecorationSet {
        return new DecorationSet(this.decorations.filter((decoration) => !decorations.includes(decoration)));
    }

    map(mapping: Mapping, _doc: Node): DecorationSet {
        const mapped: Decoration[] = [];

        for (const decoration of this.decorations) {
            const next = decoration.map(mapping);

            if (next) mapped.push(next);
        }

        return new DecorationSet(mapped);
    }
}
