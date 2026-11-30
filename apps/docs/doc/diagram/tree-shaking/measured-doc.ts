import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-tree-shaking-measured-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The built entry (<i>fesm2022/openng-optimus-ui-diagram.mjs</i>) is one module of about 2.4 MB before minification, and it imports the Optimus components that the editor parts use. A plain esbuild bundle (minified, Angular and RxJS
                external, no Angular linker or build optimizer) of the Optimus components and the diagram entry produced:
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Import</th>
                            <th>Minified</th>
                            <th>Gzip</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>createDiagramStore</i> only</td>
                            <td>2.23 MB</td>
                            <td>460 KB</td>
                        </tr>
                        <tr>
                            <td><i>DiagramRoot</i>, <i>DiagramViewport</i>, <i>DiagramNodeDef</i></td>
                            <td>2.23 MB</td>
                            <td>461 KB</td>
                        </tr>
                        <tr>
                            <td><i>DiagramModule</i></td>
                            <td>2.23 MB</td>
                            <td>461 KB</td>
                        </tr>
                        <tr>
                            <td><i>DiagramModule</i> and <i>DiagramUIModule</i></td>
                            <td>2.23 MB</td>
                            <td>461 KB</td>
                        </tr>
                        <tr>
                            <td>The whole entry (<i>import * as</i>)</td>
                            <td>2.36 MB</td>
                            <td>497 KB</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Without the Angular build step the Angular declarations of the classes are not removable, so nothing was dropped by choosing a smaller import: the spread between the smallest and the largest import is about 5%. The Angular application
                builder links and optimizes the library, and that step is what makes class-level tree shaking possible, so this table is a measured upper bound for the entry, not the size of your application. The complete size of the feature in your
                application was not measured here. Compare the production build of your own application, with and without the feature, before you make any size claim.
            </p>
        </app-docsectiontext>
    `
})
export class TreeShakingMeasuredDoc {}
