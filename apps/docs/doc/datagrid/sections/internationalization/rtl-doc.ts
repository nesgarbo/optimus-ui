import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesInternationalizationArabicRtlDemo } from '../../demos/features-internationalization-arabic-rtl-demo';

@Component({
    selector: 'dg-internationalization-rtl-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesInternationalizationArabicRtlDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Columns start at the right edge and the left arrow moves to the next column. No input is needed.</p>
            <h3 id="rtl-usage">Usage</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Press <i>ArrowLeft</i> on a focused cell of the Arabic grid: focus moves to the next column.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-arabic-rtl-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="rtl-what-mirrors">What mirrors</h3>
            <ul>
                <li>Frozen columns: start columns sit at the right edge.</li>
                <li>Keys: the arrows follow the screen, <i>Home</i> is the first column.</li>
                <li>Resizing: the resizer widens toward the end edge.</li>
                <li>Drags and range selection: they follow the direction.</li>
                <li>Icons that point to the start or end.</li>
                <li>Mixed text: a Latin code inside an Arabic name stays in place.</li>
            </ul>
            <h3 id="rtl-what-still-needs-setting">What still needs setting</h3>
            <p>
                Direction is layout only. Set <i>localeText</i> and <i>locale</i> for the language, and <i>lang</i> on the wrapper so assistive technology picks the right voice. In custom cell content use logical CSS properties such as
                <i>margin-inline-start</i> and <i>text-align: start</i>, so it mirrors too.
            </p>
            <h3 id="rtl-details">Details</h3>
            <ul>
                <li>A change of <i>dir</i> at run time is picked up while the grid is on screen.</li>
            </ul>
            <h3 id="rtl-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a></li>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="locale" class="doc-link">Locale</a></li>
                <li><a [routerLink]="'/datagrid/keyboard'" fragment="overview" class="doc-link">Keyboard</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgInternationalizationRtlDoc {
    readonly code1: Code = {
        html: `<div dir="rtl" lang="ar">
    <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="المنتجات" [localeText]="labelsAr" locale="ar"> ... </p-data-grid-root>
</div>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
    name: \`\${NAMES[id % NAMES.length]} \${id + 1}\`,
    category: CATEGORIES[(id * 5) % CATEGORIES.length],
    price: Math.round(((id * 7919) % 100003) / 37) / 10,
    created: new Date(2026, id % 12, (id % 27) + 1)
}));

@Component({
    selector: 'data-grid-arabic-rtl-demo',
    imports: [DataGridSelectionCheckboxUI, DataGridParts],
    standalone: true,
    template: \`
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
    \`,
    providers: [provideDataGridDefaults({ localeText: localeTextAr, locale: 'ar' })],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArabicRtlDemo {
    readonly rows = items;
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}`
    };
}
