import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { ImportDoc } from '@/doc/imageviewer/import-doc';
import { BasicDoc } from '@/doc/imageviewer/basic-doc';
import { GalleryDoc } from '@/doc/imageviewer/gallery-doc';
import { OptionsDoc } from '@/doc/imageviewer/options-doc';
import { KeyboardDoc } from '@/doc/imageviewer/keyboard-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Image Viewer Component - Optimus UI"
        header="ImageViewer"
        description="Full screen viewer to browse images with zoom, pan, rotate, flip, thumbnails, captions and download."
        [docs]="docs"
        [apiDocs]="['ImageViewer']"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class ImageViewerDemo {
    docs = [
        { id: 'import', label: 'Import', component: ImportDoc },
        { id: 'basic', label: 'Basic', component: BasicDoc },
        { id: 'gallery', label: 'Gallery', component: GalleryDoc },
        { id: 'options', label: 'Options', component: OptionsDoc },
        { id: 'keyboard', label: 'Keyboard and gestures', component: KeyboardDoc }
    ];
}
