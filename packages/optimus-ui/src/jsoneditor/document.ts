import { getNodePath, parseTree, printParseErrorCode, type Node, type ParseError } from 'jsonc-parser';
import type { JsonEditorIssue, JsonValue } from '@openng/optimus-ui/types/jsoneditor';

export interface Draft {
    text: string;
    root?: Node;
    value?: JsonValue;
    issue?: JsonEditorIssue;
}

export function parseDocument(text: string, validate?: (value: JsonValue) => string | null | undefined): Draft {
    const fail = (message: string, offset = 0): Draft => {
        const lines = text.slice(0, offset).split('\n');
        return { text, issue: { message, offset, line: lines.length, column: lines[lines.length - 1].length + 1 } };
    };
    const errors: ParseError[] = [];
    let root: Node | undefined;
    try {
        root = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false });
    } catch {
        return fail('JSON nesting is too deep');
    }
    const first = errors[0];
    if (first)
        return fail(
            printParseErrorCode(first.error)
                .replace(/([a-z])([A-Z])/g, '$1 $2')
                .toLowerCase(),
            first.offset
        );
    if (!root) return fail('Enter a JSON value');
    const pending = [{ node: root, depth: 0 }];
    while (pending.length) {
        const { node, depth } = pending.pop()!;
        if (depth > 256) return fail('Maximum nesting depth exceeded', node.offset);
        if (node.type === 'number' && !Number.isFinite(node.value)) return fail('Number out of range', node.offset);
        if (node.type === 'object') {
            const keys = new Set<string>();
            for (const prop of node.children ?? []) {
                const key = prop.children![0];
                if (keys.has(key.value)) return fail('Duplicate key ' + JSON.stringify(key.value), key.offset);
                keys.add(key.value);
            }
        }
        for (const child of node.children ?? []) pending.push({ node: child, depth: depth + 1 });
    }
    let value: JsonValue;
    try {
        value = JSON.parse(text);
    } catch {
        return fail('Invalid JSON');
    }
    const message = validate?.(value);
    return message ? { ...fail(message), root } : { text, root, value };
}

export const source = (text: string, node: Node) => text.slice(node.offset, node.offset + node.length);

// Retain the original number and string tokens, including arbitrary precision literals.
export function renderDocument(text: string, node: Node, indent: number, sort = false, level = 0): string {
    if (!node.children?.length) return node.type === 'array' ? '[]' : node.type === 'object' ? '{}' : source(text, node);
    if (node.type === 'property') return source(text, node.children[0]) + (indent ? ': ' : ':') + renderDocument(text, node.children[1], indent, sort, level);
    const array = node.type === 'array';
    const items =
        sort && !array
            ? [...node.children].sort((a, b) => {
                  const x = a.children![0].value,
                      y = b.children![0].value;
                  return x < y ? -1 : x > y ? 1 : 0;
              })
            : node.children;
    const pad = (depth: number) => (indent ? '\n' + ' '.repeat(indent * depth) : '');
    return (array ? '[' : '{') + pad(level + 1) + items.map((child) => renderDocument(text, child, indent, sort, level + 1)).join(',' + pad(level + 1)) + pad(level) + (array ? ']' : '}');
}

export interface JsonRow {
    node: Node;
    key: string;
    path: string;
    depth: number;
    branch: boolean;
    open: boolean;
    raw: string;
}

export function rowsFor(draft: Draft, collapsed: ReadonlySet<string>, query: string): JsonRow[] {
    const rows: JsonRow[] = [];
    const match = query.trim().toLowerCase();
    function visit(node: Node, key: string, depth: number): void {
        const path = JSON.stringify(getNodePath(node));
        const branch = node.type === 'object' || node.type === 'array';
        const raw = branch ? '' : source(draft.text, node);
        const open = !!match || !collapsed.has(path);
        const index = rows.length;
        rows.push({ node, key, path, depth, branch, open, raw });
        if (branch && open) node.children?.forEach((child, i) => (child.type === 'property' ? visit(child.children![1], child.children![0].value, depth + 1) : visit(child, String(i), depth + 1)));
        if (match && rows.length === index + 1 && !(key + ' ' + raw).toLowerCase().includes(match)) rows.pop();
    }
    if (draft.root) visit(draft.root, '', 0);
    return rows;
}

// Edits use offsets, never property assignments on consumer objects.
export function removeNode(text: string, node: Node): string {
    const entry = node.parent?.type === 'property' ? node.parent : node;
    const siblings = entry.parent!.children!;
    const index = siblings.indexOf(entry);
    const before = siblings[index - 1],
        after = siblings[index + 1];
    const start = before ? before.offset + before.length : entry.offset;
    const end = !before && after ? after.offset : entry.offset + entry.length;
    return text.slice(0, start) + text.slice(end);
}

export function appendNode(text: string, node: Node): string {
    const children = node.children ?? [];
    let item = 'null';
    if (node.type === 'object') {
        const keys = new Set(children.map((c) => c.children![0].value));
        let key = 'key';
        for (let i = 2; keys.has(key); i++) key = 'key' + i;
        item = JSON.stringify(key) + ': null';
    }
    const at = node.offset + node.length - 1;
    return text.slice(0, at) + (children.length ? ', ' : '') + item + text.slice(at);
}
