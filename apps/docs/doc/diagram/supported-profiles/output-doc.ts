import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-supported-profiles-output-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Output controls placed under a root select the viewport that the root owns directly, or accept an explicit <i>source</i>. The selected source supplies the committed geometry, the HTML templates, the nested SVG, the CSS, the generated
                content, the fonts and the images, including eligible offscreen content. Missing content or resources and unsupported rendering fail instead of returning a partial success.
            </p>
            <p>
                Detached export keeps portable scenes that are built from the complete saved snapshot, the approved geometry and the explicit options. Detached custom HTML and component types need portable adapters. See
                <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a> for the source selection, the color schemes, the background precedence and the strict resource failures.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Output</th>
                            <th>Boundary</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>SVG</td>
                            <td>Per-page models. Output from a rendered source embeds the captured HTML with <i>foreignObject</i>, and detached output uses portable graphics.</td>
                        </tr>
                        <tr>
                            <td>PNG</td>
                            <td>A transparent or opaque background; a single image or a bounded stream of tiles.</td>
                        </tr>
                        <tr>
                            <td>JPEG</td>
                            <td>An explicit opaque background is required, and a transparent JPEG is rejected.</td>
                        </tr>
                        <tr>
                            <td>Raster tiles</td>
                            <td>The caller consumes one tile at a time; streaming does not imply a stitched full-size image.</td>
                        </tr>
                        <tr>
                            <td>Print</td>
                            <td>Paper, margins and orientation, fit or tiled planning, a prepared browser document, readiness, the user print action and an explicit close.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Output from a rendered source finds and embeds the fonts and images it uses automatically. Missing bytes, fallback fonts or decode failures fail the output. Explicit <i>fonts</i> and <i>resourceProvider</i> options keep their keyed
                precedence and validation, and detached output acquires images and fonts only through an explicit resource provider. Embedded font declarations do not certify glyph coverage or identical shaping. Limits and cancellation are part of
                the result of an operation. See <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a> and <a routerLink="/diagram" fragment="print-usage" class="doc-link">Print</a> for the defaults and the resource
                budgets.
            </p>
            <p>
                Diagram has no direct PDF API, no real-time collaboration or collaborative Undo, no live execution overlays and no AI authoring. Descriptive diagrams do not run the processes or the code they depict. These product boundaries do not
                remove the ordinary editing, data and notation workflows that are implemented.
            </p>
            <p>
                See <a routerLink="/diagram" fragment="performance-usage" class="doc-link">Performance</a> for workload and resource guidance, and <a routerLink="/diagram" fragment="accessibility-usage" class="doc-link">Accessibility</a> for
                keyboard, focus and application validation.
            </p>
        </app-docsectiontext>
    `
})
export class SupportedProfilesOutputDoc {}
