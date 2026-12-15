import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/** @group Types */
export type JsonEditorMode = 'code' | 'text' | 'tree' | 'form' | 'view';

/** @group Types */
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

/** @group Interface */
export interface JsonEditorIssue {
    message: string;
    offset: number;
    line: number;
    column: number;
}

/** @group Interface */
export interface JsonEditorLabels {
    code: string;
    text: string;
    tree: string;
    form: string;
    view: string;
    format: string;
    compact: string;
    sort: string;
    find: string;
    undo: string;
    redo: string;
    copy: string;
    copied: string;
    download: string;
    upload: string;
    fullscreen: string;
    restore: string;
    expand: string;
    collapse: string;
    add: string;
    remove: string;
    key: string;
    value: string;
    valid: string;
    invalid: string;
    line: string;
    column: string;
    readOnly: string;
    root: string;
    search: string;
    noMatches: string;
    copyFailed: string;
    fileError: string;
    duplicate: string;
}

/**
 * Configuration shared by one or more editors. Replace the object to change settings at runtime.
 * @group Interface
 */
export class JsonEditorOptions {
    mode?: JsonEditorMode;
    modes?: readonly JsonEditorMode[];
    mainMenuBar?: boolean;
    statusBar?: boolean;
    readOnly?: boolean;
    indentation?: number;
    history?: boolean;
    search?: boolean;
    sortObjectKeys?: boolean;
    expandAll?: boolean;
    lineNumbers?: boolean;
    wrap?: boolean;
    fileName?: string;
    maxFileSize?: number;
    labels?: Partial<JsonEditorLabels>;
    /** Return a message to reject a syntactically valid value. */
    onValidate?: (value: JsonValue) => string | null | undefined;
    onChange?: () => void;
    onChangeJSON?: (value: JsonValue) => void;
    onChangeText?: (text: string) => void;
    onModeChange?: (mode: JsonEditorMode, previous: JsonEditorMode) => void;
}

/** @group Interface */
export interface JsonEditorPassThroughOptions {
    root?: PassThroughOption<HTMLElement, any>;
    toolbar?: PassThroughOption<HTMLElement, any>;
    editor?: PassThroughOption<HTMLElement, any>;
    status?: PassThroughOption<HTMLElement, any>;
}
/** @group Interface */
export type JsonEditorPassThrough<I = unknown> = PassThrough<I, JsonEditorPassThroughOptions>;
