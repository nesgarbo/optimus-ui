import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem } from '@openng/optimus-ui/types/imageviewer';

@Component({
    selector: 'imageviewer-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ImageViewer, Button],
    template: `
        <app-docptviewer [docs]="docs">
            <p-button label="Open viewer" icon="pi pi-images" (onClick)="visible.set(true)" />
            <p-imageviewer [(visible)]="visible" [images]="images" />
        </app-docptviewer>
    `
})
export class PTViewer {
    visible = signal(false);

    images: ImageViewerItem[] = [1, 2, 3].map((n) => ({ src: `https://primefaces.org/cdn/primeng/images/galleria/galleria${n}.jpg`, caption: `Image ${n}` }));

    docs = [
        {
            data: getPTOptions('ImageViewer'),
            key: 'ImageViewer'
        }
    ];
}
