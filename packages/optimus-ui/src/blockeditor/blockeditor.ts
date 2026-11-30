import { isPlatformBrowser } from '@angular/common';
import {
    afterNextRender,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    forwardRef,
    inject,
    input,
    model,
    NgModule,
    output,
    PLATFORM_ID,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { SharedModule } from '@openng/optimus-ui/api';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { dropCursor, EditorState, EditorView, gapCursor, history, redo, Selection, TextSelection, undo } from '@openng/optimus-ui/editorengine';
import type { Command } from '@openng/optimus-ui/editorengine';
import { isSafeImageSrc } from '@openng/optimus-ui/texteditor';
import type { BlockChangeEvent, BlockCommand, BlockContent, BlockEditorMessages, BlockEditorPassThrough, BlockFormat, BlockImageRequest } from '@openng/optimus-ui/types/blockeditor';
import { DEFAULT_BLOCK_COMMANDS, filterCommands, normalizeUrl, stepIndex } from './block-commands';
import { BlockEditorBubble } from './blockeditor-bubble';
import { addParagraphAfter, blockKindCommand, chain, duplicateBlock, insertBlock, linkHref, markStateOf, moveBlockBy, moveBlockTo, NO_MARKS, removeBlock, setLink, toggleMarkNamed, unsetLink } from './blockeditor-commands';
import type { BlockMarkName, BlockMarkState } from './blockeditor-commands';
import { BlockEditorHandles } from './blockeditor-handles';
import { BlockEditorMenu } from './blockeditor-menu';
import type { BlockMenuAnchor } from './blockeditor-menu';
import { blockKeymap, dismissSlash, markdownRules, placeholderPlugin, slashPlugin, TaskItemView } from './blockeditor-plugins';
import type { SlashMatch } from './blockeditor-plugins';
import { createBlockSchema } from './blockeditor-schema';
import { docFromValue, docToHtml, docToJson, docToText, EMPTY_BLOCK_DOC, isEmptyDoc } from './blockeditor-serialize';
import { BlockEditorStyle } from './style/blockeditorstyle';

export const BLOCKEDITOR_VALUE_ACCESSOR: any = {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => BlockEditor),
    multi: true
};

/** What the slash menu is doing. */
interface SlashUi {
    match: SlashMatch;
    query: string;
    items: BlockCommand[];
    index: number;
    anchor: BlockMenuAnchor;
}

interface BubbleUi {
    x: number;
    y: number;
    placement: 'top' | 'bottom';
}

interface BlockMenuUi {
    index: number;
    block: number;
    anchor: BlockMenuAnchor;
}

/** A value the editor can hold. */
export type BlockValue = BlockContent | string | null;

let nextId = 0;

const MESSAGES: BlockEditorMessages = {
    editor: 'Editor',
    dragHandle: 'Drag to move the block, click for its menu',
    addBlock: 'Add a block below',
    blockMenu: 'Block',
    moveUp: 'Move up',
    moveDown: 'Move down',
    duplicate: 'Duplicate',
    delete: 'Delete',
    format: 'Format',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strikethrough: 'Strikethrough',
    code: 'Code',
    link: 'Link',
    linkPlaceholder: 'Paste a link',
    linkAddress: 'Link address',
    apply: 'Apply',
    remove: 'Remove',
    blocks: 'Blocks',
    noBlocks: 'No blocks match',
    startFailed: 'The editor could not be started',
    pictureAddFailed: 'The picture could not be added',
    pictureUnreadable: 'The picture could not be read'
};

/**
 * BlockEditor is a block-based editor, on the editing engine of the library.
 *
 * Every paragraph, heading, list, to-do, quote, code block or picture is a block. Typing `/` at the start of a line opens a menu
 * to turn it into another kind; selecting text opens a toolbar for bold, italic, underline, strike, code and links; a handle by each
 * block adds one below it, drags it, or opens its menu; Alt + the arrow keys move the block. The value is the document as a tree
 * (`format="json"`, the default) or as HTML, and binds to a signal form with `[formField]`, to a classic form, or two-way with
 * `[(value)]`.
 *
 * @group Components
 */
