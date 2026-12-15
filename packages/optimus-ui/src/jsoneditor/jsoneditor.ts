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
    linkedSignal,
    model,
    NgModule,
    output,
    signal,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR, type Validator } from '@angular/forms';
import { findNodeAtOffset, getNodePath } from 'jsonc-parser';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { FocusTrap } from '@openng/optimus-ui/focustrap';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { JsonEditorMode, JsonEditorOptions, JsonEditorLabels, JsonEditorIssue, JsonEditorPassThrough, JsonValue } from '@openng/optimus-ui/types/jsoneditor';
import { appendNode, parseDocument, removeNode, renderDocument, rowsFor, type Draft, type JsonRow } from './document';
import type { JsonCode, CodeSettings, Cursor } from './code';
import { JsonEditorStyle } from './style/jsoneditorstyle';

const modes: JsonEditorMode[] = ['code', 'tree', 'form', 'text', 'view'];
const english: JsonEditorLabels = {
    code: 'Code',
    tree: 'Tree',
    form: 'Form',
    text: 'Text',
    view: 'View',
    format: 'Format',
    compact: 'Compact',
    sort: 'Sort keys',
    find: 'Find and replace',
    undo: 'Undo',
    redo: 'Redo',
    copy: 'Copy JSON',
    copied: 'Copied',
    upload: 'Open JSON file',
    download: 'Download JSON',
    fullscreen: 'Full screen',
    restore: 'Exit full screen',
    expand: 'Expand all',
    collapse: 'Collapse all',
    add: 'Add item',
    remove: 'Remove',
    key: 'Key',
    value: 'Value',
    valid: 'Valid JSON',
    invalid: 'Invalid JSON',
    line: 'Ln',
    column: 'Col',
    readOnly: 'Read only',
    root: 'Root',
    search: 'Filter keys and values',
    noMatches: 'No matches',
    copyFailed: 'Could not copy. Select the text and copy it manually.',
    fileError: 'Cannot open this file',
    duplicate: 'Duplicate key'
};

/**
 * JSON document editor with code, text, tree, form and read-only views.
 * @group Components
 */
