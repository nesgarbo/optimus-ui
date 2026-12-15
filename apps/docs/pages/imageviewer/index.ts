import { AppDoc } from '@/components/doc/app.doc';
import { AccessibilityDoc } from '@/doc/imageviewer/accessibility-doc';
import { BasicDoc } from '@/doc/imageviewer/basic-doc';
import { GalleryDoc } from '@/doc/imageviewer/gallery-doc';
import { ImportDoc } from '@/doc/imageviewer/import-doc';
import { OptionsDoc } from '@/doc/imageviewer/options-doc';
import { PTComponent } from '@/doc/imageviewer/pt/PTComponent';
import { Component } from '@angular/core';

@Component({
    template: `<app-doc
        docTitle="Angular Image Viewer Component - Optimus UI"
        header="ImageViewer"
        description="Full screen viewer to browse images with zoom, pan, rotate, flip, thumbnails, captions and download."
        [docs]="docs"
        [apiDocs]="['ImageViewer']"
        [ptDocs]="ptComponent"
        themeDocs="imageviewer"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ImageViewerDemo {
    docs = [
        {
            id: 'import',
            label: 'Import',
            component: ImportDoc
        },
        {
            id: 'basic',
            label: 'Basic',
            component: BasicDoc
        },
        {
            id: 'gallery',
            label: 'Gallery',
            component: GalleryDoc
        },
        {
            id: 'options',
            label: 'Options',
            component: OptionsDoc
        },
        {
            id: 'accessibility',
            label: 'Accessibility',
            component: AccessibilityDoc
        }
    ];

    ptComponent = PTComponent;
}
