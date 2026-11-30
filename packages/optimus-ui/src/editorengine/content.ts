import { Fragment } from './model';
import type { NodeType } from './schema';

interface MatchEdge {
    type: NodeType;
    next: ContentMatch;
}

/**
 * The compiled form of a content expression such as `paragraph block*`: a deterministic automaton
 * whose states answer "which node may come next" and "may the content stop here". It backs content
 * validation, the auto-filling of required children and the search for the wrapper nodes a block
 * needs to be legal in a given place.
 *
 * @group Interface
 */
export class ContentMatch {
    static empty = new ContentMatch(true);

    readonly next: MatchEdge[] = [];

    private wrapCache: Array<NodeType | readonly NodeType[] | null> = [];

    constructor(readonly validEnd: boolean) {}

    static parse(expression: string, nodeTypes: Readonly<Record<string, NodeType>>): ContentMatch {
        const stream = new TokenStream(expression, nodeTypes);

        if (stream.next == null) return ContentMatch.empty;

        const expr = parseExpr(stream);

        if (stream.next) stream.err('Unexpected trailing text');

        return dfa(nfa(expr));
    }

    matchType(type: NodeType): ContentMatch | null {
        for (let i = 0; i < this.next.length; i++) if (this.next[i].type === type) return this.next[i].next;

        return null;
    }

    matchFragment(frag: Fragment, start = 0, end: number = frag.childCount): ContentMatch | null {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        let cur: ContentMatch | null = this;

        for (let i = start; cur && i < end; i++) cur = cur.matchType(frag.child(i).type);

        return cur;
    }

    get inlineContent(): boolean {
        return this.next.length !== 0 && this.next[0].type.isInline;
    }

    get defaultType(): NodeType | null {
        for (let i = 0; i < this.next.length; i++) {
            const { type } = this.next[i];

            if (!(type.isText || type.hasRequiredAttrs())) return type;
        }

        return null;
    }

    compatible(other: ContentMatch): boolean {
        for (let i = 0; i < this.next.length; i++) {
            for (let j = 0; j < other.next.length; j++) if (this.next[i].type === other.next[j].type) return true;
        }

        return false;
    }

    /**
     * The nodes that have to be inserted before `after` for the content to be valid, or null when
     * no amount of filling makes it valid.
     */
    fillBefore(after: Fragment, toEnd = false, startIndex = 0): Fragment | null {
        const seen: ContentMatch[] = [this];

        function search(match: ContentMatch, types: readonly NodeType[]): Fragment | null {
            const finished = match.matchFragment(after, startIndex);

            if (finished && (!toEnd || finished.validEnd)) return Fragment.from(types.map((tp) => tp.createAndFill()!));

            for (let i = 0; i < match.next.length; i++) {
                const { type, next } = match.next[i];

                if (!(type.isText || type.hasRequiredAttrs()) && seen.indexOf(next) === -1) {
                    seen.push(next);

                    const found = search(next, types.concat(type));

                    if (found) return found;
                }
            }

            return null;
        }

        return search(this, []);
    }

    /**
     * The chain of wrapper nodes that makes `target` legal at this point, empty when it already is,
     * null when no chain exists.
     */
    findWrapping(target: NodeType): readonly NodeType[] | null {
        for (let i = 0; i < this.wrapCache.length; i += 2) if (this.wrapCache[i] === target) return this.wrapCache[i + 1] as readonly NodeType[] | null;

        const computed = this.computeWrapping(target);

        this.wrapCache.push(target, computed);

        return computed;
    }

    private computeWrapping(target: NodeType): readonly NodeType[] | null {
        interface Active {
            match: ContentMatch;
            type: NodeType | null;
            via: Active | null;
        }

        const seen: Record<string, boolean> = Object.create(null);
        const active: Active[] = [{ match: this, type: null, via: null }];

        while (active.length) {
            const current = active.shift()!;
            const match = current.match;

            if (match.matchType(target)) {
                const result: NodeType[] = [];

                for (let obj: Active = current; obj.type; obj = obj.via!) result.push(obj.type);

                return result.reverse();
            }

            for (let i = 0; i < match.next.length; i++) {
                const { type, next } = match.next[i];

                if (!type.isLeaf && !type.hasRequiredAttrs() && !(type.name in seen) && (!current.type || next.validEnd)) {
                    active.push({ match: type.contentMatch, type, via: current });
                    seen[type.name] = true;
                }
            }
        }

        return null;
    }

