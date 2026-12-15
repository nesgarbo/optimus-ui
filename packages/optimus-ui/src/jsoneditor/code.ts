import { Compartment, EditorState, Transaction } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, isolateHistory, redo, redoDepth, undo, undoDepth } from '@codemirror/commands';
import { bracketMatching, foldGutter, foldKeymap, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { classHighlighter } from '@lezer/highlight';
import { json } from '@codemirror/lang-json';
import { openSearchPanel, search, searchKeymap } from '@codemirror/search';
import { setDiagnostics } from '@codemirror/lint';
import type { JsonEditorIssue } from '@openng/optimus-ui/types/jsoneditor';

export interface CodeSettings {
    code: boolean;
    disabled: boolean;
    locked: boolean;
    lines: boolean;
    wrap: boolean;
    history: boolean;
    search: boolean;
    indent: number;
    label: string;
    placeholder: string;
    required: boolean;
}

export interface Cursor {
    line: number;
    column: number;
    offset: number;
    undo: boolean;
    redo: boolean;
}

export class JsonCode {
    private readonly compartment = new Compartment();
    private readonly historyConfig = history();
    private readonly view: EditorView;
    constructor(
        parent: HTMLElement,
        text: string,
        private settings: CodeSettings,
        private change: (text: string) => void,
        private cursor: (state: Cursor) => void,
        private format: () => void
    ) {
        this.view = new EditorView({ parent, state: this.state(text) });
    }

    private state(doc: string) {
        return EditorState.create({
            doc,
            extensions: [
                this.compartment.of(this.extensions()),
                drawSelection(),
                highlightActiveLine(),
                highlightActiveLineGutter(),
                keymap.of([
                    {
                        key: 'Mod-Shift-f',
                        run: () => {
                            this.format();
                            return true;
                        }
                    },
                    ...defaultKeymap
                ]),
                EditorView.updateListener.of((update) => {
                    if (update.docChanged) this.change(update.state.doc.toString());
                    if (update.docChanged || update.selectionSet) this.report(update.state);
                })
            ]
        });
    }

    private extensions() {
        const s = this.settings;
        return [
            EditorState.readOnly.of(s.locked),
            EditorView.editable.of(!s.locked),
            EditorView.contentAttributes.of({ 'aria-label': s.label, 'aria-readonly': String(s.locked), 'aria-required': String(s.required), 'aria-disabled': String(s.disabled), tabindex: s.disabled ? '-1' : '0', spellcheck: 'false' }),
            indentUnit.of(' '.repeat(s.indent)),
            placeholder(s.placeholder),
            s.lines ? lineNumbers() : [],
            s.wrap ? EditorView.lineWrapping : [],
            s.history ? [this.historyConfig, keymap.of(historyKeymap)] : [],
            s.search ? [search({ top: true }), keymap.of(searchKeymap)] : [],
            s.code ? [json(), syntaxHighlighting(classHighlighter), bracketMatching(), foldGutter(), keymap.of(foldKeymap), indentOnInput()] : []
        ];
    }

    private report(state: EditorState) {
        const offset = state.selection.main.head;
        const line = state.doc.lineAt(offset);
        this.cursor({ line: line.number, column: offset - line.from + 1, offset, undo: undoDepth(state) > 0, redo: redoDepth(state) > 0 });
    }
    configure(settings: CodeSettings) {
        this.settings = settings;
        this.view.dispatch({ effects: this.compartment.reconfigure(this.extensions()) });
        this.report(this.view.state);
        this.view.requestMeasure();
    }
    sync(text: string) {
        if (this.view.state.doc.toString() === text) return;
        this.view.setState(this.state(text));
        this.report(this.view.state);
    }
    replace(text: string) {
        const doc = this.view.state.doc;
        if (doc.toString() === text) return;
        this.view.dispatch({ changes: { from: 0, to: doc.length, insert: text }, selection: { anchor: 0 }, annotations: isolateHistory.of('full') });
    }
    diagnostics(issue: JsonEditorIssue | undefined) {
        const state = this.view.state;
        const from = Math.min(issue?.offset ?? 0, state.doc.length);
        this.view.contentDOM.setAttribute('aria-invalid', String(!!issue));
        this.view.dispatch({ ...setDiagnostics(state, issue ? [{ from, to: Math.min(from + 1, state.doc.length), severity: 'error', message: issue.message }] : []), annotations: Transaction.addToHistory.of(false) });
    }
    undo() {
        return undo(this.view);
    }
    redo() {
        return redo(this.view);
    }
    search() {
        openSearchPanel(this.view);
    }
    focus(offset?: number) {
        if (offset !== undefined) this.view.dispatch({ selection: { anchor: Math.min(offset, this.view.state.doc.length) }, scrollIntoView: true });
        this.view.focus();
    }
    destroy() {
        this.view.destroy();
    }
}
