import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-server-side-limits-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Some features need every row in the browser. With <i>dataMode="server"</i> or <i>"infinite"</i> the grid has only the blocks it loaded, so it refuses those features with an error instead of showing a wrong result. For example,
                <i>flashPlugin()</i> with <i>dataMode="server"</i> throws an error that names the flash plugin when the data source is set.
            </p>
            <h3 id="limits-combinations-that-are-refused">Combinations that are refused</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Plugin</th>
                            <th><i>server</i> and <i>infinite</i></th>
                            <th>Instead</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Frozen rows, live data, search and flash</td>
                            <td>Refused</td>
                            <td>Send the change or the question to the server.</td>
                        </tr>
                        <tr>
                            <td>Pivot</td>
                            <td>Works, not together with detail</td>
                            <td><a [routerLink]="'/datagrid/server-side'" fragment="pivot" class="doc-link">Pivot on the server</a>: the server groups and aggregates.</td>
                        </tr>
                        <tr>
                            <td>Tree</td>
                            <td>Works, not together with detail</td>
                            <td><a [routerLink]="'/datagrid/server-side'" fragment="tree" class="doc-link">Tree on the server</a>: children load when a row opens.</td>
                        </tr>
                        <tr>
                            <td>Group</td>
                            <td>Works, not together with detail</td>
                            <td><a [routerLink]="'/datagrid/server-side'" fragment="grouping" class="doc-link">Grouping on the server</a>.</td>
                        </tr>
                        <tr>
                            <td>Detail</td>
                            <td>Works, not with a group, tree or pivot</td>
                            <td>Without grouping, open the detail row as usual.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The Data modes column of <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a> lists every plugin.</p>
            <h3 id="limits-transactions">Transactions</h3>
            <p>A server grid takes transactions. See <a [routerLink]="'/datagrid/server-side'" fragment="transactions" class="doc-link">Changes from the server</a>.</p>
            <h3 id="limits-row-heights">Row heights</h3>
            <p>With server data the grid keeps one row height. See <a [routerLink]="'/datagrid/virtualization'" fragment="variable-height" class="doc-link">Rows of their own heights</a>.</p>
        </app-docsectiontext>
    `
})
export class DgServerSideLimitsDoc {}