    get edgeCount(): number {
        return this.next.length;
    }

    edge(n: number): MatchEdge {
        if (n >= this.next.length) throw new RangeError(`There's no ${n}th edge in this content match`);

        return this.next[n];
    }
}

/* ---- expression parsing ---------------------------------------------------------------- */

class TokenStream {
    pos = 0;

    readonly tokens: string[];

    constructor(
        readonly string: string,
        readonly nodeTypes: Readonly<Record<string, NodeType>>
    ) {
        this.tokens = string.split(/\s*(?=\b|\W|$)/);

        if (this.tokens[this.tokens.length - 1] === '') this.tokens.pop();

        if (this.tokens[0] === '') this.tokens.shift();
    }

    get next(): string | undefined {
        return this.tokens[this.pos];
    }

    eat(tok: string): boolean {
        if (this.next !== tok) return false;

        this.pos++;

        return true;
    }

    err(str: string): never {
        throw new SyntaxError(`${str} (in content expression '${this.string}')`);
    }
}

type Expr =
    | { type: 'choice'; exprs: Expr[] }
    | { type: 'seq'; exprs: Expr[] }
    | { type: 'plus'; expr: Expr }
    | { type: 'star'; expr: Expr }
    | { type: 'opt'; expr: Expr }
    | { type: 'range'; min: number; max: number; expr: Expr }
    | { type: 'name'; value: NodeType };

function parseExpr(stream: TokenStream): Expr {
    const exprs: Expr[] = [];

    do {
        exprs.push(parseExprSeq(stream));
    } while (stream.eat('|'));

    return exprs.length === 1 ? exprs[0] : { type: 'choice', exprs };
}

function parseExprSeq(stream: TokenStream): Expr {
    const exprs: Expr[] = [];

    do {
        exprs.push(parseExprSubscript(stream));
    } while (stream.next && stream.next !== ')' && stream.next !== '|');

    return exprs.length === 1 ? exprs[0] : { type: 'seq', exprs };
}

function parseExprSubscript(stream: TokenStream): Expr {
    let expr = parseExprAtom(stream);

    for (;;) {
        if (stream.eat('+')) expr = { type: 'plus', expr };
        else if (stream.eat('*')) expr = { type: 'star', expr };
        else if (stream.eat('?')) expr = { type: 'opt', expr };
        else if (stream.eat('{')) expr = parseExprRange(stream, expr);
        else break;
    }

    return expr;
}

function parseNum(stream: TokenStream): number {
    if (/\D/.test(stream.next ?? '')) stream.err(`Expected number, got '${stream.next}'`);

    const result = Number(stream.next);

    stream.pos++;

    return result;
}

function parseExprRange(stream: TokenStream, expr: Expr): Expr {
    const min = parseNum(stream);
    let max = min;

    if (stream.eat(',')) {
        if (stream.next !== '}') max = parseNum(stream);
        else max = -1;
    }

    if (!stream.eat('}')) stream.err('Unclosed braced range');

    return { type: 'range', min, max, expr };
}

function resolveName(stream: TokenStream, name: string): readonly NodeType[] {
    const types = stream.nodeTypes;
    const type = types[name];

    if (type) return [type];

    const result: NodeType[] = [];

    for (const typeName in types) {
        const candidate = types[typeName];

        if (candidate.isInGroup(name)) result.push(candidate);
    }

    if (result.length === 0) stream.err(`No node type or group '${name}' found`);

    return result;
}

