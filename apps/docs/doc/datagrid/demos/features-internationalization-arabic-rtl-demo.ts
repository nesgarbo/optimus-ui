import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, provideDataGridDefaults } from '@openng/optimus-ui/datagrid';
import { localeTextAr } from '../data/locale-text.ar';

interface Item {
    id: number;
    name: string;
    category: string;
    price: number;
    created: Date;
}

const NAMES = ['قلم حبر', 'دفتر ملاحظات', 'حقيبة ظهر', 'ساعة يد', 'هاتف ذكي', 'سماعات رأس', 'كتاب مصور', 'مصباح مكتب'];
const CATEGORIES = ['قرطاسية', 'إلكترونيات', 'إكسسوارات'];

const items: Item[] = Array.from({ length: 240 }, (_, id) => ({
    id,
    name: `${NAMES[id % NAMES.length]} ${id + 1}`,
    category: CATEGORIES[(id * 5) % CATEGORIES.length],
    price: Math.round(((id * 7919) % 100003) / 37) / 10,
    created: new Date(2026, id % 12, (id % 27) + 1)
}));

@Component({
    selector: 'data-grid-arabic-rtl-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: `
        <div dir="rtl" lang="ar">
            <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="المنتجات" selectionMode="multiple" [(selection)]="selection">
                <p-data-grid-table-container [style.height.px]="360">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="select" [width]="52" frozen="start">
                                    <p-data-grid-selection-checkbox-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                    <p-data-grid-thead-title>الاسم</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="150">
                                    <p-data-grid-thead-title>الفئة</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                    <p-data-grid-thead-title>السعر</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="created" dataType="date" [flex]="1" [minWidth]="170">
                                    <p-data-grid-thead-title>تاريخ الإضافة</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows">
                                <p-data-grid-cell field="select">
                                    <p-data-grid-selection-checkbox-ui />
                                </p-data-grid-cell>
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="price" />
                                <p-data-grid-cell field="created" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <p-data-grid-status-bar />
            </p-data-grid-root>
        </div>
    `,
    providers: [provideDataGridDefaults({ localeText: localeTextAr, locale: 'ar' })],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesInternationalizationArabicRtlDemo {
    readonly rows = items;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}
