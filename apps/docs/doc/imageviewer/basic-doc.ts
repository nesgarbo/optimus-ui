import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem } from '@openng/optimus-ui/types/imageviewer';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'basic-doc',
    standalone: true,
    imports: [ImageViewer, Button, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Bind the list with <i>images</i> and open the viewer with <i>[(visible)]</i>. The viewer does not render a trigger, so any element can open it.</p>
        </app-docsectiontext>
        <div class="card flex justify-center">
            <p-button label="Open viewer" icon="pi pi-images" (onClick)="visible.set(true)" />
            <p-imageviewer [(visible)]="visible" [images]="images" />
        </div>
        <app-code [code]="code" selector="image-viewer-basic-demo"></app-code>
    `
})
export class BasicDoc {
    visible = signal(false);

    images: ImageViewerItem[] = [{ src: 'https://primefaces.org/cdn/primeng/images/galleria/galleria1.jpg', caption: 'Mountain lake', fileName: 'mountain-lake.jpg' }];

    code = {
        basic: `<p-button label="Open viewer" (onClick)="visible.set(true)" />
<p-imageviewer [(visible)]="visible" [images]="images" />`,

        html: `<div class="card flex justify-center">
    <p-button label="Open viewer" icon="pi pi-images" (onClick)="visible.set(true)" />
    <p-imageviewer [(visible)]="visible" [images]="images" />
</div>`,

        typescript: `import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem } from '@openng/optimus-ui/types/imageviewer';

@Component({
    selector: 'image-viewer-basic-demo',
    templateUrl: './image-viewer-basic-demo.html',
    standalone: true,
    imports: [ImageViewer, Button]
})
export class ImageViewerBasicDemo {
    visible = signal(false);

    images: ImageViewerItem[] = [{ src: 'https://primefaces.org/cdn/primeng/images/galleria/galleria1.jpg', caption: 'Mountain lake', fileName: 'mountain-lake.jpg' }];
}`
    };
}
