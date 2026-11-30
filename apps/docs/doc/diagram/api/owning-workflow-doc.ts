import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-owning-workflow-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>API area</th>
                            <th>Guide</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Model records, geometry and immutable snapshots</td>
                            <td><a routerLink="/diagram" fragment="model-usage" class="doc-link">Model</a></td>
                        </tr>
                        <tr>
                            <td>Store writes, proposals, results and commands</td>
                            <td><a routerLink="/diagram" fragment="events-and-commands-usage" class="doc-link">Events and commands</a></td>
                        </tr>
                        <tr>
                            <td>Root and node injection, and template envelopes</td>
                            <td><a routerLink="/diagram" fragment="slots-and-contexts-usage" class="doc-link">Slots and contexts</a></td>
                        </tr>
                        <tr>
                            <td>Editor parts and their inherited models</td>
                            <td><a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a></td>
                        </tr>
                        <tr>
                            <td>Entry points and dependencies</td>
                            <td><a routerLink="/diagram" fragment="imports-entry-point" class="doc-link">Imports</a></td>
                        </tr>
                        <tr>
                            <td>Resource, notation and exchange boundaries</td>
                            <td><a routerLink="/diagram" fragment="supported-profiles-portable-model" class="doc-link">Supported profiles</a></td>
                        </tr>
                        <tr>
                            <td>Ownership and teardown</td>
                            <td><a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class ApiOwningWorkflowDoc {}