function parseExprAtom(stream: TokenStream): Expr {
    if (stream.eat('(')) {
        const expr = parseExpr(stream);

        if (!stream.eat(')')) stream.err('Missing closing paren');

        return expr;
    }

    if (!/\W/.test(stream.next ?? '')) {
        const exprs: Expr[] = resolveName(stream, stream.next!).map((type) => ({ type: 'name', value: type }));

        stream.pos++;

        return exprs.length === 1 ? exprs[0] : { type: 'choice', exprs };
    }

    return stream.err(`Unexpected token '${stream.next}'`);
}

/* ---- automaton construction ------------------------------------------------------------ */

interface NfaEdge {
    term: NodeType | undefined;
    to: number | undefined;
}

function nfa(expr: Expr): NfaEdge[][] {
    const graph: NfaEdge[][] = [[]];

    function node(): number {
        return graph.push([]) - 1;
    }

    function edge(from: number, to?: number, term?: NodeType): NfaEdge {
        const created = { term, to };

        graph[from].push(created);

        return created;
    }

    function connect(edges: NfaEdge[], to: number): void {
        edges.forEach((e) => (e.to = to));
    }

    function compile(e: Expr, from: number): NfaEdge[] {
        if (e.type === 'choice') return e.exprs.reduce<NfaEdge[]>((out, sub) => out.concat(compile(sub, from)), []);

        if (e.type === 'seq') {
            for (let i = 0; ; i++) {
                const next = compile(e.exprs[i], from);

                if (i === e.exprs.length - 1) return next;

                connect(next, (from = node()));
            }
        }

        if (e.type === 'star') {
            const loop = node();

            edge(from, loop);
            connect(compile(e.expr, loop), loop);

            return [edge(loop)];
        }

        if (e.type === 'plus') {
            const loop = node();

            connect(compile(e.expr, from), loop);
            connect(compile(e.expr, loop), loop);

            return [edge(loop)];
        }

        if (e.type === 'opt') return [edge(from)].concat(compile(e.expr, from));

        if (e.type === 'range') {
            let cur = from;

            for (let i = 0; i < e.min; i++) {
                const next = node();

                connect(compile(e.expr, cur), next);
                cur = next;
            }

            if (e.max === -1) {
                connect(compile(e.expr, cur), cur);
            } else {
                for (let i = e.min; i < e.max; i++) {
                    const next = node();

                    edge(cur, next);
                    connect(compile(e.expr, cur), next);
                    cur = next;
                }
            }

            return [edge(cur)];
        }

        return [edge(from, undefined, e.value)];
    }

    connect(compile(expr, 0), node());

    return graph;
}

function cmp(a: number, b: number): number {
    return b - a;
}

function nullFrom(graph: NfaEdge[][], start: number): number[] {
    const result: number[] = [];

    function scan(node: number): void {
        const edges = graph[node];

        if (edges.length === 1 && !edges[0].term) return scan(edges[0].to!);

        result.push(node);

        for (const { term, to } of edges) if (!term && result.indexOf(to!) === -1) scan(to!);
    }

    scan(start);

    return result.sort(cmp);
}

function dfa(graph: NfaEdge[][]): ContentMatch {
    const labeled: Record<string, ContentMatch> = Object.create(null);

    function explore(states: readonly number[]): ContentMatch {
        const out: Array<[NodeType, number[]]> = [];

        states.forEach((node) => {
            graph[node].forEach(({ term, to }) => {
                if (!term) return;

                let set: number[] | undefined;

                for (let i = 0; i < out.length; i++) if (out[i][0] === term) set = out[i][1];

                nullFrom(graph, to!).forEach((n) => {
                    if (!set) out.push([term, (set = [])]);

                    if (set.indexOf(n) === -1) set.push(n);
                });
            });
        });

        const state = (labeled[states.join(',')] = new ContentMatch(states.indexOf(graph.length - 1) > -1));

        for (let i = 0; i < out.length; i++) {
            const next = out[i][1].sort(cmp);

            state.next.push({ type: out[i][0], next: labeled[next.join(',')] || explore(next) });
        }

        return state;
    }

    return explore(nullFrom(graph, 0));
}
