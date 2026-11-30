import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-print-paint-and-crops-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A page <i>bounds</i> records its frame and the whitespace per side; it does not imply a crop. <i>clipBounds</i> supplies the crop: content exports omit it and <i>bounds: 'page'</i> sets it from the requested page bounds. A scene you
                build by hand that needs a crop must set <i>clipBounds</i> explicitly.
            </p>
            <p>
                Compiled viewport-stroked primitives keep their graphics, transforms and clips even if none of their paint reaches an ancestor clip at the original scale; the final print scale decides what is visible. Printing a scene or a
                JSON-cloned copy of it uses the same plain data and produces the same result, and SVG and raster output keep applying the explicit page and ancestor clips.
            </p>
        </app-docsectiontext>
    `
})
export class PrintPaintAndCropsDoc {}
