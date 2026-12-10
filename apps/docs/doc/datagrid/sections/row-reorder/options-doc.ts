import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-row-reorder-options-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The handle works only while a drop has a place in the data array. This page lists when it switches off, and the motion.</p>
            <h3 id="options-when-it-is-off">When it is off</h3>
            <p>The handle is disabled while the view is not in the order of the data. Its accessible name and <i>data-reason</i> say why:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Reason</th>
                            <th>When</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>server</i></td>
                            <td>the rows come from a server</td>
                        </tr>
                        <tr>
                            <td><i>columnar</i></td>
                            <td>the data is columnar, not an array of rows</td>
                        </tr>
                        <tr>
                            <td><i>sorted</i></td>
                            <td>a sort is on</td>
                        </tr>
                        <tr>
                            <td><i>filtered</i></td>
                            <td>a filter is on</td>
                        </tr>
                        <tr>
                            <td><i>grouped</i></td>
                            <td>the rows are grouped or pivoted</td>
                        </tr>
                        <tr>
                            <td><i>paged</i></td>
                            <td>the grid is paginated</td>
                        </tr>
                        <tr>
                            <td><i>frozen</i></td>
                            <td>rows are frozen at the top or the bottom</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>With <i>reorderableRows</i> off the handle is disabled without a reason. The texts are the labels <i>reorderRow</i>, <i>rowMoved</i>, <i>reorderUnavailable</i> and <i>reorderBlocked</i>.</p>
            <h3 id="options-motion">Motion</h3>
            <p>The dragged row and the rows it passed slide into place. <i>motion</i> turns it off, and so does <i>prefers-reduced-motion</i>.</p>
            <h3 id="options-details">Details</h3>
            <ul>
                <li>A drag released after the rows changed is discarded and announced with <i>dragDiscarded</i>.</li>
            </ul>
            <h3 id="options-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="keyboard" class="doc-link">Keyboard and buttons</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgRowReorderOptionsDoc {}
