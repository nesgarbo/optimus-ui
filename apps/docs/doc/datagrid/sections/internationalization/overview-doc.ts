import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-internationalization-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Three things change with the user's region: how values look and sort, what the grid says, and which way the layout runs. Each has its own setting.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>What</th>
                            <th>How</th>
                            <th>Page</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Number and date formats, sorting, search, parsing</td>
                            <td><i>locale</i> on the root</td>
                            <td><a [routerLink]="'/datagrid/internationalization'" fragment="locale" class="doc-link">Locale</a></td>
                        </tr>
                        <tr>
                            <td>The grid's texts, with plural forms</td>
                            <td><i>localeText</i> on the root, or defaults for the whole application</td>
                            <td><a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a></td>
                        </tr>
                        <tr>
                            <td>Right-to-left layout</td>
                            <td><i>dir="rtl"</i> on any ancestor</td>
                            <td><a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-a-grid-in-german">A grid in German</h3>
            <p>German texts and <i>locale="de"</i>. Type <i>apfel</i> in <strong>Suchen</strong> to find Äpfelschäler, then sort <strong>Bezeichnung</strong>: Ä sorts with A.</p>
            <h3 id="overview-setup">Setup</h3>
            <p>For an application in one language, set both once for every grid, in the bootstrap providers.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>For one grid, bind the same two inputs on the root.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The package ships English texts only. <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a> shows how to write a translation and keep it complete.</p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>Without <i>locale</i> and <i>localeText</i> the grid speaks English and formats with the browser's locale.</li>
                <li>Screen reader announcements use the translated texts, with the locale's plural rules.</li>
                <li>With <i>dir="rtl"</i> columns, arrows, resizers and frozen edges flip.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="formatting" class="doc-link">Formatting</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgInternationalizationOverviewDoc {
    readonly code1: Code = {
        typescript: `import { provideDataGridDefaults } from '@primeui/angular-datagrid';
import { localeTextDe } from './locale-text.de';

bootstrapApplication(App, { providers: [provideDataGridDefaults({ localeText: localeTextDe, locale: 'de' })] });`
    };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Artikel" locale="de" [localeText]="localeTextDe"> ... </p-data-grid-root>` };
}
