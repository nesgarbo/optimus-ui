import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-llms-context-packs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Task</th>
                            <th>Include</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>First canvas</td>
                            <td><a routerLink="/diagram" fragment="architecture-usage" class="doc-link">Architecture</a> and <a routerLink="/diagram" fragment="setup-installation" class="doc-link">Setup</a>.</td>
                        </tr>
                        <tr>
                            <td>Custom content or controls</td>
                            <td>
                                The relevant guide (<a routerLink="/diagram" fragment="node-ui-and-native-fields-usage" class="doc-link">Node UI</a>, <a routerLink="/diagram" fragment="overlay-templates-usage" class="doc-link">Overlays</a>),
                                <a routerLink="/diagram" fragment="slots-and-contexts-usage" class="doc-link">Slots and contexts</a>, <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a> and the API tab.
                            </td>
                        </tr>
                        <tr>
                            <td>Data integration</td>
                            <td>
                                <a routerLink="/diagram" fragment="model-usage" class="doc-link">Model</a>, the relevant data guide (<a routerLink="/diagram" fragment="data-binding-usage" class="doc-link">Data binding</a>,
                                <a routerLink="/diagram" fragment="save-and-load-usage" class="doc-link">Save and load</a>) and <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Layout</td>
                            <td>
                                <a routerLink="/diagram" fragment="choose-a-layout-choose-by-graph" class="doc-link">Choose a layout</a>, the guide of the chosen provider and
                                <a routerLink="/diagram" fragment="layout-execution-and-ownership-usage" class="doc-link">Layout execution</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Notation or exchange</td>
                            <td>
                                <a routerLink="/diagram" fragment="domain-notation-choose-a-model" class="doc-link">Domain notation</a>, the basics and profile guides of the notation and the matching integration guide, such as
                                <a routerLink="/diagram" fragment="bpmn-xml-usage" class="doc-link">BPMN XML</a>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class LlmsContextPacksDoc {}
