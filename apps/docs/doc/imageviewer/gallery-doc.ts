import { Component, signal } from '@angular/core';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem } from '@openng/optimus-ui/types/imageviewer';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gallery-doc',
    standalone: true,
    imports: [ImageViewer, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>With several images the viewer shows previous and next buttons, a counter and a strip of thumbnails. Use <i>thumbnail</i> for a small version of each image and <i>[(index)]</i> to open at a given picture.</p>
        </app-docsectiontext>
        <div class="card">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                @for (image of images; track image.src; let i = $index) {
                    <button type="button" class="p-0 border-0 bg-transparent cursor-pointer" (click)="show(i)">
                        <img [src]="image.thumbnail" [alt]="image.caption" class="w-full rounded-md" />
                    </button>
                }
            </div>
            <p-imageviewer [(visible)]="visible" [(index)]="index" [images]="images" [loop]="true" />
        </div>
        <app-code [code]="code" selector="image-viewer-gallery-demo"></app-code>
    `
})
export class GalleryDoc {
    visible = signal(false);

    index = signal(0);

    images: ImageViewerItem[] = [1, 2, 3, 4].map((n) => ({
        src: `https://primefaces.org/cdn/primeng/images/galleria/galleria${n}.jpg`,
        thumbnail: `https://primefaces.org/cdn/primeng/images/galleria/galleria${n}s.jpg`,
        caption: `Picture ${n}`,
        fileName: `picture-${n}.jpg`
    }));

    show(position: number) {
        this.index.set(position);
        this.visible.set(true);
    }

    code = {
        basic: `<p-imageviewer [(visible)]="visible" [(index)]="index" [images]="images" [loop]="true" />`,

        html: `<div class="card">
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        @for (image of images; track image.src; let i = $index) {
            <button type="button" (click)="show(i)">
                <img [src]="image.thumbnail" [alt]="image.caption" class="w-full rounded-md" />
            </button>
        }
    </div>
    <p-imageviewer [(visible)]="visible" [(index)]="index" [images]="images" [loop]="true" />
</div>`,

        typescript: `import { Component, signal } from '@angular/core';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem } from '@openng/optimus-ui/types/imageviewer';

@Component({
    selector: 'image-viewer-gallery-demo',
    templateUrl: './image-viewer-gallery-demo.html',
    standalone: true,
    imports: [ImageViewer]
})
export class ImageViewerGalleryDemo {
    visible = signal(false);

    index = signal(0);

    images: ImageViewerItem[] = [1, 2, 3, 4].map((n) => ({
        src: \`https://primefaces.org/cdn/primeng/images/galleria/galleria\${n}.jpg\`,
        thumbnail: \`https://primefaces.org/cdn/primeng/images/galleria/galleria\${n}s.jpg\`,
        caption: \`Picture \${n}\`,
        fileName: \`picture-\${n}.jpg\`
    }));

    show(position: number) {
        this.index.set(position);
        this.visible.set(true);
    }
}`
    };
}
