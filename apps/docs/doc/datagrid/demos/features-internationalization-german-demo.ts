import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSelectionCheckboxUI, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { InputText } from '@openng/optimus-ui/inputtext';
import { localeTextDe } from '../data/locale-text.de';

const NAMEN = ['Äpfelschäler', 'Bürodrehstuhl', 'Straßenkarte', 'Öko-Wäscheständer', 'Zahnbürstenhalter', 'Übertopf', 'Kühlschrankthermometer', 'Maßband', 'Arbeitsplatzleuchte', 'Großraumbehälter'];
const KATEGORIEN = ['Küche', 'Büro', 'Haushalt', 'Garten'];

const artikel = Array.from({ length: 240 }, (_, id) => ({
    id,
    name: `${NAMEN[id % NAMEN.length]} ${id + 1}`,
    kategorie: KATEGORIEN[(id * 7) % KATEGORIEN.length],
    preis: Math.round(((id * 7919) % 100003) / 37) / 10,
    datum: new Date(2026, id % 12, (id % 27) + 1)
}));

@Component({
    selector: 'data-grid-german-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts, FormsModule, InputText, DataGridSortIconsUI],
    standalone: true,
    template: `
        <label class="flex items-center gap-2 mb-3">Suchen <input pInputText type="search" [ngModel]="query()" (ngModelChange)="query.set($event)" /></label>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Artikel" locale="de" [localeText]="localeText" selectionMode="multiple" [globalFilter]="query()" [globalFilterFields]="['name', 'kategorie']">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="auswahl" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [flex]="column.flex" [minWidth]="column.minWidth">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="auswahl"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="kategorie" />
                            <p-data-grid-cell field="preis" />
                            <p-data-grid-cell field="datum" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-empty-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-status-bar />
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesInternationalizationGermanDemo {
    readonly rows = artikel;
    readonly localeText = localeTextDe;
    readonly query = signal('');
    readonly columns: { field: string; title: string; flex: number; minWidth: number; dataType?: 'number' | 'date' }[] = [
        { field: 'name', title: 'Bezeichnung', flex: 2, minWidth: 240 },
        { field: 'kategorie', title: 'Kategorie', flex: 1, minWidth: 150 },
        { field: 'preis', title: 'Preis', flex: 1, minWidth: 130, dataType: 'number' },
        { field: 'datum', title: 'Datum', flex: 1, minWidth: 150, dataType: 'date' }
    ];
}
