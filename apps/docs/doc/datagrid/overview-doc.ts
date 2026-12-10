import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'overview-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                DataGrid is a compound grid built from parts: a root that holds the state, a table container that scrolls, and a head, body and footer made of rows and cells. Every part renders <i>data-scope="datagrid"</i>, a <i>data-part</i> and its
                state as attributes. The pages of the grid are being added.
            </p>
        </app-docsectiontext>
    `
})
export class OverviewDoc {}
