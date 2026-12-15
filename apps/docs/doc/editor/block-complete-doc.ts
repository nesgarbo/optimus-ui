import { Component, signal } from '@angular/core';
import { EDITOR_FILE_SIZE, EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { EditorUIModule } from '@/components/editor';
import { MENTION_USERS, demoUploadHandler } from './demo-data';

@Component({
    selector: 'block-complete-doc',
    standalone: true,
    imports: [EditorModule, EditorUIModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Every block-mode part wired into a single editor: the hover bar, the block menu and its submenu, the slash palette, the context toolbar, mentions, tables and both upload overlays.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="blocks" mode="block" markdown placeholder="Type / for commands" slashPlaceholder="Type to search" checklistPlaceholder="To-Do" ariaLabel="Complete block editor">
                <p-editor-block-controls>
                    <block-controls-ui />
                </p-editor-block-controls>
                <p-editor-block-menu>
                    <block-menu-ui />
                    <p-editor-block-submenu>
                        <ng-template pEditorBlockSubmenuDef let-activeSubmenu="activeSubmenu">
                            @if (activeSubmenu === 'turnInto') {
                                <block-turn-into-submenu-ui />
                            }
                            @if (activeSubmenu === 'color') {
                                <block-color-submenu-ui />
                            }
                        </ng-template>
                    </p-editor-block-submenu>
                </p-editor-block-menu>
                <p-editor-slash-menu>
                    <slash-menu-ui />
                </p-editor-slash-menu>
                <p-editor-context-toolbar>
                    <context-toolbar-ui />
                    <p-editor-context-toolbar-more>
                        <context-toolbar-more-ui />
                    </p-editor-context-toolbar-more>
                </p-editor-context-toolbar>
                <p-editor-mention-menu [handler]="mentionHandler" filterField="name" [template]="mentionTemplate">
                    <mention-list-ui />
                </p-editor-mention-menu>
                <p-editor-image-upload [handler]="uploadHandler" [maxFileSize]="oneMB">
                    <p-editor-image-upload-dropzone>
                        <image-upload-dropzone-ui />
                    </p-editor-image-upload-dropzone>
                    <p-editor-image-upload-progress>
                        <upload-progress-ui />
                    </p-editor-image-upload-progress>
                </p-editor-image-upload>
                <p-editor-document-upload [handler]="uploadHandler" [maxFileSize]="tenMB">
                    <p-editor-document-upload-dropzone>
                        <document-upload-dropzone-ui />
                    </p-editor-document-upload-dropzone>
                    <p-editor-document-upload-progress>
                        <upload-progress-ui />
                    </p-editor-document-upload-progress>
                </p-editor-document-upload>
                <p-editor-table-column-menu>
                    <table-column-options-ui />
                    <p-editor-table-column-submenu>
                        <table-column-options-submenu-ui />
                    </p-editor-table-column-submenu>
                </p-editor-table-column-menu>
                <p-editor-table-row-menu>
                    <table-row-options-ui />
                    <p-editor-table-row-submenu>
                        <table-row-options-submenu-ui />
                    </p-editor-table-row-submenu>
                </p-editor-table-row-menu>
                <p-editor-table-cell-menu>
                    <table-cell-options-ui />
                    <p-editor-table-cell-submenu>
                        <table-cell-options-submenu-ui />
                    </p-editor-table-cell-submenu>
                </p-editor-table-cell-menu>
                <p-editor-content height="24rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class BlockCompleteDoc {
    readonly blocks = signal<string[] | undefined>(['<h2>Welcome</h2>', '<p>Start editing to explore the features. Type <code>/</code> for slash commands.</p>']);

    readonly oneMB = EDITOR_FILE_SIZE.ONE_MB;

    readonly tenMB = EDITOR_FILE_SIZE.TEN_MB;

    readonly uploadHandler = demoUploadHandler;

    readonly mentionHandler = () => MENTION_USERS;

    readonly mentionTemplate = (data: (typeof MENTION_USERS)[number]) => `@${data.name}`;
}
