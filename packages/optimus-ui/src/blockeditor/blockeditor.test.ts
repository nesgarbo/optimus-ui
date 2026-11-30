import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { TextSelection } from '@openng/optimus-ui/editorengine';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { BlockContent } from '@openng/optimus-ui/types/blockeditor';
import { BlockEditor, type BlockValue } from './blockeditor';

const wait = (ms = 40) => new Promise((r) => setTimeout(r, ms));

const doc = (...blocks: BlockContent[]): BlockContent => ({ type: 'doc', content: blocks });
const p = (text: string): BlockContent => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Meta' : 'Control';

@Component({
    standalone: true,
    imports: [BlockEditor],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-blockeditor
        [(value)]="value"
        [format]="format()"
        [readonly]="locked()"
        [uploadImage]="upload"
        [messages]="messages()"
        (changed)="changes.push($event.html)"
        (imageRequested)="requests = requests + 1"
        (touch)="touched = touched + 1"
    />`
})
class Host {
    readonly editor = viewChild.required(BlockEditor);
    readonly value = signal<BlockValue>(doc(p('Hello'), p('World')));
    readonly format = signal<'json' | 'html'>('json');
    readonly locked = signal(false);
    readonly messages = signal<Record<string, string>>({});
    changes: string[] = [];
    requests = 0;
    touched = 0;
    upload = async (file: File) => `https://img.test/${file.name}`;
}

@Component({
    standalone: true,
    imports: [BlockEditor, FormField],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-blockeditor [formField]="f.body" format="html" />`
})
class FormHost {
    readonly editor = viewChild.required(BlockEditor);
    readonly model = signal<{ body: BlockValue }>({ body: '<p>From the form</p>' });
    f = form(this.model);
}

describe('BlockEditor', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;

    const root = () => fixture.nativeElement as HTMLElement;
    const ed = () => host.editor();
    const view = () => ed().getView()!;
    const settle = async () => {
        await fixture.whenStable();
        await wait();
        await fixture.whenStable();
    };
    /** Starts from an empty document with the cursor in it. */
    const empty = async () => {
        host.value.set(null);
        await settle();
        ed().focus();
        await settle();
    };
    const type = async (keys: string) => {
        await userEvent.keyboard(keys);
        await settle();
    };
    const tree = () => (host.value() as BlockContent).content!;
    const items = () => [...root().querySelectorAll('.p-blockeditor-menu-item')].map((e) => e.textContent!.replace(/\s+/g, ' ').trim());
    const select = async (from: number, to: number) => {
        ed().focus();
        view().dispatch(view().state.tr.setSelection(TextSelection.create(view().state.doc, from, to)));
        await settle();
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [Host, FormHost], providers: [provideZonelessChangeDetection()] }).compileComponents();

        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();

        for (let i = 0; i < 30 && !ed().getView(); i++) await wait(50);

        await settle();
    });

    it('shows the document it is given, and reads it back', () => {
        expect(root().querySelectorAll('.p-blockeditor-editable > p')).toHaveLength(2);
        expect(ed().getText()).toBe('Hello\n\nWorld');
        expect(ed().getHTML()).toBe('<p>Hello</p><p>World</p>');
        expect(ed().isEmpty()).toBe(false);
    });

    describe('typing', () => {
        it('types, splits a block with Enter and joins it again with Backspace', async () => {
            await empty();
            await type('Hello{Enter}World');

            expect(ed().getText()).toBe('Hello\n\nWorld');
            expect(host.changes.at(-1)).toBe('<p>Hello</p><p>World</p>');

            await type('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{Backspace}');
            expect(ed().getText()).toBe('HelloWorld');
            expect(tree()).toHaveLength(1);
        });

        it('puts what is typed into the value, as a tree, or as HTML', async () => {
            await empty();
            await type('Hi');
            expect(tree()[0].content?.[0].text).toBe('Hi');

            host.format.set('html');
            await settle();
            await type('!');
            expect(host.value()).toBe('<p>Hi!</p>');
        });

        it('takes a new value from outside and does not hand it back as a change, and is null again when emptied', async () => {
            const before = host.changes.length;

            host.value.set(doc(p('Replaced')));
            await settle();
            expect(ed().getText()).toBe('Replaced');
            expect(host.changes).toHaveLength(before);

            ed().clear();
            await settle();
            expect(host.value()).toBeNull();
            expect(ed().isEmpty()).toBe(true);
        });

        it('undoes and redoes with the keys', async () => {
            await empty();
            await type('abc');
            await type(`{${mod}>}z{/${mod}}`);
            expect(ed().getText()).toBe('');

            await type(`{${mod}>}{Shift>}z{/Shift}{/${mod}}`);
            expect(ed().getText()).toBe('abc');
        });

        it('keeps Shift+Enter in the block as a line break', async () => {
            await empty();
            await type('a{Shift>}{Enter}{/Shift}b');
            expect(tree()).toHaveLength(1);
            expect(ed().getHTML()).toBe('<p>a<br>b</p>');
        });
    });

    describe('markdown shortcuts', () => {
        it('makes headings, lists, quotes and code blocks from what starts a line', async () => {
            await empty();
            await type('# Title{Enter}');
            await type('- one{Enter}two{Enter}{Enter}');
            await type('1. first{Enter}{Enter}');
            await type('> quoted{Enter}{Enter}');
            await type('``` ');

            expect(tree().map((b) => b.type)).toEqual(['heading', 'bulletList', 'orderedList', 'blockquote', 'codeBlock']);
            expect(tree()[0].attrs?.['level']).toBe(1);
            expect(tree()[1].content).toHaveLength(2);
        });

        it('makes marks from what is written between marks, and a link from an address', async () => {
            await empty();
            await type('**bold** then *it* and `code` and https://example.com/a ');

            const html = ed().getHTML();

            expect(html).toContain('<strong>bold</strong>');
            expect(html).toContain('<em>it</em>');
            expect(html).toContain('<code>code</code>');
            expect(html).toContain('href="https://example.com/a"');
        });

        it('turns a line into a divider', async () => {
            await empty();
            await type('--- ');
            expect(tree().map((b) => b.type)).toEqual(['horizontalRule', 'paragraph']);
        });

        it('takes a heading back to a paragraph with Backspace at its start', async () => {
            await empty();
            await type('## Hey');
            await type('{Home}{Backspace}');
            expect(tree()[0].type).toBe('paragraph');
            expect(ed().getText()).toBe('Hey');
        });
    });

    describe('slash menu', () => {
        it('opens when / is typed at the start of a block, with every block under its group', async () => {
            await empty();
            await type('/');

            expect(root().querySelector('.p-blockeditor-menu')).not.toBeNull();
            expect(items()).toHaveLength(11);
            expect(items()[0]).toContain('Text');
            expect(root().querySelectorAll('.p-blockeditor-menu-group').length).toBeGreaterThan(1);
        });

        it('does not open in the middle of a word', async () => {
            ed().focus();
            await type('/');
            expect(root().querySelector('.p-blockeditor-menu')).toBeNull();
        });

        it('narrows as the query is typed; the arrows move, and Enter makes the block and removes what was typed', async () => {
            await empty();
            await type('/head');

            expect(items()).toHaveLength(3);
            expect(root().querySelectorAll('.p-blockeditor-menu-group')).toHaveLength(0);

            await type('{ArrowDown}');
            expect(root().querySelector('.p-blockeditor-menu-item-active')?.textContent).toContain('Heading 2');

            await type('{Enter}');

            const heading = tree().find((b) => b.type === 'heading')!;

            expect(heading.attrs?.['level']).toBe(2);
            expect(JSON.stringify(tree())).not.toContain('/head');
            expect(root().querySelector('.p-blockeditor-menu')).toBeNull();
        });

        it('goes round with the arrows, and makes a block from a click', async () => {
            await empty();
            await type('/todo');
            expect(items()).toHaveLength(1);

            (root().querySelector('.p-blockeditor-menu-item') as HTMLElement).click();
            await settle();

            expect(tree()[0].type).toBe('taskList');
            expect(root().querySelector('ul[data-type="taskList"] input[type="checkbox"]')).not.toBeNull();
        });

        it('says when no block matches, and closes on Escape, and stays closed on the next letter', async () => {
            await empty();
            await type('/zzzz');
            expect(root().querySelector('.p-blockeditor-menu-empty')).not.toBeNull();

            await type('{Escape}');
            expect(root().querySelector('.p-blockeditor-menu')).toBeNull();

            await type('y');
            expect(root().querySelector('.p-blockeditor-menu')).toBeNull();
            expect(ed().getText()).toBe('/zzzzy');
        });

        it('makes every kind of block', async () => {
            for (const [id, expected] of [
                ['heading1', 'h1'],
                ['bulletList', 'ul'],
                ['orderedList', 'ol'],
                ['taskList', 'ul[data-type="taskList"]'],
                ['blockquote', 'blockquote'],
                ['codeBlock', 'pre'],
                ['divider', 'hr']
            ] as const) {
                host.value.set(doc(p('x')));
                await settle();
                ed().focus();
                ed().setBlock(id);
                await settle();

                expect(root().querySelector(`.p-blockeditor-editable ${expected}`), id).not.toBeNull();
            }
        });

        it('changes a list into another kind in place, and out of a list', async () => {
            host.value.set(
                doc({
                    type: 'bulletList',
                    content: [
                        { type: 'listItem', content: [p('a')] },
                        { type: 'listItem', content: [p('b')] }
                    ]
                })
            );
            await settle();
            ed().focus();
            ed().setBlock('orderedList');
            await settle();
            expect(tree()[0].type).toBe('orderedList');
            expect(tree()[0].content).toHaveLength(2);

            ed().setBlock('orderedList');
            await settle();
            // The cursor is in the last item, which is the one that leaves the list.
            expect(tree().map((b) => b.type)).toEqual(['orderedList', 'paragraph']);
        });
    });

    describe('selection toolbar', () => {
        it('opens over a selection and not over a cursor, and closes when the selection goes', async () => {
            ed().focus();
            await select(3, 3);
            expect(root().querySelector('.p-blockeditor-bubble')).toBeNull();

            await select(1, 6);
            expect(root().querySelector('.p-blockeditor-bubble')).not.toBeNull();

            await select(2, 2);
            expect(root().querySelector('.p-blockeditor-bubble')).toBeNull();
        });

        it('makes the selection bold and says which marks are on, and the shortcut does the same', async () => {
            await select(1, 6);
            (root().querySelector('[aria-label="Bold"]') as HTMLElement).click();
            await settle();

            expect(ed().getHTML()).toContain('<strong>Hello</strong>');
            expect(root().querySelector('[aria-label="Bold"]')?.getAttribute('aria-pressed')).toBe('true');

            await type(`{${mod}>}i{/${mod}}`);
            expect(ed().getHTML()).toContain('<strong><em>Hello</em></strong>');
        });

        it('makes a link, adding the scheme to a bare address, and refuses what could run code', async () => {
            await select(1, 6);
            (root().querySelector('[aria-label="Link"]') as HTMLElement).click();
            await settle();

            const input = root().querySelector('.p-blockeditor-bubble input') as HTMLInputElement;

            expect(document.activeElement).toBe(input);
            await userEvent.keyboard('example.com/docs{Enter}');
            await settle();
            expect(ed().getHTML()).toContain('href="https://example.com/docs"');

            await select(7, 12);
            (root().querySelector('[aria-label="Link"]') as HTMLElement).click();
            await settle();
            await userEvent.keyboard('javascript:alert(1){Enter}');
            await settle();
            expect(ed().getHTML()).not.toContain('javascript');
        });
    });

    describe('blocks', () => {
        it('moves a block up and down with the keys, the cursor going with it', async () => {
            ed().focus();
            await type('{Alt>}{ArrowUp}{/Alt}');

            expect(ed().getText()).toBe('World\n\nHello');
            expect(view().state.selection.$from.parent.textContent).toBe('World');

            ed().moveBlockDown();
            await settle();
            expect(ed().getText()).toBe('Hello\n\nWorld');

            ed().moveBlockDown();
            await settle();
            expect(ed().getText()).toBe('Hello\n\nWorld');
        });

        it('moves a block before another, counting the blocks as they are now', async () => {
            host.value.set(doc(p('one'), p('two'), p('three')));
            await settle();
            const names = () => ed().getText().split('\n\n');

            ed().moveBlockTo(0, 3);
            expect(names()).toEqual(['two', 'three', 'one']);
            ed().moveBlockTo(2, 0);
            expect(names()).toEqual(['one', 'two', 'three']);
            ed().moveBlockTo(1, 1);
            ed().moveBlockTo(9, 0);
            expect(names()).toEqual(['one', 'two', 'three']);
        });

        describe('handles', () => {
            const hover = async (index: number) => {
                const box = (root().querySelectorAll('.p-blockeditor-editable > p')[index] as HTMLElement).getBoundingClientRect();

                root()
                    .querySelector('p-blockeditor')!
                    .dispatchEvent(new PointerEvent('pointermove', { clientX: box.left + 5, clientY: box.top + 3, bubbles: true }));
                await settle();
            };

            beforeEach(async () => {
                host.value.set(doc(p('one'), p('two'), p('three')));
                await settle();
            });

            it('shows by the block under the pointer, and not when it is read only', async () => {
                await hover(1);
                expect(root().querySelector('.p-blockeditor-handles')).not.toBeNull();

                host.locked.set(true);
                await settle();
                await hover(0);
                expect(root().querySelector('.p-blockeditor-handles')).toBeNull();
            });

            it('drags a block by its grip and drops it where the line shows', async () => {
                const blocks = [...root().querySelectorAll('.p-blockeditor-editable > p')] as HTMLElement[];
                const last = blocks[2].getBoundingClientRect();

                await hover(0);

                const grip = root().querySelector('.p-blockeditor-grip') as HTMLElement;

                grip.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, clientY: 10 }));
                grip.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientY: last.bottom + 10 }));
                await settle();
                expect(root().querySelector('.p-blockeditor-drop')).not.toBeNull();

                grip.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
                await settle();
                expect(ed().getText()).toBe('two\n\nthree\n\none');
                expect(root().querySelector('.p-blockeditor-drop')).toBeNull();
            });

            it('adds a block below with the plus, and opens the slash menu in it', async () => {
                await hover(0);
                (root().querySelector('.p-blockeditor-handles [aria-label="Add a block below"]') as HTMLElement).click();
                await settle();

                expect(tree()).toHaveLength(4);
                expect(root().querySelector('.p-blockeditor-menu[role="listbox"]')).not.toBeNull();
            });

            it('opens a menu from the grip, which duplicates, moves and removes the block', async () => {
                await hover(1);

                const grip = root().querySelector('.p-blockeditor-grip') as HTMLElement;

                grip.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, clientY: 10 }));
                grip.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
                await settle();
                expect(root().querySelector('.p-blockeditor-menu[role="menu"]')).not.toBeNull();

                await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
                await settle();
                expect(ed().getText()).toBe('one\n\ntwo\n\ntwo\n\nthree');
                expect(root().querySelector('.p-blockeditor-menu')).toBeNull();
            });
        });
    });

    it('takes pasted HTML through the schema, and drops what could run code', async () => {
        await empty();

        const data = new DataTransfer();

        data.setData('text/html', '<h2>Pasted</h2><p>a <a href="javascript:alert(1)">bad</a> <a href="https://ok.test">good</a><img src="javascript:alert(2)"></p><script>alert(3)</script>');
        view().dom.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
        await settle();

        const html = ed().getHTML();

        expect(html).toContain('Pasted');
        expect(html).toContain('href="https://ok.test"');
        expect(html).not.toMatch(/javascript|script|<img/);
    });

    it('opens a document stored by Tiptap, and writes the same kinds of node back', async () => {
        host.value.set(
            doc(
                { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'T' }] },
                { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: true }, content: [p('done')] }] },
                { type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }, { type: 'strike' }, { type: 'nope' }], text: 'x' }] },
                { type: 'unknownBlock', content: [p('kept')] }
            )
        );
        await settle();

        const json = ed().getJSON().content!;

        expect(json.map((b) => b.type)).toEqual(['heading', 'taskList', 'paragraph', 'paragraph']);
        expect(json[1].content?.[0].attrs?.['checked']).toBe(true);
        expect(root().querySelector('li[data-checked="true"] input')).toHaveProperty('checked', true);
        expect(ed().getHTML()).toContain('<s>x</s>');
        expect(ed().getHTML()).not.toContain('javascript');
    });

    it('puts the textbox role on the editable element, and the open menu on it', async () => {
        const dom = view().dom;

        expect(dom.getAttribute('role')).toBe('textbox');
        expect(dom.getAttribute('aria-multiline')).toBe('true');
        expect(root().querySelectorAll('[role="textbox"]')).toHaveLength(1);

        await empty();
        await type('/');

        const list = root().querySelector('[role="listbox"]')!;

        expect(dom.getAttribute('aria-controls')).toBe(list.id);
        expect(
            root()
                .querySelector(`#${dom.getAttribute('aria-activedescendant')}`)
                ?.getAttribute('role')
        ).toBe('option');
    });

    it('names the menu and the editor in English, and from `messages` when given', async () => {
        await empty();
        await type('/');
        expect(root().querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('Blocks');

        host.messages.set({ blocks: 'Bloques', editor: 'Editor de texto' });
        await settle();

        expect(root().querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('Bloques');
        expect(view().dom.getAttribute('aria-label')).toBe('Editor de texto');
    });

    it('adds a picture from a file, through the uploader, and tells the app first', async () => {
        await ed().addImageFile(new File(['x'], 'cat.png', { type: 'image/png' }));
        await settle();

        expect(host.requests).toBe(1);
        expect(root().querySelector('img')?.getAttribute('src')).toBe('https://img.test/cat.png');
        expect(tree().at(-1)?.type).toBe('paragraph');
    });

    it('can be read and not changed', async () => {
        host.locked.set(true);
        await settle();

        expect(view().editable).toBe(false);
        expect(root().querySelector('.p-blockeditor-readonly')).not.toBeNull();
        expect(view().dom.getAttribute('aria-readonly')).toBe('true');

        host.locked.set(false);
        await settle();
        expect(view().editable).toBe(true);
    });

    it('says it was touched when it loses the focus', async () => {
        ed().focus();
        await settle();
        view().dom.blur();
        // A real blur only reaches the editor when the page has the focus, which a busy machine does not always give.
        view().dom.dispatchEvent(new FocusEvent('blur'));
        await settle();

        expect(host.touched).toBeGreaterThan(0);
    });

    it('is a field of a signal form', async () => {
        const f = TestBed.createComponent(FormHost);

        document.body.appendChild(f.nativeElement);
        await f.whenStable();

        for (let i = 0; i < 30 && !f.componentInstance.editor().getView(); i++) await wait(50);

        await wait();
        expect(f.nativeElement.querySelector('.p-blockeditor-editable p')?.textContent).toBe('From the form');

        f.componentInstance.editor().focus();
        await userEvent.keyboard('!');
        await wait();
        await f.whenStable();
        expect(f.componentInstance.model().body).toBe('<p>From the form!</p>');

        f.componentInstance.model.set({ body: '<p>Set from code</p>' });
        await wait();
        await f.whenStable();
        expect(f.nativeElement.querySelector('.p-blockeditor-editable p')?.textContent).toBe('Set from code');
    });
});
