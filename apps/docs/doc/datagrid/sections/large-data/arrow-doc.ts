import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-large-data-arrow-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Apache Arrow is a columnar binary format that many analytics servers, DuckDB and Polars can send. It stores one typed array per column, which is what a
                <a [routerLink]="'/datagrid/data-binding'" fragment="columnar-sources" class="doc-link">columnar source</a> holds, so the grid shows it without making row objects.
            </p>
            <h3 id="arrow-reading-arrow-ipc">Reading Arrow IPC</h3>
            <p>
                <i>readArrowIpc</i> reads Arrow IPC bytes into a source the grid takes as <i>data</i>. It reads the stream format (<i>.arrows</i>) and the file format (<i>.arrow</i>, Feather v2), and decompresses LZ4 and ZSTD buffers. The reader has
                no dependency and is not in the bundle unless it is imported.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Arrow</th>
                            <th>In the grid</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Numbers</td>
                            <td>Typed arrays, without a copy when the buffer is aligned</td>
                        </tr>
                        <tr>
                            <td>Text</td>
                            <td>Dictionary codes; dictionary-encoded columns keep their codes</td>
                        </tr>
                        <tr>
                            <td>Dates and timestamps</td>
                            <td>Milliseconds since the epoch</td>
                        </tr>
                        <tr>
                            <td>64 bit integers</td>
                            <td>A number when it fits a double, otherwise a <i>bigint</i></td>
                        </tr>
                        <tr>
                            <td>Decimals</td>
                            <td>Numbers</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>fields</i> lists each column with the <i>dataType</i> a column definition takes, so the columns can be made from the schema.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Limits</h4>
            <p>
                Pass <i>&#123; columns: ['id', 'price'] &#125;</i> to read only those columns; the others are skipped without being decoded. The reader refuses more than <i>maxRows</i> rows (134,217,728 by default) and stops once the unpacked columns
                pass <i>maxBytes</i> (32 times the file size, at least 64 MB). Both errors name the option. Lower them for files that come from users.
            </p>
            <p>A nested or binary column throws an error that names the column and its type. Flatten it on the server, send it as text, or convert it by hand starting from the adapter below.</p>
            <p>A compressed file costs decoding time in the browser and an uncompressed one almost none. Compress where the network is the cost.</p>
            <h4>Computed columns on Arrow data</h4>
            <p>A <i>valueGetter</i> works on a columnar source as it does on objects. Read only what the result needs inside the getter and do not keep the row: it moves to the next row on the next call.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Prefer column names that are not numbers, such as <i>c0</i> over <i>"0"</i>; the grid handles both, but names that are not array indexes are cheaper.</p>
            <p><i>columnarRowIndex(row)</i> from <i>&#64;primeui/angular-datagrid</i> gives the source row a row object reads, or <i>-1</i> for anything else. Use it for an id computed from the position:</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>With apache-arrow</h4>
            <p>The grid also takes a table read with <i>apache-arrow</i>. This adapter converts numbers, text, booleans and timestamps; a nested or binary column needs a custom conversion.</p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="arrow-details">Details</h3>
            <ul>
                <li>A <i>date32</i>, a <i>date64</i> and a timestamp without a time zone show as that day and time in the browser's time zone.</li>
            </ul>
            <h3 id="arrow-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">Worker</a></li>
                <li><a [routerLink]="'/datagrid/large-data'" fragment="finding-rows" class="doc-link">Row lookup by key</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgLargeDataArrowDoc {
    readonly code1: Code = {
        typescript: `import { signal } from '@angular/core';
import { readArrowIpc } from '@primeui/angular-datagrid';

const rows = signal<unknown>([]);
const response = await fetch('/orders.arrows');
const { source, fields, rowCount } = readArrowIpc(await response.arrayBuffer());

rows.set(source);`
    };
    readonly code2: Code = { typescript: `for (const field of fields) columns.push({ field: field.name, header: field.name, dataType: field.dataType });` };
    readonly code3: Code = {
        typescript: `export class SalesPage {
    readonly total = (row: Sale) => row.price * row.quantity;
}`
    };
    readonly code4: Code = { html: `<p-data-grid-thead-cell field="total" dataType="number" [valueGetter]="total" />` };
    readonly code5: Code = {
        typescript: `export class SalesPage {
    readonly rowNumber = (row: unknown) => columnarRowIndex(row) + 1;
}`
    };
    readonly code6: Code = { html: `<p-data-grid-thead-cell field="n" dataType="number" [valueGetter]="rowNumber" />` };
    readonly code7: Code = {
        typescript: `import { DataType, type Table, type Vector } from 'apache-arrow';
import { type ColumnarSource, type ColumnVector, createColumnarSource } from '@primeui/angular-datagrid';

function missing(vector: Vector): Uint32Array | undefined {
    if (vector.nullCount === 0) return undefined;

    const nulls = new Uint32Array(Math.ceil(vector.length / 32));

    for (let row = 0; row < vector.length; row++) if (!vector.isValid(row)) nulls[row >>> 5] |= 1 << (row & 31);

    return nulls;
}

function toColumn(vector: Vector): ColumnVector {
    const { type } = vector;
    const nulls = missing(vector);

    if (DataType.isDictionary(type)) {
        const codes = new Uint32Array(vector.length);
        let row = 0;

        for (const chunk of vector.data) {
            codes.set(chunk.values.subarray(chunk.offset, chunk.offset + chunk.length), row);
            row += chunk.length;
        }

        return { type: 'string', codes, dictionary: Array.from(vector.data[0].dictionary as Iterable<string>), nulls };
    }

    if (DataType.isUtf8(type)) {
        const dictionary: string[] = [];
        const index = new Map<string, number>();
        const codes = new Uint32Array(vector.length);

        for (let row = 0; row < vector.length; row++) {
            const text = vector.get(row) as string | null;

            if (text === null) continue;

            let code = index.get(text);

            if (code === undefined) index.set(text, (code = dictionary.push(text) - 1));

            codes[row] = code;
        }

        return { type: 'string', codes, dictionary, nulls };
    }

    if (DataType.isBool(type)) return { type: 'boolean', values: Uint8Array.from({ length: vector.length }, (_, row) => (vector.get(row) ? 1 : 0)), nulls };

    if (DataType.isTimestamp(type)) {
        const perMillisecond = [0.001, 1, 1000, 1_000_000][type.unit];

        return { type: 'date', values: Float64Array.from({ length: vector.length }, (_, row) => Number(vector.get(row) ?? 0) / perMillisecond), nulls };
    }

    const values = vector.toArray();

    if (values instanceof BigInt64Array || values instanceof BigUint64Array) return { type: 'bigint', values, nulls };

    return { type: 'number', values: values as Float64Array, nulls };
}

export function fromArrow(table: Table): ColumnarSource {
    const columns: Record<string, ColumnVector> = {};

    for (const field of table.schema.fields) columns[field.name] = toColumn(table.getChild(field.name)!);

    return createColumnarSource(table.numRows, columns, { validateCodes: false });
}`
    };
}
