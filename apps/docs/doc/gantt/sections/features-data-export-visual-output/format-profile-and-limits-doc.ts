import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-visual-output-format-profile-and-limits-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                SVG contains its fonts, images, vectors, text, clips, page metadata, and every page in a vertical strip. PNG and JPEG use the same strip with an explicit <i>pixelRatio</i>. JPEG quality defaults to 0.92 and its background to white.
                SVG and PNG default to transparent, while PDF and print default to white. Raster requires browser Canvas, FontFace, and createImageBitmap. Server output can use SVG and PDF.
            </p>
            <p>
                Default paper is A4 landscape, with 12 mm margins, 36 px rows, and 40 px daily cells. Explicit positive dimensions remain exact. Choose either <i>scale</i> or <i>fitWidthPages</i>. Grid and time headers, page labels, legend, revision,
                and dependency continuations repeat across both axes. Default <i>maxPages</i> is 10,000. Raster defaults to 67,108,864 total pixels and permits at most 32,767 pixels on either axis. Larger jobs reject with their required dimensions
                and options to reduce ratio or scope, or choose SVG or PDF. No image is silently clamped or returned partially complete.
            </p>
            <p>
                When a chart page's dependency list exceeds its footer, follow the continuation page reference. The appendix lists dependencies in authored order and gives inclusive source chart page ranges and their linked chart pages. Read the
                entries that include your source chart page to recover its ordered continuation list. In SVG, PDF, and prepared print, the chart footer links to the first relevant appendix page and each dependency ID links back to its first listed
                source chart page. The appendix counts toward <i>maxPages</i> and the preview total. Its preflight records have an empty task row range. Chart records retain their complete continuation metadata and original page references.
            </p>
            <p>
                The first-party PDF backend embeds static TrueType fonts and preserves searchable text. Its bounded profile supports Latin, unvocalized Arabic, unpointed Hebrew, and horizontal BMP CJK with a suitable supplied font. Unsupported
                scripts, marks, font formats, colors, or overflowing text boxes fail explicitly. Supported colors are opaque hex RGB and basic named colors. Image assets are complete JPEG or noninterlaced 8-bit grayscale or RGB PNG without alpha or
                palette. This profile does not promise tagged PDF or PDF/UA. The recorded static-font matrix was rendered and logically extracted with PDFium 153.0.7999.0. Poppler can return visually ordered RTL extraction; PDFKit logical copy
                remains unqualified. Font-specific rendering and logical-copy qualification remain explicit evidence.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportVisualOutputFormatProfileAndLimitsDoc {}