@Component({
    selector: 'p-jsoneditor, p-json-editor',
    standalone: true,
    imports: [ButtonDirective, InputText, Bind, FocusTrap],
    templateUrl: './jsoneditor.html',
    providers: [
        JsonEditorStyle,
        { provide: PARENT_INSTANCE, useExisting: forwardRef(() => JsonEditor) },
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JsonEditor), multi: true },
        { provide: NG_VALIDATORS, useExisting: forwardRef(() => JsonEditor), multi: true }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    hostDirectives: [Bind],
    host: {
        '[class]': 'cx("root")',
        'data-scope': 'jsoneditor',
        'data-part': 'root',
        '[attr.data-mode]': 'activeMode()',
        '[attr.aria-disabled]': '$disabled()',
        '[style.--p-jsoneditor-height]': 'height()',
        '(focusout)': 'blur($event)',
        '(keydown.escape)': 'exitFullscreen()'
    }
})
export class JsonEditor extends BaseEditableHolder<JsonEditorPassThrough> implements Validator {
    componentName = 'JsonEditor';
    _componentStyle = inject(JsonEditorStyle);
    private readonly bind = inject(Bind, { self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly mount = viewChild.required<ElementRef<HTMLElement>>('mount');
    private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('file');
    readonly icons = {
        code: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
        text: 'M4 5h16M4 10h16M4 15h16M4 20h9',
        tree: 'M4 3h6v5H4zM14 10h6v4h-6zM14 18h6v4h-6zM7 8v12h7M7 12h7',
        form: 'M3 4h18v6H3zM3 14h18v6H3zM6 7h3M6 17h6',
        view: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
        format: 'M3 4h18M8 9h11M8 14h8M3 19h18M3 9l2 2-2 2',
        compact: 'M3 10h18M3 14h18M9 3l3 3 3-3M9 21l3-3 3 3',
        sort: 'M3 5h10M3 10h8M3 15h5M17 5v15M13 16l4 4 4-4',
        undo: 'M9 5L3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
        redo: 'M15 5l6 6-6 6M21 11H10a6 6 0 0 0-6 6v2',
        find: 'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
        copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
        download: 'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
        upload: 'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
        fullscreen: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
        restore: 'M9 3v6H3M15 3v6h6M3 15h6v6M21 15h-6v6',
        expand: 'M6 9l6-6 6 6M6 15l6 6 6-6',
        collapse: 'M6 3l6 6 6-6M6 21l6-6 6 6',
        add: 'M12 4v16M4 12h16',
        remove: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7'
    };
    readonly actions = computed(() => {
        const config = this.options();
        const actions: { id: keyof typeof this.icons; run: () => void; disabled: boolean }[] = [];
        const add = (id: keyof typeof this.icons, run: () => void, disabled = false) => actions.push({ id, run, disabled });
        if (this.structured()) {
            add('expand', () => this.expandAll());
            add('collapse', () => this.collapseAll());
        } else if (!this.locked()) {
            add('format', () => this.format(), !this.draft().root);
            add('compact', () => this.format(true), !this.draft().root);
        }
        if (!this.locked()) {
            if (config.sortObjectKeys !== false) add('sort', () => this.format(false, true), !this.draft().root);
            if (config.history !== false) {
                add('undo', () => this.undo(), !this.cursor().undo);
                add('redo', () => this.redo(), !this.cursor().redo);
            }
        }
        if (!this.structured() && config.search !== false) add('find', () => this.find(), !this.ready());
        add('copy', () => this.copy());
        if (!this.locked()) add('upload', () => this.fileInput()?.nativeElement.click());
        add('download', () => this.download(), !!this.issue());
        add(this.fullscreen() ? 'restore' : 'fullscreen', () => this.fullscreen.update((v) => !v));
        return actions;
    });
    toggleBoolean(row: JsonRow) {
        if (this.locked()) return;
        const { offset, length, value } = row.node;
        this.changeTree(this.getText().slice(0, offset) + String(!value) + this.getText().slice(offset + length));
    }

    private code?: JsonCode;
    private notifyValidator = () => {};
    private noticeTimer?: ReturnType<typeof setTimeout>;
    private fileRequest = 0;

    /** JSON-compatible value for two-way binding and signal forms. @group Props */
    readonly value = model<JsonValue | object>(null);
    /** Alternative one-way source for applications migrating from ang-jsoneditor. @group Props */
    readonly data = input<unknown>(undefined);
    /** Shared editor configuration. @group Props */
    readonly options = input<JsonEditorOptions>({});
    /** Initial mode. @group Props */
    readonly mode = input<JsonEditorMode>();
    /** Available views, in display order. @group Props */
    readonly modes = input<readonly JsonEditorMode[]>();
    /** Editor area height, as a CSS length. @group Props */
    readonly height = input('20rem');
    /** Prevents editing while retaining navigation and copying. @group Props */
    readonly readonly = input(false, { transform: booleanAttribute });
    /** Accessible name of the editor. @group Props */
    readonly ariaLabel = input('JSON', { alias: 'aria-label' });
    /** Placeholder for an empty document. @group Props */
    readonly placeholder = input('{}');
    /** Emitted for each edit, including incomplete JSON. @group Emits */
    readonly textChange = output<string>();
    /** Emitted when the user produces a valid value. @group Emits */
    readonly onChange = output<JsonValue>();
    /** Emitted after validation of an edit. @group Emits */
    readonly validationChange = output<JsonEditorIssue | null>();
    /** Emitted when changing views. @group Emits */
    readonly modeChange = output<JsonEditorMode>();
    readonly touch = output<void>();

    readonly labels = computed(() => ({ ...english, ...this.options().labels }));
    readonly available = computed(() => {
        const list = this.modes() ?? this.options().modes;
        return list?.length ? [...new Set(list)] : modes;
    });
    private readonly preferredMode = computed(() => {
        const requested = this.mode() ?? this.options().mode ?? 'code';
        return this.available().includes(requested) ? requested : this.available()[0];
    });
    readonly activeMode = linkedSignal(() => this.preferredMode());
    readonly structured = computed(() => !['code', 'text'].includes(this.activeMode()));
    readonly locked = computed(() => !!(this.$disabled() || this.readonly() || this.options().readOnly || this.activeMode() === 'view'));
    readonly indent = computed(() => Math.min(8, Math.max(1, Math.trunc(this.options().indentation ?? 2) || 2)));
    readonly fullscreen = signal(false);
    readonly notice = signal('');
    readonly query = signal('');
    readonly collapsed = signal(new Set<string>());
    readonly cursor = signal<Cursor>({ line: 1, column: 1, offset: 0, undo: false, redo: false });
    readonly ready = signal(false);
    readonly draft = linkedSignal(() => {
        const value = this.value();
        return untracked(() => this.fromValue(value));
    });
    readonly issue = computed(() => this.draft().issue);
    readonly rows = computed(() => (this.structured() ? rowsFor(this.draft(), this.collapsed(), this.query()) : []));
    readonly path = computed(() => {
        const root = this.draft().root;
        const node = root && findNodeAtOffset(root, this.cursor().offset, true);
        return node ? getNodePath(node).reduce<string>((p, k) => p + (typeof k === 'number' ? '[' + k + ']' : /^[a-zA-Z_$][\w$]*$/.test(k) ? '.' + k : '[' + JSON.stringify(k) + ']'), '$') : '$';
    });
    readonly settings = computed<CodeSettings>(() => ({
        code: this.activeMode() !== 'text',
        disabled: !!this.$disabled(),
        locked: this.locked(),
        lines: this.options().lineNumbers !== false,
        wrap: !!this.options().wrap,
        history: this.options().history !== false,
        search: this.options().search !== false,
        indent: this.indent(),
        label: this.ariaLabel(),
        placeholder: this.placeholder(),
        required: !!this.required()
    }));

    constructor() {
        super();
        effect(() => {
            const data = this.data();
            if (data !== undefined) untracked(() => this.writeControlValue(data));
        });
        effect(() => {
            const settings = this.settings();
            this.fullscreen();
            this.activeMode();
            untracked(() => this.code?.configure(settings));
        });
        effect(() => {
            const draft = this.draft();
            untracked(() => {
                this.code?.sync(draft.text);
                this.code?.diagnostics(draft.issue);
            });
        });
        afterNextRender(async () => {
            const { JsonCode } = await import('./code');
            if (this.destroyRef.destroyed) return;
            this.code = new JsonCode(
                this.mount().nativeElement,
                this.getText(),
                this.settings(),
                (text) => this.accept(this.parse(text)),
                (cursor) => this.cursor.set(cursor),
                () => this.format()
            );
            this.code.diagnostics(this.issue());
            this.ready.set(true);
            if (this.options().expandAll === false) this.collapseAll();
        });
    }

    private parse(text: string) {
        return parseDocument(text, this.options().onValidate);
    }
    private fromValue(value: unknown) {
        try {
            return this.parse(JSON.stringify(value ?? null, null, this.indent()));
        } catch {
            return { text: '', issue: { message: 'Only JSON values are supported', offset: 0, line: 1, column: 1 } };
        }
    }
    private accept(draft: Draft) {
        this.fileRequest++;
        this.notice.set('');
        if (!draft.issue) this.value.set(draft.value!);
        this.draft.set(draft);
        this.textChange.emit(draft.text);
        this.options().onChangeText?.(draft.text);
        this.options().onChange?.();
        this.validationChange.emit(draft.issue ?? null);
        if (!draft.issue) {
            this.onModelChange(draft.value);
            this.onChange.emit(draft.value!);
            this.options().onChangeJSON?.(draft.value!);
        }
        this.notifyValidator();
    }
    override writeControlValue(value: unknown) {
        this.fileRequest++;
        this.value.set((value ?? null) as JsonValue | object);
        this.draft.set(this.fromValue(value));
        this.collapsed.set(new Set());
        this.query.set('');
    }
    validate() {
        return this.issue() ? { json: this.issue() } : null;
    }
    registerOnValidatorChange(fn: () => void) {
        this.notifyValidator = fn;
    }
    onAfterViewChecked() {
        this.bind.setAttrs(this.ptms(['host', 'root']));
    }
    onDestroy() {
        this.fileRequest++;
        clearTimeout(this.noticeTimer);
        this.code?.destroy();
    }
    blur(event: FocusEvent) {
        if (!this.el.nativeElement.contains(event.relatedTarget)) {
            this.onModelTouched();
            this.touch.emit();
        }
    }

    /** Returns the current JSON text including incomplete edits.
     * @group Method
     */
    getText() {
        return this.draft().text;
    }
    /** Returns the parsed value or undefined for an invalid draft.
     * @group Method
     */
    get() {
        return this.draft().value;
    }
    /** Returns the active view.
     * @group Method
     */
    getMode() {
        return this.activeMode();
    }
    /** Checks syntax, duplicate keys and custom validation.
     * @group Method
     */
    isValidJson() {
        return !this.issue();
    }
    /** Replaces the document with a JSON value.
     * @group Method
     */
    set(value: JsonValue) {
        this.setText(JSON.stringify(value, null, this.indent()));
    }
    /** Replaces the draft and validates it.
     * @group Method
     */
    setText(text: string) {
        if (this.locked()) return;
        if (this.code) this.code.replace(text);
        else this.accept(this.parse(text));
    }
    /** Switches to one of the configured views.
     * @group Method
     */
    setMode(mode: JsonEditorMode) {
        if (this.$disabled() || (!this.draft().root && mode !== 'code' && mode !== 'text') || !this.available().includes(mode) || mode === this.activeMode()) return;
        const previous = this.activeMode();
        this.activeMode.set(mode);
        this.query.set('');
        this.notice.set('');
        this.modeChange.emit(mode);
        this.options().onModeChange?.(mode, previous);
    }
    /** Moves focus to the current editor.
     * @group Method
     */
    focus() {
        if (this.$disabled()) return;
        if (this.structured()) this.el.nativeElement.querySelector('[data-part="tree"]')?.focus();
        else this.code?.focus();
    }
    goToIssue() {
        if (this.$disabled()) return;
        if (this.structured()) {
            const mode = this.available().find((m) => m === 'code' || m === 'text');
            if (!mode) return;
            this.setMode(mode);
        }
        afterNextRender(() => this.code?.focus(this.issue()?.offset), { injector: this.injector });
    }
    /** Formats the text, optionally compacting it or sorting object keys.
     * @group Method
     */
    format(compact = false, sort = false) {
        const { root, text } = this.draft();
        if (root && !this.locked()) this.setText(renderDocument(text, root, compact ? 0 : this.indent(), sort));
    }
    /** Undoes the last edit.
     * @group Method
     */
    undo() {
        if (!this.locked() && this.options().history !== false) this.code?.undo();
    }
    /** Reapplies an undone edit.
     * @group Method
     */
    redo() {
        if (!this.locked() && this.options().history !== false) this.code?.redo();
    }
    /** Opens the search panel in Code or Text.
     * @group Method
     */
    find() {
        if (!this.$disabled() && !this.structured() && this.options().search !== false) this.code?.search();
    }
    exitFullscreen() {
        this.fullscreen.set(false);
    }
    toggle(row: JsonRow) {
        const next = new Set(this.collapsed());
        if (!next.delete(row.path)) next.add(row.path);
        this.collapsed.set(next);
    }
    /** Expands every branch.
     * @group Method
     */
    expandAll() {
        this.collapsed.set(new Set());
    }
    /** Collapses child branches.
     * @group Method
     */
    collapseAll() {
        this.collapsed.set(
            new Set(
                rowsFor(this.draft(), new Set(), '')
                    .filter((row) => row.branch && row.depth > 0)
                    .map((row) => row.path)
            )
        );
    }
    add(row: JsonRow) {
        if (this.locked()) return;
        if (!row.open) this.toggle(row);
        this.query.set('');
        this.changeTree(appendNode(this.getText(), row.node));
    }
    remove(row: JsonRow) {
        if (!this.locked() && row.depth) this.changeTree(removeNode(this.getText(), row.node));
    }
    private changeTree(text: string) {
        const draft = parseDocument(text);
        if (draft.root) this.setText(renderDocument(text, draft.root, this.indent()));
        else this.message(draft.issue!.message);
    }
    edit(row: JsonRow, input: HTMLInputElement, rename = false) {
        if (this.locked()) return;
        const node = rename ? row.node.parent!.children![0] : row.node;
        const text = this.getText();
        const raw = rename || (this.activeMode() === 'form' && node.type === 'string') ? JSON.stringify(input.value) : input.value;
        if (!rename && this.activeMode() === 'form' && node.type === 'number' && typeof parseDocument(raw).value !== 'number') {
            input.value = row.raw;
            this.message('Enter a JSON number');
            return;
        }
        const parsed = parseDocument(raw);
        if (parsed.issue) {
            input.value = row.raw;
            this.message(parsed.issue.message);
            return;
        }
        if (rename && node.parent!.parent!.children!.some((p) => p !== node.parent && p.children![0].value === input.value)) {
            input.value = row.key;
            this.message(this.labels().duplicate);
            return;
        }
        this.changeTree(text.slice(0, node.offset) + raw + text.slice(node.offset + node.length));
    }
    private message(text: string) {
        clearTimeout(this.noticeTimer);
        this.notice.set(text);
        this.noticeTimer = setTimeout(() => this.notice.set(''), 3500);
    }
    /** Copies the current text to the clipboard.
     * @group Method
     */
    async copy() {
        if (this.$disabled()) return;
        try {
            await this.document.defaultView!.navigator.clipboard.writeText(this.getText());
            this.message(this.labels().copied);
        } catch {
            this.message(this.labels().copyFailed);
        }
    }
    /** Downloads the valid document as JSON.
     * @group Method
     */
    download() {
        if (this.$disabled() || this.issue()) return;
        const anchor = this.document.createElement('a');
        const url = URL.createObjectURL(new Blob([this.getText()], { type: 'application/json' }));
        anchor.href = url;
        anchor.download = this.options().fileName || 'document.json';
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);
    }
    async load(input: HTMLInputElement) {
        const file = input.files?.[0];
        input.value = '';
        if (!file || this.locked()) return;
        const request = ++this.fileRequest;
        try {
            if (file.size > (this.options().maxFileSize ?? 5 * 1024 * 1024)) throw new Error();
            const text = await file.text();
            if (request !== this.fileRequest || this.locked()) return;
            if (this.structured() && !parseDocument(text).root) {
                const mode = this.available().find((m) => m === 'code' || m === 'text');
                if (!mode) throw new Error();
                this.setMode(mode);
            }
            this.setText(text);
        } catch {
            if (request === this.fileRequest) this.message(this.labels().fileError);
        }
    }
}

@NgModule({ imports: [JsonEditor], exports: [JsonEditor] })
export class JsonEditorModule {}
