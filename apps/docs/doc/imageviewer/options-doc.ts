import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem, ImageViewerLabels } from '@openng/optimus-ui/types/imageviewer';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'options-doc',
    standalone: true,
    imports: [ImageViewer, Button, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>showThumbnails</i>, <i>loop</i>, <i>closeOnBackdrop</i>, <i>minZoom</i>, <i>maxZoom</i> and <i>zoomStep</i> tune the behaviour. <i>labels</i> replaces any text of the interface, which is how the viewer is translated. The
                <i>onShow</i> and <i>onHide</i> events report when the dialog opens and closes.
            </p>
        </app-docsectiontext>
        <div class="card flex justify-center">
            <p-button label="Open in Spanish" icon="pi pi-images" (onClick)="visible.set(true)" />
            <p-imageviewer [(visible)]="visible" [images]="images" [labels]="labels" [showThumbnails]="false" [maxZoom]="4" [zoomStep]="1" />
        </div>
        <app-code [code]="code" selector="image-viewer-options-demo"></app-code>
    `
})
export class OptionsDoc {
    visible = signal(false);

    images: ImageViewerItem[] = [1, 2, 3].map((n) => ({ src: `https://primefaces.org/cdn/primeng/images/galleria/galleria${n}.jpg`, caption: `Imagen ${n}` }));

    labels: Partial<ImageViewerLabels> = {
        close: 'Cerrar',
        previous: 'Anterior',
        next: 'Siguiente',
        zoomIn: 'Acercar',
        zoomOut: 'Alejar',
        rotateLeft: 'Girar a la izquierda',
        rotateRight: 'Girar a la derecha',
        flipHorizontal: 'Voltear en horizontal',
        flipVertical: 'Voltear en vertical',
        reset: 'Restablecer',
        download: 'Descargar',
        counter: '{0} de {1}'
    };

    code = {
        basic: `<p-imageviewer [(visible)]="visible" [images]="images" [labels]="labels" [showThumbnails]="false" [maxZoom]="4" [zoomStep]="1" />`,

        html: `<div class="card flex justify-center">
    <p-button label="Open in Spanish" icon="pi pi-images" (onClick)="visible.set(true)" />
    <p-imageviewer [(visible)]="visible" [images]="images" [labels]="labels" [showThumbnails]="false" [maxZoom]="4" [zoomStep]="1" />
</div>`,

        typescript: `import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ImageViewer } from '@openng/optimus-ui/imageviewer';
import type { ImageViewerItem, ImageViewerLabels } from '@openng/optimus-ui/types/imageviewer';

@Component({
    selector: 'image-viewer-options-demo',
    templateUrl: './image-viewer-options-demo.html',
    standalone: true,
    imports: [ImageViewer, Button]
})
export class ImageViewerOptionsDemo {
    visible = signal(false);

    images: ImageViewerItem[] = [1, 2, 3].map((n) => ({ src: \`https://primefaces.org/cdn/primeng/images/galleria/galleria\${n}.jpg\`, caption: \`Imagen \${n}\` }));

    labels: Partial<ImageViewerLabels> = {
        close: 'Cerrar',
        previous: 'Anterior',
        next: 'Siguiente',
        zoomIn: 'Acercar',
        zoomOut: 'Alejar',
        rotateLeft: 'Girar a la izquierda',
        rotateRight: 'Girar a la derecha',
        flipHorizontal: 'Voltear en horizontal',
        flipVertical: 'Voltear en vertical',
        reset: 'Restablecer',
        download: 'Descargar',
        counter: '{0} de {1}'
    };
}`
    };
}
