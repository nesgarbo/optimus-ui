import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ssr-and-lifecycle-server-rendering-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The entry point <i>&#64;openng/optimus-ui/diagram</i> can be imported without <i>window</i> or <i>document</i>: the core has no Angular or DOM dependency, and every browser access in the parts is guarded (<i>ResizeObserver</i>,
                <i>requestAnimationFrame</i>, <i>document.fonts</i>, <i>navigator.clipboard</i> and <i>window</i> for the menu placement). Browser file selection, raster decoding, downloads, printing and the clipboard need browser facilities and an
                explicit action. A safe import does not mean that every method is a server method.
            </p>
            <p>
                This was checked by rendering the standalone shell above with <i>renderApplication</i> from <i>&#64;angular/platform-server</i> in plain Node.js, with the library built in partial mode and linked at run time. Before the render
                <i>window</i> and <i>document</i> were undefined. The server render of a root with two nodes and one connector took 36 ms and produced the root, the viewport with its screen-reader instructions and live region, the world layer, the
                connector and the node content.
            </p>
            <p>
                On the server the viewport has no measured size, so the visible query covers a zero-size area. In that run only the node at the origin was rendered as a rich view, the other node was drawn as an aggregate silhouette, and the client
                takes over after its first measurement. Treat the server output as a shell, not as a complete picture of the graph. The measurements, the fit and the content that depends on the size of the viewport are scheduled after client
                rendering. Whether the markup hydrates without a mismatch in your application has not been verified: test it with your own templates.
            </p>
        </app-docsectiontext>
    `
})
export class SsrAndLifecycleServerRenderingDoc {}
