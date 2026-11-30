import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-supported-profiles-portable-model-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the validation and the diagnostics of a profile to decide whether a candidate can be represented. A successful operation can still report approximation or loss. Preserving a native JSON graph is different from exchanging it
                through the notation or the visual format of another tool.
            </p>
            <p>
                The model codec supports schema version <i>1</i> with JSON-safe authored records. Runtime registries, browser objects, functions, route caches and selection are outside that format. The current ceilings of the codec are 16,000,000
                text units, a depth of <i>64</i>, 1,000,000 values and 100,000 records (<i>DIAGRAM_MODEL_LIMITS</i>); these resource bounds are not a capacity promise. See <a routerLink="/diagram" fragment="model-usage" class="doc-link">Model</a>.
            </p>
            <p>
                The basic geometry is the rectangle, the ellipse or the diamond. A symbol can draw a richer, bounded visual while it keeps a conservative picking and docking boundary. Symbol graphics support the path, rectangle, ellipse, text and PNG
                image forms, with inert transforms, paint, opacity and dash configuration.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>DIAGRAM_SYMBOL_LIMITS</i> field</th>
                            <th>Ceiling</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>graphics</i>, <i>ports</i></td>
                            <td><i>256</i> and <i>64</i> per definition</td>
                        </tr>
                        <tr>
                            <td><i>pathLength</i>, <i>pathCommands</i></td>
                            <td><i>32,768</i> characters and <i>1,024</i> commands</td>
                        </tr>
                        <tr>
                            <td><i>dimension</i>, <i>coordinate</i></td>
                            <td><i>4,096</i> intrinsic dimension and <i>65,536</i> coordinate magnitude</td>
                        </tr>
                        <tr>
                            <td><i>pngBytes</i></td>
                            <td><i>1,048,576</i> bytes</td>
                        </tr>
                        <tr>
                            <td><i>svgLength</i></td>
                            <td><i>131,072</i> characters</td>
                        </tr>
                        <tr>
                            <td><i>registrations</i></td>
                            <td><i>512</i> registry definitions</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>importDiagramSymbolSvg()</i> accepts a flat SVG root with a <i>0 0 width height</i> viewBox, the supported path, rect, ellipse and text elements, double-quoted attributes and the bounded transform and paint grammar. It rejects
                nested unsupported markup, entities, comments and declarations. It is not a browser SVG sanitizer or a general SVG renderer. Image sources are validated embedded PNG data: remote requests and SVG data URLs are outside this symbol
                profile. Registering a symbol does not make arbitrary HTML content portable. See <a routerLink="/diagram" fragment="symbols-usage" class="doc-link">Symbols</a>.
            </p>
        </app-docsectiontext>
    `
})
export class SupportedProfilesPortableModelDoc {}