@Component({
    selector: 'p-blockeditor',
    standalone: true,
    imports: [SharedModule, Bind, BlockEditorBubble, BlockEditorHandles, BlockEditorMenu],
    template: `
        <div #content [class]="cx('content')" [pBind]="ptm('content')"></div>
        @if (!locked() && handle(); as h) {
            <p-blockeditor-handles
                [pBind]="ptm('handles')"
                [text]="text()"
                [y]="h.y"
                [menuOpen]="!!blockMenu()"
                (add)="addBelow(h.index)"
                (gripDown)="onGripDown($event)"
                (gripMove)="onGripMove($event)"
                (gripUp)="onGripUp($event)"
                (gripKey)="onGripKey($event)"
            />
        }
        @if (dropLine() !== null) {
            <div class="p-blockeditor-drop" [style.top.px]="dropLine()"></div>
        }
        @if (bubble(); as b) {
            <p-blockeditor-bubble
                [pBind]="ptm('bubble')"
                [text]="text()"
                [marks]="activeMarks()"
                [x]="b.x"
                [y]="b.y"
                [placement]="b.placement"
                [href]="linkValue()"
                [(linking)]="linking"
                (toggle)="toggle($event)"
                (startLink)="startLink()"
                (apply)="applyLink($event)"
                (remove)="removeLink()"
                (cancel)="cancelLink()"
            />
        }
        @if (slash(); as s) {
            <p-blockeditor-menu
                [pBind]="ptm('slash')"
                role="listbox"
                [menuId]="slashId"
                [label]="text().blocks"
                [items]="s.items"
                [active]="s.index"
                [grouped]="!s.query"
                [anchor]="s.anchor"
                [emptyText]="text().noBlocks"
                (hover)="hoverSlash($event)"
                (choose)="runSlash($event)"
            />
        }
        @if (blockMenu(); as m) {
            <p-blockeditor-menu
                #blockMenuRef
                role="menu"
                [focusable]="true"
                [menuId]="blockMenuId"
                [label]="text().blockMenu"
                [attr.aria-activedescendant]="blockMenuId + '-' + m.index"
                [items]="blockMenuItems()"
                [active]="m.index"
                [grouped]="false"
                [anchor]="m.anchor"
                (hover)="hoverBlockMenu($event)"
                (choose)="runBlockMenu($event)"
                (keydown)="onBlockMenuKey($event)"
                (focusout)="onBlockMenuBlur($event)"
            />
        }
        <input #imageInput type="file" accept="image/*" hidden (change)="onImagePicked($event)" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [BlockEditorStyle, BLOCKEDITOR_VALUE_ACCESSOR, { provide: PARENT_INSTANCE, useExisting: BlockEditor }],
    host: { '[class]': 'cx("root")', 'data-scope': 'blockeditor', 'data-part': 'root', '(pointermove)': 'onHostMove($event)', '(pointerleave)': 'onHostLeave()' },
    hostDirectives: [Bind]
})
export class BlockEditor extends BaseEditableHolder<BlockEditorPassThrough> {
    componentName = 'BlockEditor';

    /** @internal */
    _componentStyle = inject(BlockEditorStyle);

    private readonly bindDirectiveInstance = inject(Bind, { self: true });
    private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
    private readonly destroyRef = inject(DestroyRef);
    private readonly contentRef = viewChild.required<ElementRef<HTMLElement>>('content');
    private readonly imageInput = viewChild.required<ElementRef<HTMLInputElement>>('imageInput');
    private readonly blockMenuRef = viewChild('blockMenuRef', { read: ElementRef });

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    // ---------------------------------------------------------------------------------------------
    // Props
    // ---------------------------------------------------------------------------------------------

    /**
     * The document: a tree of nodes, or HTML, as `format` says. Supports `[(value)]`, `[formField]`, `formControl` and `ngModel`.
     * @group Props
     */
    readonly value = model<BlockValue>(null);
    /**
     * How `value` is held: `json` is a tree of nodes, `html` is a string.
     * @group Props
     */
    readonly format = input<BlockFormat>('json');
    /**
     * Text shown in an empty block.
     * @group Props
     */
    readonly placeholder = input("Type '/' for blocks");
    /**
     * Replaces the texts the editor shows and announces. Entries left out keep the English default.
     * @group Props
     */
    readonly messages = input<Partial<BlockEditorMessages>>({});
    /** The text, with the replacements the `messages` input makes. @internal */
    readonly text = computed<BlockEditorMessages>(() => ({ ...MESSAGES, ...this.messages() }));
    /**
     * The entries of the slash menu. Defaults to text, three headings, three lists, a quote, code, a divider and an image.
     * @group Props
     */
    readonly commands = input<BlockCommand[]>(DEFAULT_BLOCK_COMMANDS);
    /**
     * Lets the document be read and not changed.
     * @group Props
     */
    readonly readonly = input(false, { transform: booleanAttribute });
    /**
     * Shows the toolbar that opens over a selection.
     * @group Props
     */
    readonly bubbleMenu = input(true, { transform: booleanAttribute });
    /**
     * Shows the handles by a block, to add, drag or open the menu of the block.
     * @group Props
     */
    readonly blockHandles = input(true, { transform: booleanAttribute });
    /**
     * Sends a chosen picture somewhere and returns its URL. Without it the picture is embedded in the document as a data URL.
     * @group Props
     */
    readonly uploadImage = input<((file: File) => Promise<string>) | undefined>(undefined);
    /**
     * Focuses the editor when it is ready.
     * @group Props
     */
    readonly autofocus = input(false, { transform: booleanAttribute });
    /**
     * Name for assistive technology.
     * @group Props
     */
    readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

    // ---------------------------------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------------------------------

    /**
     * Emitted when the editor is ready, with its view.
     * @group Emits
     */
    readonly ready = output<EditorView>();
    /**
     * Emitted when the document changes.
     * @group Emits
     */
    readonly changed = output<BlockChangeEvent>();
    /**
     * Emitted when a picture is chosen, before it is added. Set `url` to put another address on it.
     * @group Emits
     */
    readonly imageRequested = output<BlockImageRequest>();
    /**
     * Emitted when the control loses focus, for signal forms.
     * @group Emits
     */
    readonly touch = output<void>();
    /**
     * Emitted when the editor could not start.
     * @group Emits
     */
    readonly failed = output<string>();

    /** `true` when nothing can be changed. @internal */
    readonly locked = computed(() => this.readonly() || this.$disabled());
    /** `true` while the editor has the focus. @internal */
    readonly focused = signal(false);
    /** `true` when the document has nothing in it. */
    readonly isEmpty = signal(true);

    protected readonly bubble = signal<BubbleUi | null>(null);
    protected readonly slash = signal<SlashUi | null>(null);
    protected readonly handle = signal<{ index: number; y: number } | null>(null);
    protected readonly dropLine = signal<number | null>(null);
    protected readonly blockMenu = signal<BlockMenuUi | null>(null);
    protected readonly linking = signal(false);
    protected readonly linkValue = signal('');
    protected readonly activeMarks = signal<BlockMarkState>(NO_MARKS);
    protected readonly slashId = `p-blockeditor-slash-${nextId}`;
    protected readonly blockMenuId = `p-blockeditor-menu-${nextId++}`;

    protected readonly blockMenuItems = computed<BlockCommand[]>(() => {
        const t = this.text();

        return [
            { id: 'up', label: t.moveUp, icon: 'pi pi-arrow-up' },
            { id: 'down', label: t.moveDown, icon: 'pi pi-arrow-down' },
            { id: 'duplicate', label: t.duplicate, icon: 'pi pi-clone' },
            { id: 'delete', label: t.delete, icon: 'pi pi-trash' }
        ];
    });

    private view: EditorView | null = null;
    private readonly schema = createBlockSchema();
    /** What was last put into `value` by the editor, so that it is not put back into the editor. */
    private lastEmitted: BlockValue | undefined = undefined;
    private drag: { from: number; to: number; startY: number; moved: boolean } | null = null;
    private destroyed = false;
    private blurTimer: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        super();

        afterNextRender(() => {
            this.start();

            // A value from outside -- a form, a binding -- replaces the document.
            effect(
                () => {
                    const next = this.value();

                    untracked(() => this.setFromOutside(next));
                },
                { injector: this.injector }
            );
            // The attributes of the editable element -- its name, whether it can be changed, the menu it controls -- follow the inputs.
            effect(
                () => {
                    this.ariaLabel();
                    this.text();
                    this.locked();
                    this.slash();

                    untracked(() => this.view?.setProps({}));
                },
                { injector: this.injector }
            );
            effect(
                () => {
                    const menu = this.blockMenuRef();

                    // The menu of a block takes the focus, for its keys.
                    if (menu) untracked(() => queueMicrotask(() => menu.nativeElement.focus()));
                },
                { injector: this.injector }
            );
        });

        this.destroyRef.onDestroy(() => {
            this.destroyed = true;

            if (this.blurTimer) clearTimeout(this.blurTimer);

            this.blurTimer = null;
            this.view?.destroy();
            this.view = null;
        });
    }

    /** What a classic form writes in: the value, which the document then follows. */
    override writeControlValue(value: BlockValue): void {
        this.value.set(value ?? null);
        this.cd.markForCheck();
    }

    // ---------------------------------------------------------------------------------------------
    // Engine
    // ---------------------------------------------------------------------------------------------

    private start(): void {
        if (!this.browser || this.destroyed) return;

        try {
            const doc = docFromValue(this.schema, this.value(), document);
            const plugins = [
                slashPlugin({
                    enabled: () => !this.locked(),
                    onChange: (match) => this.openSlash(match),
                    onKeyDown: (event) => this.slashKey(event)
                }),
                ...blockKeymap(this.schema, { onLink: () => this.startLink() }),
                markdownRules(this.schema),
                history(),
                dropCursor({ class: 'p-blockeditor-drop-cursor' }),
                gapCursor(),
                placeholderPlugin(() => this.placeholder())
            ];

            this.lastEmitted = this.value();
            this.view = new EditorView(this.contentRef().nativeElement, {
                state: EditorState.create({ doc, plugins }),
                editable: () => !this.locked(),
                attributes: () => {
                    const slash = this.slash();

                    return {
                        class: 'p-blockeditor-editable',
                        role: 'textbox',
                        'aria-multiline': 'true',
                        'aria-label': this.ariaLabel() || this.text().editor,
                        'aria-readonly': String(this.locked()),
                        ...(slash ? { 'aria-controls': this.slashId, 'aria-activedescendant': `${this.slashId}-${slash.index}` } : {})
                    };
                },
                nodeViews: { taskItem: (node, view, getPos) => new TaskItemView(node, view, getPos) },
                clipboardTextSerializer: (slice) => slice.content.textBetween(0, slice.content.size, '\n\n'),
                handleDOMEvents: {
                    focus: () => {
                        if (this.blurTimer) clearTimeout(this.blurTimer);

                        this.blurTimer = null;
                        this.focused.set(true);
                        // A selection made before the focus arrived has its toolbar now.
                        if (this.view) this.afterSelection(this.view.state);

                        return false;
                    },
                    blur: () => {
                        this.focused.set(false);
                        this.onModelTouched();
                        this.touch.emit();

                        // A click on the toolbar keeps the focus in the editor; anything else closes it.
                        if (this.blurTimer) clearTimeout(this.blurTimer);

                        this.blurTimer = setTimeout(() => {
                            this.blurTimer = null;

                            if (!this.focused() && !this.linking()) this.bubble.set(null);
                        }, 150);

                        return false;
                    }
                },
                dispatchTransaction: (tr) => {
                    const view = this.view;

                    if (!view) return;

                    const next = view.state.apply(tr);

                    view.updateState(next);

                    if (tr.docChanged) this.emitChange(next);

                    this.afterSelection(next);
                }
            });
            this.isEmpty.set(isEmptyDoc(this.view.state.doc));

            if (this.autofocus()) this.focus();

            this.ready.emit(this.view);
        } catch (error) {
            if (this.destroyed) return;

            this.failed.emit(error instanceof Error ? error.message : this.text().startFailed);
        }
    }

    private emitChange(state: EditorState): void {
        const empty = isEmptyDoc(state.doc);
        const json = docToJson(state.doc);
        const html = docToHtml(this.schema, state.doc, document);
        const next: BlockValue = empty ? null : this.format() === 'html' ? html : json;

        this.isEmpty.set(empty);
        this.lastEmitted = next;
        this.value.set(next);
        this.onModelChange(next);
        this.changed.emit({ json, html, empty });
    }

    private setFromOutside(next: BlockValue): void {
        const view = this.view;

        if (!view || next === this.lastEmitted) return;

        this.lastEmitted = next;

        const doc = docFromValue(this.schema, next, document);

        // A new state: what came from outside is not a change to undo.
        view.updateState(EditorState.create({ doc, plugins: view.state.plugins }));
        this.isEmpty.set(isEmptyDoc(doc));
        this.afterSelection(view.state);
    }

    private run(command: Command): boolean {
        const view = this.view;

        return !!view && !this.locked() && command(view.state, view.dispatch, view);
    }

    // ---------------------------------------------------------------------------------------------
    // Slash menu
    // ---------------------------------------------------------------------------------------------

    private anchorOf(rect: { left: number; top: number; bottom: number }): BlockMenuAnchor {
        const host = (this.el.nativeElement as HTMLElement).getBoundingClientRect();

        return {
            left: Math.min(Math.max(rect.left - host.left, 0), Math.max(host.width - 280, 0)),
            top: rect.top - host.top,
            bottom: rect.bottom - host.top,
            viewportTop: rect.top,
            viewportBottom: rect.bottom
        };
    }

    private openSlash(match: SlashMatch | null): void {
        if (!match) {
            this.slash.set(null);

            return;
        }

        const items = filterCommands(this.commands(), match.query);
        const prev = this.slash();

        this.bubble.set(null);
        this.slash.set({
            match,
            query: match.query,
            items,
            // The highlighted entry stays where it was while the list is as long.
            index: prev && prev.index < items.length ? prev.index : 0,
            anchor: this.anchorOf(match.rect)
        });
    }

    private slashKey(event: KeyboardEvent): boolean {
        const s = this.slash();

        if (!s) return false;

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            this.slash.set({ ...s, index: stepIndex(s.index, s.items.length, event.key === 'ArrowDown' ? 1 : -1) });

            return true;
        }

        if (event.key === 'Enter' || event.key === 'Tab') {
            const item = s.items[s.index];

            if (item) this.runSlash(item);

            return true;
        }

        if (event.key === 'Escape') {
            if (this.view) dismissSlash(this.view);

            this.slash.set(null);

            return true;
        }

        return false;
    }

    protected hoverSlash(index: number): void {
        const s = this.slash();

        if (s && s.index !== index) this.slash.set({ ...s, index });
    }

    /** Turns the line the `/` was typed on into a block. */
    protected runSlash(item: BlockCommand): void {
        const view = this.view;
        const s = this.slash();

        if (!view || !s) return;

        const { from } = s.match;
        const remove: Command = (state, dispatch) => (dispatch?.(state.tr.delete(from, state.selection.from)), true);
        const command = blockKindCommand(this.schema, item.id);
        // A picture is chosen in a file dialog; a block of the app is the app's to make, through the view it gets from `ready`.
        const tr = chain(view.state, remove, command ?? (() => true));

        this.slash.set(null);

        if (tr) view.dispatch(tr.scrollIntoView());

        view.focus();

        if (item.id === 'image') this.imageInput().nativeElement.click();
    }

    /**
     * Turns the block with the cursor into a kind, by the id of a slash entry: `paragraph`, `heading1`, `heading2`, `heading3`,
     * `bulletList`, `orderedList`, `taskList`, `blockquote`, `codeBlock` or `divider`. `image` opens the file dialog.
     */
    setBlock(id: string): void {
        const command = blockKindCommand(this.schema, id);

        this.view?.focus();

        if (command) this.run(command);
        else if (id === 'image' && !this.locked()) this.imageInput().nativeElement.click();
    }

    // ---------------------------------------------------------------------------------------------
    // Selection toolbar, marks and links
    // ---------------------------------------------------------------------------------------------

    private afterSelection(state: EditorState): void {
        const view = this.view;
        const { from, to, empty, $from } = state.selection;

        this.activeMarks.set(markStateOf(state));

        if (!view || !this.bubbleMenu() || this.locked() || empty || !(state.selection instanceof TextSelection) || !view.hasFocus() || this.slash() || $from.parent.type.spec['code']) {
            if (!this.linking()) this.bubble.set(null);

            return;
        }

        const host = (this.el.nativeElement as HTMLElement).getBoundingClientRect();
        const start = view.coordsAtPos(from);
        const end = view.coordsAtPos(to);
        const x = Math.min(Math.max((Math.min(start.left, end.left) + Math.max(start.right, end.right)) / 2 - host.left, 110), Math.max(host.width - 110, 110));
        // Above the selection, or below it when the top of the window is too near.
        const below = start.top < 64;

        this.bubble.set({ x, y: below ? end.bottom - host.top + 8 : start.top - host.top - 8, placement: below ? 'bottom' : 'top' });
    }

    protected toggle(mark: BlockMarkName): void {
        this.view?.focus();
        this.run(toggleMarkNamed(this.schema, mark));
    }

    protected startLink(): void {
        if (!this.view) return;

        this.linkValue.set(linkHref(this.view.state) ?? '');
        this.linking.set(true);
    }

    protected applyLink(raw: string): void {
        const url = normalizeUrl(raw);

        this.linking.set(false);
        this.view?.focus();

        if (url) this.run(setLink(url));
    }

    protected removeLink(): void {
        this.linking.set(false);
        this.view?.focus();
        this.run(unsetLink);
    }

    protected cancelLink(): void {
        this.linking.set(false);
        this.view?.focus();
    }

    // ---------------------------------------------------------------------------------------------
    // Pictures
    // ---------------------------------------------------------------------------------------------

    protected onImagePicked(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];

        input.value = '';

        if (file) void this.addImageFile(file);
    }

    /** Puts a picture file in the document, at the cursor. */
    async addImageFile(file: File): Promise<void> {
        const request: BlockImageRequest = { file };

        this.imageRequested.emit(request);

        let url: string | undefined;

        try {
            const supplied = request.url ? await request.url : undefined;
            const uploader = this.uploadImage();

            url = supplied ?? (uploader ? await uploader(file) : await this.readAsDataUrl(file));
        } catch (error) {
            this.failed.emit(error instanceof Error ? error.message : this.text().pictureAddFailed);

            return;
        }

        this.insertImage(url, file.name);
    }

    /** Puts a picture in the document, at the cursor, from its address. */
    insertImage(src: string, alt = ''): void {
        if (!this.view || !isSafeImageSrc(src)) return;

        this.view.focus();
        this.run(insertBlock(this.schema.nodes['image'].create({ src, alt })));
    }

    private readAsDataUrl(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error(this.text().pictureUnreadable));
            reader.readAsDataURL(file);
        });
    }

    // ---------------------------------------------------------------------------------------------
    // Handles: add, drag, menu of a block
    // ---------------------------------------------------------------------------------------------

    /** The box of each top level block, in pixels of the window. */
    private blockBoxes(): { top: number; bottom: number; lineHeight: number }[] {
        const view = this.view;

        if (!view) return [];

        const boxes: { top: number; bottom: number; lineHeight: number }[] = [];

        view.state.doc.forEach((_node, offset) => {
            const dom = view.nodeDOM(offset) as HTMLElement | null;
            const r = dom?.getBoundingClientRect?.();
            const lineHeight = dom ? parseFloat(getComputedStyle(dom).lineHeight) : NaN;

            boxes.push(r ? { top: r.top, bottom: r.bottom, lineHeight: Number.isFinite(lineHeight) ? lineHeight : 24 } : { top: 0, bottom: 0, lineHeight: 24 });
        });

        return boxes;
    }

    protected onHostMove(event: PointerEvent): void {
        if (this.drag || this.blockMenu() || this.locked() || !this.view || !this.blockHandles()) return;

        const host = (this.el.nativeElement as HTMLElement).getBoundingClientRect();
        const boxes = this.blockBoxes();
        // The block under the pointer, or the nearest when it is in a gap between two.
        let index = boxes.findIndex((b) => event.clientY >= b.top && event.clientY <= b.bottom);

        if (index < 0) index = boxes.findIndex((b) => event.clientY < b.top);

        if (index < 0 || index >= boxes.length) return this.handle.set(null);

        const box = boxes[index];
        const y = box.top - host.top + Math.min(box.lineHeight, box.bottom - box.top) / 2;
        const prev = this.handle();

        if (!prev || prev.index !== index || prev.y !== y) this.handle.set({ index, y });
    }

    protected onHostLeave(): void {
        if (!this.drag && !this.blockMenu()) this.handle.set(null);
    }

    /** Adds an empty block below a block and opens the slash menu in it. */
    protected addBelow(index: number): void {
        const view = this.view;

        if (!view || this.locked()) return;

        this.view?.focus();
        this.run(addParagraphAfter(index));
        view.dispatch(view.state.tr.insertText('/'));
        this.handle.set(null);
    }

    protected onGripDown(event: PointerEvent): void {
        const h = this.handle();

        if (!h) return;

        event.preventDefault();

        try {
            (event.currentTarget as Element).setPointerCapture(event.pointerId);
        } catch {
            // A pointer that is not active, such as one made by a script, cannot be captured.
        }

        this.drag = { from: h.index, to: h.index, startY: event.clientY, moved: false };
    }

    protected onGripMove(event: PointerEvent): void {
        const d = this.drag;

        if (!d) return;

        if (!d.moved && Math.abs(event.clientY - d.startY) < 4) return;

        d.moved = true;

        const boxes = this.blockBoxes();
        const host = (this.el.nativeElement as HTMLElement).getBoundingClientRect();
        // The block goes before the first block whose middle is below the pointer; past them all, it goes last.
        let to = boxes.findIndex((b) => event.clientY < (b.top + b.bottom) / 2);

        if (to < 0) to = boxes.length;

        d.to = to;
        this.dropLine.set(to >= boxes.length ? boxes[boxes.length - 1].bottom - host.top : boxes[to].top - host.top);
    }

    protected onGripUp(event: PointerEvent): void {
        const d = this.drag;

        this.drag = null;
        this.dropLine.set(null);

        try {
            (event.currentTarget as Element).releasePointerCapture(event.pointerId);
        } catch {
            // As above.
        }

        if (!d) return;

        if (!d.moved) return this.openBlockMenu(d.from);

        if (d.to !== d.from) this.moveBlockTo(d.from, d.to);

        this.handle.set(null);
    }

    protected onGripKey(event: KeyboardEvent): void {
        const h = this.handle();

        if (!h) return;

        if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
            event.preventDefault();
            this.moveBlockTo(h.index, event.key === 'ArrowUp' ? h.index - 1 : h.index + 2);
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.openBlockMenu(h.index);
        }
    }

    private openBlockMenu(block: number): void {
        const h = this.handle();

        if (!h || this.blockMenu()) return this.blockMenu.set(null);

        const host = (this.el.nativeElement as HTMLElement).getBoundingClientRect();

        this.blockMenu.set({
            index: 0,
            block,
            anchor: { left: 8, top: h.y - 16, bottom: h.y + 16, viewportTop: host.top + h.y - 16, viewportBottom: host.top + h.y + 16 }
        });
    }

    protected hoverBlockMenu(index: number): void {
        const m = this.blockMenu();

        if (m && m.index !== index) this.blockMenu.set({ ...m, index });
    }

    protected runBlockMenu(item: BlockCommand): void {
        const m = this.blockMenu();

        this.blockMenu.set(null);
        this.handle.set(null);
        this.view?.focus();

        if (!m) return;

        if (item.id === 'up') this.moveBlockTo(m.block, m.block - 1);
        else if (item.id === 'down') this.moveBlockTo(m.block, m.block + 2);
        else if (item.id === 'duplicate') this.run(duplicateBlock(m.block));
        else if (item.id === 'delete') this.run(removeBlock(m.block));
    }

    protected onBlockMenuKey(event: KeyboardEvent): void {
        const m = this.blockMenu();

        if (!m) return;

        const count = this.blockMenuItems().length;

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            this.blockMenu.set({ ...m, index: stepIndex(m.index, count, event.key === 'ArrowDown' ? 1 : -1) });
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.runBlockMenu(this.blockMenuItems()[m.index]);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.blockMenu.set(null);
            this.view?.focus();
        } else if (event.key === 'Tab') {
            this.blockMenu.set(null);
        }
    }

    protected onBlockMenuBlur(event: FocusEvent): void {
        const menu = event.currentTarget as HTMLElement;

        if (!menu.contains(event.relatedTarget as Node | null)) this.blockMenu.set(null);
    }

    /**
     * Moves the top level block at a position to before the block at another, counting the blocks as they are now: `moveBlockTo(0, 3)`
     * puts the first block after the third, and `moveBlockTo(2, 0)` puts the third first. A position past the last means the end.
     */
    moveBlockTo(from: number, before: number): void {
        this.run(moveBlockTo(from, before));
    }

    /** Moves the block with the cursor up. */
    moveBlockUp(): void {
        this.run(moveBlockBy(-1));
    }

    /** Moves the block with the cursor down. */
    moveBlockDown(): void {
        this.run(moveBlockBy(1));
    }

    // ---------------------------------------------------------------------------------------------
    // Methods
    // ---------------------------------------------------------------------------------------------

    /** The view of the editing engine, for what the component does not cover. `null` until it has started. */
    getView(): EditorView | null {
        return this.view;
    }

    /** The document as a tree. */
    getJSON(): BlockContent {
        return this.view ? docToJson(this.view.state.doc) : EMPTY_BLOCK_DOC;
    }

    /** The document as HTML. */
    getHTML(): string {
        return this.view ? docToHtml(this.schema, this.view.state.doc, document) : '';
    }

    /** The document as plain text, with a blank line between blocks. */
    getText(): string {
        return this.view ? docToText(this.view.state.doc) : '';
    }

    /** Replaces the document. */
    setContent(content: BlockContent | string): void {
        const view = this.view;

        if (!view) return;

        const doc = docFromValue(this.schema, content, document);

        view.dispatch(view.state.tr.replaceWith(0, view.state.doc.content.size, doc.content));
    }

    /** Empties the document. */
    clear(): void {
        this.setContent(EMPTY_BLOCK_DOC);
    }

    /** Goes back one change. */
    undo(): void {
        this.view?.focus();
        this.run(undo);
    }

    /** Goes forward again after an undo. */
    redo(): void {
        this.view?.focus();
        this.run(redo);
    }

    /** Moves the focus into the document. A signal form calls it to focus the field. */
    focus(options?: FocusOptions): void {
        const view = this.view;

        if (!view) return;

        const tr = view.state.tr.setSelection(Selection.atEnd(view.state.doc));

        view.dispatch(options?.preventScroll ? tr : tr.scrollIntoView());
        view.focus();
    }
}

/**
 * @group Modules
 */
@NgModule({
    imports: [BlockEditor, SharedModule],
    exports: [BlockEditor, SharedModule]
})
export class BlockEditorModule {}
