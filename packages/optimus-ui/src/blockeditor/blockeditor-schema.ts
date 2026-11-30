import { Schema } from '@openng/optimus-ui/editorengine';
import type { MarkSpec, NodeSpec } from '@openng/optimus-ui/editorengine';
import { isSafeImageSrc, isSafeLinkHref } from '@openng/optimus-ui/texteditor';

/**
 * The names of the nodes and marks are the ones Tiptap and ProseMirror use (`taskList`, `taskItem`, `horizontalRule`, `strike`),
 * and the HTML each writes is what Tiptap wrote, so a document stored by the older version of the component opens unchanged.
 */
const nodes: Record<string, NodeSpec> = {
    doc: { content: 'block+' },

    paragraph: {
        content: 'inline*',
        group: 'block',
        parseDOM: [{ tag: 'p' }],
        toDOM: () => ['p', 0]
    },

    heading: {
        content: 'inline*',
        group: 'block',
        defining: true,
        attrs: { level: { default: 1 } },
        parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level: Math.min(level, 3) } })),
        toDOM: (node) => [`h${node.attrs['level']}`, 0]
    },

    blockquote: {
        content: 'block+',
        group: 'block',
        defining: true,
        parseDOM: [{ tag: 'blockquote' }],
        toDOM: () => ['blockquote', 0]
    },

    codeBlock: {
        content: 'text*',
        marks: '',
        group: 'block',
        code: true,
        defining: true,
        attrs: { language: { default: null } },
        parseDOM: [
            {
                tag: 'pre',
                preserveWhitespace: 'full',
                getAttrs: (dom: HTMLElement) => {
                    const match = /(?:^|\s)language-(\S+)/.exec(dom.querySelector('code')?.className ?? '');

                    return { language: match ? match[1] : null };
                }
            }
        ],
        toDOM: (node) => ['pre', ['code', node.attrs['language'] ? { class: `language-${node.attrs['language']}` } : {}, 0]]
    },

    horizontalRule: {
        group: 'block',
        parseDOM: [{ tag: 'hr' }],
        toDOM: () => ['hr']
    },

    bulletList: {
        content: 'listItem+',
        group: 'block',
        parseDOM: [{ tag: 'ul', getAttrs: (dom: HTMLElement) => (dom.getAttribute('data-type') === 'taskList' ? false : null) }],
        toDOM: () => ['ul', 0]
    },

    orderedList: {
        content: 'listItem+',
        group: 'block',
        attrs: { start: { default: 1 } },
        parseDOM: [{ tag: 'ol', getAttrs: (dom: HTMLElement) => ({ start: dom.hasAttribute('start') ? Number(dom.getAttribute('start')) || 1 : 1 }) }],
        toDOM: (node) => (node.attrs['start'] === 1 ? ['ol', 0] : ['ol', { start: node.attrs['start'] }, 0])
    },

    listItem: {
        content: 'paragraph block*',
        defining: true,
        parseDOM: [{ tag: 'li', getAttrs: (dom: HTMLElement) => (dom.getAttribute('data-type') === 'taskItem' ? false : null) }],
        toDOM: () => ['li', 0]
    },

    taskList: {
        content: 'taskItem+',
        group: 'block',
        parseDOM: [{ tag: 'ul[data-type="taskList"]', priority: 60 }],
        toDOM: () => ['ul', { 'data-type': 'taskList' }, 0]
    },

    taskItem: {
        content: 'paragraph block*',
        defining: true,
        attrs: { checked: { default: false } },
        parseDOM: [
            {
                tag: 'li[data-type="taskItem"]',
                priority: 60,
                // The label that holds the checkbox is not content; the text is in the `div` after it.
                contentElement: (dom) => (dom.querySelector(':scope > div') as HTMLElement | null) ?? dom,
                getAttrs: (dom: HTMLElement) => ({ checked: dom.getAttribute('data-checked') === 'true' })
            }
        ],
        toDOM: (node) => ['li', { 'data-checked': node.attrs['checked'] ? 'true' : 'false', 'data-type': 'taskItem' }, ['label', ['input', { type: 'checkbox', checked: node.attrs['checked'] ? 'checked' : null }], ['span']], ['div', 0]]
    },

    image: {
        group: 'block',
        atom: true,
        draggable: true,
        attrs: { src: {}, alt: { default: null }, title: { default: null } },
        parseDOM: [
            {
                tag: 'img[src]',
                getAttrs: (dom: HTMLElement) => {
                    const src = dom.getAttribute('src') ?? '';

                    // A picture whose address could run something is dropped, and does not come back out through the HTML.
                    return isSafeImageSrc(src) ? { src, alt: dom.getAttribute('alt'), title: dom.getAttribute('title') } : false;
                }
            }
        ],
        toDOM: (node) => ['img', { src: node.attrs['src'], alt: node.attrs['alt'], title: node.attrs['title'] }]
    },

    hardBreak: {
        inline: true,
        group: 'inline',
        selectable: false,
        parseDOM: [{ tag: 'br' }],
        toDOM: () => ['br']
    },

    text: { group: 'inline' }
};

const marks: Record<string, MarkSpec> = {
    bold: {
        parseDOM: [{ tag: 'strong' }, { tag: 'b', getAttrs: (dom: HTMLElement) => dom.style.fontWeight !== 'normal' && null }, { style: 'font-weight=bold' }, { style: 'font-weight=700' }],
        toDOM: () => ['strong', 0]
    },
    italic: {
        parseDOM: [{ tag: 'em' }, { tag: 'i', getAttrs: (dom: HTMLElement) => dom.style.fontStyle !== 'normal' && null }, { style: 'font-style=italic' }],
        toDOM: () => ['em', 0]
    },
    underline: {
        parseDOM: [{ tag: 'u' }, { style: 'text-decoration=underline' }],
        toDOM: () => ['u', 0]
    },
    strike: {
        parseDOM: [{ tag: 's' }, { tag: 'del' }, { tag: 'strike' }, { style: 'text-decoration=line-through' }],
        toDOM: () => ['s', 0]
    },
    code: {
        code: true,
        excludes: '_',
        parseDOM: [{ tag: 'code' }],
        toDOM: () => ['code', 0]
    },
    link: {
        inclusive: false,
        attrs: { href: {}, target: { default: '_blank' }, rel: { default: 'noopener noreferrer nofollow' } },
        parseDOM: [
            {
                tag: 'a[href]',
                getAttrs: (dom: HTMLElement) => {
                    const href = dom.getAttribute('href') ?? '';

                    // The words stay and the link goes: deleting what the user wrote would lose content, an unsafe address must not stay.
                    return isSafeLinkHref(href) ? { href } : false;
                }
            }
        ],
        toDOM: (mark) => ['a', { href: mark.attrs['href'], target: mark.attrs['target'], rel: mark.attrs['rel'] }, 0]
    }
};

/** The schema of a block editor: the blocks of the slash menu, and the marks of the toolbar over a selection. */
export function createBlockSchema(): Schema {
    return new Schema({ nodes, marks });
}
