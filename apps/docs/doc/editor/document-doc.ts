import { Component, signal } from '@angular/core';
import { EDITOR_FILE_SIZE, EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DocumentUploadDropzoneUI, ToolbarDocumentUploadUI, UploadProgressUI } from '@/components/editor';
import { demoUploadHandler } from './demo-data';

@Component({
    selector: 'document-doc',
    standalone: true,
    imports: [EditorModule, ToolbarDocumentUploadUI, DocumentUploadDropzoneUI, UploadProgressUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>p-editor-document-upload</i> mirrors the image overlay for non-image files, which are inserted into the content as links. The inputs, the outputs and the two sub-parts are the same; only the defaults differ -
                <i>allowedTypes</i> resolves to the office and archive extensions, and <i>maxFileSize</i> defaults to 10MB.
            </p>
            <p>Use the named sizes from <i>EDITOR_FILE_SIZE</i> rather than a seven-digit literal.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Documents example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <document-upload-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-document-upload [handler]="uploadHandler" [maxFileCount]="3" [maxFileSize]="tenMB">
                    <p-editor-document-upload-dropzone>
                        <document-upload-dropzone-ui />
                    </p-editor-document-upload-dropzone>
                    <p-editor-document-upload-progress>
                        <upload-progress-ui />
                    </p-editor-document-upload-progress>
                </p-editor-document-upload>
                <p-editor-content height="14rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class DocumentDoc {
    readonly value = signal<string | undefined>(undefined);

    readonly tenMB = EDITOR_FILE_SIZE.TEN_MB;

    readonly uploadHandler = demoUploadHandler;
}
