import { Mark, Node as EditorNode } from '@openng/optimus-ui/editorengine';
import type { Schema } from '@openng/optimus-ui/editorengine';
import { isSafeImageSrc, isSafeLinkHref, parseHtml, serializeHtml } from '@openng/optimus-ui/texteditor';
import type { BlockContent } from '@openng/optimus-ui/types/blockeditor';

/** What the editor holds when the value is empty. */
export const EMPTY_BLOCK_DOC: BlockContent = { type: 'doc', content: [{ type: 'paragraph' }] };

/**
 * Builds a node from a tree written by Tiptap or by this editor. What the schema does not know is not an error: an unknown mark is
 * dropped, an unknown node is replaced by its content, and an attribute it does not declare is ignored. What could run code - a link
 * or a picture address - is dropped too.
 */
function nodesFromJson(schema: Schema, json: BlockContent, marks: readonly Mark[]): EditorNode[] {
    if (!json || typeof json !== 'object') return [];

    if (json.type === 'text') {
        if (typeof json.text !== 'string' || !json.text) return [];

        const own = (json.marks ?? []).flatMap((entry) => {
            const type = schema.marks[entry?.type];

            if (!type) return [];

            const attrs = pick(type.spec.attrs, entry.attrs);

            if (entry.type === 'link' && !isSafeLinkHref(String(attrs['href'] ?? ''))) return [];

            return [type.create(attrs)];
        });
        let all = marks;

        for (const mark of own) all = mark.addToSet(all);

        return [schema.text(json.text, all)];
    }

    const found = (json.content ?? []).flatMap((child) => nodesFromJson(schema, child, marks));
    const type = json.type ? schema.nodes[json.type] : undefined;

    if (!type || type.isText) return found;

    // A code block holds text without marks.
    const children = type.isTextblock ? found.map((child) => child.mark(type.allowedMarks(child.marks))) : found;

    const attrs = pick(type.spec.attrs, json.attrs);

    if (json.type === 'image' && !isSafeImageSrc(String(attrs['src'] ?? ''))) return [];

    // A node that cannot hold what it was given - a list without items, say - keeps what fits and is left out when nothing does.
    const created = type.createAndFill(attrs, children.length ? children : undefined);

    if (created) {
        try {
            created.check();

            return [created];
        } catch {
            // Falls through to the plain text of the node below.
        }
    }

    return type.isTextblock
        ? [
              type.create(
                  attrs,
                  children.filter((child) => child.isInline)
              )
          ]
        : children;
}

function pick(spec: Record<string, unknown> | undefined, attrs: Record<string, unknown> | undefined): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const name of Object.keys(spec ?? {})) if (attrs && name in attrs && attrs[name] !== undefined) result[name] = attrs[name];

    return result;
}

/** The document of a tree of nodes. A tree that holds nothing the schema can use is an empty document. */
export function docFromJson(schema: Schema, json: BlockContent): EditorNode {
    const blocks = nodesFromJson(schema, json?.type === 'doc' ? json : { type: 'doc', content: [json] }, Mark.none);
    const doc = blocks.find((node) => node.type === schema.topNodeType);

    if (doc) return doc;

    return schema.topNodeType.createAndFill() as EditorNode;
}

/** The document of a value: a tree of nodes, or HTML. Both are untrusted; the schema and the sanitizer decide what stays. */
export function docFromValue(schema: Schema, value: BlockContent | string | null, document: Document): EditorNode {
    if (value == null || value === '') return docFromJson(schema, EMPTY_BLOCK_DOC);

    if (typeof value === 'string') return parseHtml(schema, value, document);

    return docFromJson(schema, value);
}

/** Whether a document holds nothing: one empty paragraph. */
export function isEmptyDoc(doc: EditorNode): boolean {
    return doc.childCount === 1 && doc.firstChild!.type.name === 'paragraph' && doc.firstChild!.childCount === 0;
}

export function docToJson(doc: EditorNode): BlockContent {
    return doc.toJSON() as BlockContent;
}

export function docToHtml(schema: Schema, doc: EditorNode, document: Document): string {
    return serializeHtml(schema, doc, document);
}

/** The text of a document, with a blank line between blocks. */
export function docToText(doc: EditorNode): string {
    return doc.textBetween(0, doc.content.size, '\n\n', (node) => (node.type.name === 'hardBreak' ? '\n' : ''));
}
