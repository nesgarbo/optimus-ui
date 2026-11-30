import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-feature-surface-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Need</th>
                            <th>Start here</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>An editor with a toolbar and panels</td>
                            <td><a routerLink="/diagram" fragment="editor-composition-usage" class="doc-link">Editor Composition</a> and <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a>.</td>
                        </tr>
                        <tr>
                            <td>Reusable symbols and palette insertion</td>
                            <td><a routerLink="/diagram" fragment="symbols-usage" class="doc-link">Symbols</a> and <a routerLink="/diagram" fragment="palette-usage" class="doc-link">Palette</a>.</td>
                        </tr>
                        <tr>
                            <td>Pages, layers, containers or swimlanes</td>
                            <td>
                                <a routerLink="/diagram" fragment="pages-and-layers-usage" class="doc-link">Pages and Layers</a>, <a routerLink="/diagram" fragment="groups-and-containers-usage" class="doc-link">Groups and Containers</a> and
                                <a routerLink="/diagram" fragment="swimlanes-usage" class="doc-link">Swimlanes</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Automatic arrangement</td>
                            <td><a routerLink="/diagram" fragment="choose-a-layout-choose-by-graph" class="doc-link">Choose a Layout</a>.</td>
                        </tr>
                        <tr>
                            <td>BPMN, UML Class, ER, Activity or Sequence records</td>
                            <td><a routerLink="/diagram" fragment="domain-notation-choose-a-model" class="doc-link">Domain notation</a> and the notation guides. Register the matching store modules and any referenced symbols.</td>
                        </tr>
                        <tr>
                            <td>Files and printed output</td>
                            <td>
                                <a routerLink="/diagram" fragment="save-and-load-usage" class="doc-link">Save and Load</a>, <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a>,
                                <a routerLink="/diagram" fragment="print-usage" class="doc-link">Print</a> and <a routerLink="/diagram" fragment="bpmn-xml-usage" class="doc-link">BPMN XML</a>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class ArchitectureFeatureSurfaceDoc {}
