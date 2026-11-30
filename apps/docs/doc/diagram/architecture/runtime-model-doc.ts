import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-runtime-model-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Diagram separates the saved model from the state of each canvas. The root can create a managed store from <i>[value]</i>, or borrow an application store through <i>[store]</i>. Each root creates its own interaction session.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Layer</th>
                            <th>Owned by</th>
                            <th>What it controls</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Model</td>
                            <td>Root-owned or supplied <i>DiagramStore</i></td>
                            <td>Pages, layers, nodes, connectors, labels, transactions and history.</td>
                        </tr>
                        <tr>
                            <td>Interaction</td>
                            <td><i>DiagramRoot</i> and its session</td>
                            <td>Selection, focus, tools, zoom, pan, commands and editing previews.</td>
                        </tr>
                        <tr>
                            <td>Rendering</td>
                            <td><i>DiagramViewport</i></td>
                            <td>Node content, connector paths, labels, guides and swimlane tools.</td>
                        </tr>
                        <tr>
                            <td>Presentation</td>
                            <td>Application</td>
                            <td>Toolbar, panels, node templates and other controls.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class ArchitectureRuntimeModelDoc {}
