import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-compatibility-complete-plan-output-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The optional output entry produces SVG, PNG, JPEG, prepared print, and first-party PDF. Project scope includes collapsed and offscreen work. Portable custom content and supplied fonts and assets pass preflight before creation. Jobs
                return bytes and do not download automatically.
            </p>
            <p>
                The supported font profile uses explicitly supplied static TrueType bytes with embedding permission and supported glyphs. The profile covers Latin, unvocalized Arabic, unpointed Hebrew, and horizontal BMP CJK. Unsupported marks,
                scripts, formats, assets, and text overflow reject. Reader behavior has a separate qualification boundary.
            </p>
            <p>
                Raster output is one vertical strip of complete pages, at most 32,767 pixels on either axis and 67,108,864 pixels by default. Oversized output rejects with scope, scale, or format alternatives.
                <a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">Output</a> states the full options and limits.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCompatibilityCompletePlanOutputDoc {}
