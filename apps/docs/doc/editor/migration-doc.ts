import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'migration-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                The Quill based <i>p-editor</i> was removed. Its name now belongs to this component, which was called <i>TextEditor</i> (<i>p-text-editor-root</i>) before. The value is still an HTML string, so <i>ngModel</i>, <i>formControl</i> and
                <i>[formField]</i> keep working and stored content loads as it is.
            </p>
            <p>The editor is no longer one element with a built-in toolbar. It is a root, a toolbar and a content region, and the application fills the toolbar. Copy the <i>toolbar-ui</i> widget from the docs source to get the complete one.</p>
        </app-docsectiontext>
        <app-code [code]="before" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>After:</p>
        </app-docsectiontext>
        <app-code [code]="after" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3>Inputs and outputs</h3>
            <ul class="leading-normal list-disc pl-6">
                <li><i>[(ngModel)]</i>, <i>[formControl]</i>, <i>[formField]</i>: unchanged, on <i>p-editor-root</i>. A <i>[(value)]</i> model is available too.</li>
                <li><i>[readonly]</i>, <i>[placeholder]</i>: unchanged. <i>[disabled]</i> is new and works with forms.</li>
                <li><i>[style]</i>, <i>[styleClass]</i>: use <i>class</i> and <i>style</i> on the root, and <i>height</i> on <i>p-editor-content</i>.</li>
                <li><i>#header</i> template and <i>p-header</i>: fill <i>p-editor-toolbar</i> with your own content, or a <i>pEditorToolbarDef</i> template.</li>
                <li><i>(onFocus)</i> and <i>(onBlur)</i>: <i>(editorFocus)</i> and <i>(editorBlur)</i>.</li>
                <li><i>(onInit)</i>: <i>(editorCreate)</i>.</li>
                <li><i>(onTextChange)</i> and <i>(onEditorChange)</i>: <i>(valueChange)</i> for the HTML, and <i>getText()</i> for the plain text.</li>
                <li><i>(onSelectionChange)</i>: <i>(selectionUpdate)</i>. It carries no range. Read the selection with <i>getSelectedText()</i> or <i>getState()</i>.</li>
                <li><i>getQuill()</i>: <i>getView()</i> and <i>getState()</i> give the document view and state. <i>getHTML()</i>, <i>getJSON()</i>, <i>getText()</i> and <i>getMarkdown()</i> read the content.</li>
            </ul>
            <h3>Toolbar controls</h3>
            <p>
                Each Quill toolbar control has a command: header and font are <i>commands.heading(level)</i> and <i>commands.fontFamily(family)</i>, bold, italic and underline are <i>commands.bold()</i>, <i>italic()</i> and <i>underline()</i>, color
                and background are <i>foregroundColor(color)</i> and <i>backgroundColor(color)</i>, lists are <i>bulletList()</i> and <i>orderedList()</i>, align is <i>textAlign(alignment)</i>, link is <i>insertLink(url)</i>, image is
                <i>insertImage(src)</i> or <i>uploadImages()</i>, and code block is <i>codeBlock()</i>. There is no single "clean" command: the <i>toolbar-ui</i> widget turns off each active mark.
            </p>
            <h3>What has no equivalent</h3>
            <ul class="leading-normal list-disc pl-6">
                <li>Quill options: <i>modules</i>, <i>formats</i>, <i>bounds</i>, <i>scrollingContainer</i> and <i>debug</i>. Formats come from the commands you wire, and the editor's own <i>plugins</i> replace the modules.</li>
                <li>Quill Delta. The document is HTML, JSON or Markdown, never a Delta. Convert stored Deltas to HTML before loading them.</li>
                <li>Quill themes and the <i>ql-*</i> classes, including <i>quill/dist/quill.snow.css</i>. Remove that import and the <i>quill</i> package. Style the editor with the <i>editor</i> design tokens instead.</li>
            </ul>
            <h3>Empty content</h3>
            <p>
                <i>p-editor</i> emitted <i>null</i> for an empty document. This editor serializes it as <i>&lt;p&gt;&lt;/p&gt;</i>, and <i>value</i> stays <i>undefined</i> until the first edit. Normalize it if you store <i>null</i> for empty content.
            </p>
        </app-docsectiontext>
    `
})
export class MigrationDoc {
    before: Code = {
        typescript: `import { EditorModule } from '@openng/optimus-ui/editor';

@Component({
    imports: [EditorModule, FormsModule],
    template: \`<p-editor [(ngModel)]="html" [style]="{ height: '320px' }" (onTextChange)="changed($event.htmlValue)" />\`
})
export class Notes {
    html = '<p>Hello</p>';
}`
    };

    after: Code = {
        typescript: `import { EditorModule } from '@openng/optimus-ui/editor';
import { ToolbarUI } from './toolbar-ui'; // copied from the docs source

@Component({
    imports: [EditorModule, FormsModule, ToolbarUI],
    template: \`
        <p-editor-root [(ngModel)]="html" ariaLabel="Notes" (valueChange)="changed($event)">
            <p-editor-toolbar>
                <toolbar-ui />
            </p-editor-toolbar>
            <p-editor-content height="320px" />
        </p-editor-root>
    \`
})
export class Notes {
    html = '<p>Hello</p>';
}`
    };
}
