/**
 * The AcroForm of a document: listing its fields, filling them in with appearance streams that show the values, and flattening it into the pages.
 */
import type { PdfFormField, PdfFormFieldType, PdfFormValues } from '@openng/optimus-ui/types/pdfeditor';
import type { PdfDocument } from './pdf-document';
import { canEncodeWinAnsi, encodeWinAnsi, standardFontMetrics, type StandardFontMetrics } from './pdf-fonts-standard';
import { PdfDict, PdfName, PdfRef, PdfStream, PdfString, type PdfObject, type PdfPageNode } from './pdf-objects';
import { addResource, appendContent, pageGeometry, userBoxToShown } from './pdf-page-content';
import { formatNumber } from './pdf-save';

interface Widget {
    dict: PdfDict;
    ref: PdfRef | null;
}

interface Field {
    name: string;
    dict: PdfDict;
    type: PdfFormFieldType;
    flags: number;
    widgets: Widget[];
}

const FLAG_READ_ONLY = 1;
const FLAG_REQUIRED = 2;
const FLAG_MULTILINE = 1 << 12;
const FLAG_PASSWORD = 1 << 13;
const FLAG_RADIO = 1 << 15;
const FLAG_PUSH = 1 << 16;
const FLAG_COMBO = 1 << 17;
const FLAG_COMB = 1 << 24;

const encoder = new TextEncoder();

function inherited(doc: PdfDocument, dict: PdfDict, key: string): PdfObject {
    let node: PdfDict | null = dict;

    for (let hops = 0; node && hops < 32; hops++) {
        if (node.has(key)) return doc.resolve(node.get(key));

        node = doc.getDict(node, 'Parent');
    }

    return null;
}

function textOf(value: PdfObject): string {
    if (value instanceof PdfString) return value.toText();
    if (value instanceof PdfName) return value.value;
    if (value instanceof PdfStream) return '';

    return '';
}

function typeOf(ft: string | null, flags: number): PdfFormFieldType {
    if (ft === 'Tx') return 'text';
    if (ft === 'Sig') return 'signature';
    if (ft === 'Ch') return flags & FLAG_COMBO ? 'dropdown' : 'list';
    if (ft === 'Btn') return flags & FLAG_PUSH ? 'button' : flags & FLAG_RADIO ? 'radio' : 'checkbox';

    return 'unknown';
}

function acroForm(doc: PdfDocument): PdfDict | null {
    return doc.getDict(doc.catalog, 'AcroForm');
}

/**
 * The terminal fields of the form, with their widgets.
 */
function collectFields(doc: PdfDocument): Field[] {
    const form = acroForm(doc);
    const roots = form ? doc.getArray(form, 'Fields') : null;
    const out: Field[] = [];
    const seen = new Set<PdfDict>();

    if (!roots) return out;

    const walk = (item: PdfObject, prefix: string, depth: number): void => {
        const dict = doc.resolve(item);

        if (!(dict instanceof PdfDict) || seen.has(dict) || depth > 32) return;

        seen.add(dict);

        const partial = dict.has('T') ? textOf(doc.resolve(dict.get('T'))) : '';
        const name = partial ? (prefix ? `${prefix}.${partial}` : partial) : prefix;
        const kids = doc.getArray(dict, 'Kids') ?? [];
        const children = kids.filter((k) => {
            const kid = doc.resolve(k);

            return kid instanceof PdfDict && (kid.has('T') || !(doc.getName(kid, 'Subtype') === 'Widget'));
        });

        if (children.length) {
            for (const kid of kids) walk(kid, name, depth + 1);

            return;
        }

        const widgets: Widget[] = [];

        if (kids.length) {
            for (const k of kids) {
                const kid = doc.resolve(k);

                if (kid instanceof PdfDict) widgets.push({ dict: kid, ref: k instanceof PdfRef ? k : null });
            }
        } else widgets.push({ dict, ref: item instanceof PdfRef ? item : null });

        const ft = inherited(doc, dict, 'FT');
        const ffValue = inherited(doc, dict, 'Ff');
        const flags = typeof ffValue === 'number' ? ffValue : 0;

        out.push({ name, dict, type: typeOf(ft instanceof PdfName ? ft.value : null, flags), flags, widgets });
    };

    for (const root of roots) walk(root, '', 0);

    return out;
}

function onState(doc: PdfDocument, widget: Widget): string {
    const ap = doc.getDict(widget.dict, 'AP');
    const normal = ap ? doc.getDict(ap, 'N') : null;

    for (const key of normal?.keys() ?? []) if (key !== 'Off') return key;

    return 'Yes';
}

function optionList(doc: PdfDocument, field: Field): { value: string; display: string }[] {
    const opt = inherited(doc, field.dict, 'Opt');

    if (!Array.isArray(opt)) return [];

    return opt.map((o) => {
        const item = doc.resolve(o);

        if (Array.isArray(item)) return { value: textOf(doc.resolve(item[0])), display: textOf(doc.resolve(item[1] ?? item[0])) };

        const text = textOf(item);

        return { value: text, display: text };
    });
}

function radioOptions(doc: PdfDocument, field: Field): string[] {
    const opt = optionList(doc, field);

    return field.widgets.map((w, i) => opt[i]?.display ?? onState(doc, w));
}

function valueOf(doc: PdfDocument, field: Field): PdfFormField['value'] {
    const v = inherited(doc, field.dict, 'V');

    switch (field.type) {
        case 'text':
            return textOf(v);
        case 'checkbox': {
            const state = v instanceof PdfName ? v.value : (doc.getName(field.widgets[0]?.dict ?? new PdfDict(), 'AS') ?? 'Off');

            return state !== 'Off' && state !== '';
        }
        case 'radio': {
            const name = v instanceof PdfName ? v.value : '';

            if (!name || name === 'Off') return '';

            const index = field.widgets.findIndex((w) => onState(doc, w) === name);

            return index >= 0 ? radioOptions(doc, field)[index] : '';
        }
        case 'dropdown':
        case 'list': {
            const opts = optionList(doc, field);
            const raw = Array.isArray(v) ? v.map((x) => textOf(doc.resolve(x))) : v === null ? [] : [textOf(v)];
            const shown = raw.map((r) => opts.find((o) => o.value === r)?.display ?? r);

            return field.type === 'dropdown' ? (shown[0] ?? '') : shown;
        }
        default:
            return '';
    }
}

function pageIndexes(doc: PdfDocument): Map<PdfDict, number> {
    const map = new Map<PdfDict, number>();

    doc.getPages().forEach((page, index) => {
        for (const annotation of page.annotations) map.set(annotation, index);
    });

    return map;
}

/**
 * Lists the fields of the form of a document, with where each widget is on the page as it is shown.
 *
 * @group Method
 */
export function readForm(doc: PdfDocument): PdfFormField[] {
    let fields: Field[];

    try {
        fields = collectFields(doc);
    } catch {
        return [];
    }

    const pages = doc.getPages();
    const located = pageIndexes(doc);
    const refs = doc.pageRefs();
    const out: PdfFormField[] = [];

    for (const field of fields) {
        let value: PdfFormField['value'] = '';
        let options: string[] = [];

        try {
            value = valueOf(doc, field);

            if (field.type === 'radio') options = radioOptions(doc, field);
            else if (field.type === 'dropdown' || field.type === 'list') options = optionList(doc, field).map((o) => o.display);
        } catch {
            // A field whose value cannot be read is listed with an empty one.
        }

        field.widgets.forEach((widget, w) => {
            let pageIndex = located.get(widget.dict) ?? -1;

            if (pageIndex < 0) {
                const p = widget.dict.get('P');

                if (p instanceof PdfRef) pageIndex = refs.findIndex((r) => r.num === p.num);
            }

            if (pageIndex < 0) return;

            const rect = rectOf(doc, widget.dict);

            if (!rect) return;

            const g = pageGeometry(pages[pageIndex]);
            const box = userBoxToShown({ x: rect[0], y: rect[1], width: rect[2] - rect[0], height: rect[3] - rect[1] }, g.width, g.height, g.rotation, g.x0, g.y0);

            out.push({
                name: field.name,
                type: field.type,
                page: pageIndex,
                ...box,
                readOnly: (field.flags & FLAG_READ_ONLY) !== 0,
                required: (field.flags & FLAG_REQUIRED) !== 0,
                multiline: field.type === 'text' && (field.flags & FLAG_MULTILINE) !== 0,
                options,
                value,
                option: field.type === 'radio' ? options[w] : undefined
            });
        });
    }

    return out;
}

function rectOf(doc: PdfDocument, dict: PdfDict): [number, number, number, number] | null {
    const rect = doc.getArray(dict, 'Rect');

    if (!rect || rect.length < 4) return null;

    const n = rect.slice(0, 4).map((r) => doc.resolve(r));

    if (!n.every((v) => typeof v === 'number')) return null;

    const [a, b, c, d] = n as number[];

    return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
}

// -------------------------------------------------------------------------------------------------
// Appearances
// -------------------------------------------------------------------------------------------------

function color(doc: PdfDocument, value: PdfObject, stroke: boolean): string {
    const array = Array.isArray(value) ? value.map((v) => doc.resolve(v)).filter((v): v is number => typeof v === 'number') : [];
    const n = array.map(formatNumber).join(' ');

    if (array.length === 1) return `${n} ${stroke ? 'G' : 'g'}`;
    if (array.length === 3) return `${n} ${stroke ? 'RG' : 'rg'}`;
    if (array.length === 4) return `${n} ${stroke ? 'K' : 'k'}`;

    return '';
}

interface Style {
    fontName: string;
    size: number;
    colorOps: string;
}

function parseDefaultAppearance(da: string): Style {
    const font = /\/([^\s/]+)\s+(-?[\d.]+)\s+Tf/.exec(da);
    const colorMatch = /((?:-?[\d.]+\s+){1,4})(g|rg|k)\b/.exec(da);

    return { fontName: font?.[1] ?? 'Helv', size: font ? parseFloat(font[2]) : 0, colorOps: colorMatch ? `${colorMatch[1].trim()} ${colorMatch[2]}` : '0 g' };
}

function fontFor(doc: PdfDocument, name: string): { ref: PdfRef | PdfDict; metrics: StandardFontMetrics } {
    const form = acroForm(doc)!;
    let resources = doc.getDict(form, 'DR');

    if (!resources) {
        resources = new PdfDict();
        form.set('DR', resources);
    }

    let fonts = doc.getDict(resources, 'Font');

    if (!fonts) {
        fonts = new PdfDict();
        resources.set('Font', fonts);
    }

    let entry = fonts.get(name);
    let dict = doc.resolve(entry);

    if (!(dict instanceof PdfDict)) {
        entry = doc.add(new PdfDict({ Type: PdfName.of('Font'), Subtype: PdfName.of('Type1'), BaseFont: PdfName.of('Helvetica'), Encoding: PdfName.of('WinAnsiEncoding') }));
        fonts.set(name, entry);
        dict = doc.resolve(entry) as PdfDict;
    }

    const base = doc.getName(dict, 'BaseFont') ?? 'Helvetica';

    return { ref: entry instanceof PdfRef ? entry : dict, metrics: standardFontMetrics(base) ?? standardFontMetrics('Helvetica')! };
}

function pdfText(bytes: Uint8Array): string {
    let out = '(';

    for (const b of bytes) out += b === 0x28 || b === 0x29 || b === 0x5c ? '\\' + String.fromCharCode(b) : b < 32 || b > 126 ? '\\' + b.toString(8).padStart(3, '0') : String.fromCharCode(b);

    return out + ')';
}

function wrap(text: string, width: number, measure: (t: string) => number): string[] {
    const lines: string[] = [];

    for (const paragraph of text.split(/\r\n|\r|\n/)) {
        let line = '';

        for (const word of paragraph.split(' ')) {
            const candidate = line ? `${line} ${word}` : word;

            if (!line || measure(candidate) <= width) line = candidate;
            else {
                lines.push(line);
                line = word;
            }
        }

        lines.push(line);
    }

    return lines;
}

/**
 * Draws the value of a text or choice field in a widget as its normal appearance.
 */
function textAppearance(doc: PdfDocument, field: Field, widget: Widget, display: string): void {
    const rect = rectOf(doc, widget.dict);

    if (!rect) return;

    const w = rect[2] - rect[0];
    const h = rect[3] - rect[1];
    const da = inherited(doc, field.dict, 'DA') ?? doc.resolve(acroForm(doc)?.get('DA'));
    const style = parseDefaultAppearance(da instanceof PdfString ? da.toText() : '');
    const font = fontFor(doc, style.fontName);
    const mk = doc.getDict(widget.dict, 'MK');
    const bs = doc.getDict(widget.dict, 'BS');
    const bc = mk ? color(doc, doc.resolve(mk.get('BC')), true) : '';
    const bg = mk ? color(doc, doc.resolve(mk.get('BG')), false) : '';
    const bw = bs && doc.getNumber(bs, 'W') !== null ? doc.getNumber(bs, 'W')! : bc ? 1 : 0;
    const quadding = inherited(doc, field.dict, 'Q');
    const q = typeof quadding === 'number' ? quadding : 0;
    const multiline = field.type === 'text' && (field.flags & FLAG_MULTILINE) !== 0;
    const comb = field.type === 'text' && (field.flags & FLAG_COMB) !== 0;
    const text = field.type === 'text' && field.flags & FLAG_PASSWORD ? '*'.repeat(display.length) : display;
    const safe = canEncodeWinAnsi(text) ? text : Array.from(text, (c) => (canEncodeWinAnsi(c) ? c : '?')).join('');
    const measure = (t: string, size: number) => font.metrics.widthOfText(t, size);
    const available = Math.max(w - 2 * bw - 4, 1);
    const { ascent, descent } = font.metrics;
    let size = style.size;

    if (size <= 0) {
        if (multiline) size = 12;
        else {
            size = Math.min(12, Math.max(4, (h - 2 * bw - 2) / ((ascent - descent) / 1000)));

            const natural = measure(safe, size);

            if (natural > available) size = Math.max(4, (size * available) / natural);
        }
    }

    let body = '';

    if (bg) body += `${bg} 0 0 ${formatNumber(w)} ${formatNumber(h)} re f\n`;
    if (bc && bw > 0) body += `${bc} ${formatNumber(bw)} w ${formatNumber(bw / 2)} ${formatNumber(bw / 2)} ${formatNumber(w - bw)} ${formatNumber(h - bw)} re S\n`;

    if (safe) {
        let text2 = `/Tx BMC\nq\n${formatNumber(bw)} ${formatNumber(bw)} ${formatNumber(w - 2 * bw)} ${formatNumber(h - 2 * bw)} re W n\nBT\n${style.colorOps}\n/${style.fontName} ${formatNumber(size)} Tf\n`;
        const maxLength = inherited(doc, field.dict, 'MaxLen');

        if (comb && typeof maxLength === 'number' && maxLength > 0) {
            const cell = (w - 2 * bw) / maxLength;
            const baseline = (h - ((ascent - descent) * size) / 1000) / 2 - (descent * size) / 1000;
            let x = bw;

            Array.from(safe)
                .slice(0, maxLength)
                .forEach((ch) => {
                    const cw = measure(ch, size);

                    text2 += `1 0 0 1 ${formatNumber(x + (cell - cw) / 2)} ${formatNumber(baseline)} Tm ${pdfText(encodeWinAnsi(ch))} Tj\n`;
                    x += cell;
                });
        } else {
            const lines = multiline ? wrap(safe, available, (t) => measure(t, size)) : [safe];
            const lineHeight = size * 1.15;

            lines.forEach((line, i) => {
                const lineWidth = measure(line, size);
                const x = q === 1 ? (w - lineWidth) / 2 : q === 2 ? w - bw - 2 - lineWidth : bw + 2;
                const baseline = multiline ? h - bw - 2 - (ascent * size) / 1000 - i * lineHeight : (h - ((ascent - descent) * size) / 1000) / 2 - (descent * size) / 1000;

                text2 += `1 0 0 1 ${formatNumber(x)} ${formatNumber(baseline)} Tm ${pdfText(encodeWinAnsi(line))} Tj\n`;
            });
        }

        body += text2 + 'ET\nQ\nEMC\n';
    }

    const stream = new PdfStream(
        new PdfDict({
            Type: PdfName.of('XObject'),
            Subtype: PdfName.of('Form'),
            BBox: [0, 0, w, h],
            Resources: new PdfDict({ Font: new PdfDict({ [style.fontName]: font.ref }) })
        }),
        encoder.encode(body)
    );

    widget.dict.set('AP', new PdfDict({ N: doc.add(stream) }));
}

/**
 * Draws the rows of a list box, the selected ones highlighted.
 */
function listAppearance(doc: PdfDocument, field: Field, widget: Widget, selected: string[]): void {
    const rect = rectOf(doc, widget.dict);

    if (!rect) return;

    const w = rect[2] - rect[0];
    const h = rect[3] - rect[1];
    const style = parseDefaultAppearance('');
    const font = fontFor(doc, style.fontName);
    const size = 12;
    const rows = optionList(doc, field);
    let body = `1 g 0 0 ${formatNumber(w)} ${formatNumber(h)} re f\n0.5 G 0.5 0.5 ${formatNumber(w - 1)} ${formatNumber(h - 1)} re S\n/Tx BMC q 1 1 ${formatNumber(w - 2)} ${formatNumber(h - 2)} re W n\n`;

    rows.forEach((row, i) => {
        const top = h - 1 - i * size * 1.15;

        if (selected.includes(row.display)) body += `0.6 0.75 0.9 rg 1 ${formatNumber(top - size * 1.15)} ${formatNumber(w - 2)} ${formatNumber(size * 1.15)} re f\n`;

        body += `BT 0 g /${style.fontName} ${size} Tf 2 ${formatNumber(top - size)} Td ${pdfText(encodeWinAnsi(row.display))} Tj ET\n`;
    });

    const stream = new PdfStream(new PdfDict({ Type: PdfName.of('XObject'), Subtype: PdfName.of('Form'), BBox: [0, 0, w, h], Resources: new PdfDict({ Font: new PdfDict({ [style.fontName]: font.ref }) }) }), encoder.encode(body + 'Q EMC\n'));

    widget.dict.set('AP', new PdfDict({ N: doc.add(stream) }));
}

/**
 * Gives a check box or radio button the two appearances it needs, when it has none.
 */
function buttonAppearance(doc: PdfDocument, field: Field, widget: Widget, on: string): void {
    const rect = rectOf(doc, widget.dict);

    if (!rect) return;

    const ap = doc.getDict(widget.dict, 'AP');
    const normal = ap ? doc.getDict(ap, 'N') : null;

    if (normal && normal.has(on) && normal.has('Off')) return;

    const w = rect[2] - rect[0];
    const h = rect[3] - rect[1];
    const radio = field.type === 'radio';
    const dingbats = doc.add(new PdfDict({ Type: PdfName.of('Font'), Subtype: PdfName.of('Type1'), BaseFont: PdfName.of('ZapfDingbats') }));
    const size = Math.min(w, h) * 0.8;
    const mark = radio ? 'l' : '4';
    const frame = new PdfDict({ Type: PdfName.of('XObject'), Subtype: PdfName.of('Form'), BBox: [0, 0, w, h], Resources: new PdfDict({ Font: new PdfDict({ ZaDb: dingbats }) }) });
    const onStream = new PdfStream(new PdfDict(frame.entries), encoder.encode(`q 0 g BT /ZaDb ${formatNumber(size)} Tf ${formatNumber((w - size * 0.8) / 2)} ${formatNumber((h - size * 0.7) / 2)} Td (${mark}) Tj ET Q\n`));
    const offStream = new PdfStream(new PdfDict(frame.entries), new Uint8Array(0));

    widget.dict.set('AP', new PdfDict({ N: new PdfDict({ [on]: doc.add(onStream), Off: doc.add(offStream) }) }));
}

function setAppearances(doc: PdfDocument, field: Field): void {
    const v = valueOf(doc, field);

    if (field.type === 'text' || field.type === 'dropdown') {
        for (const widget of field.widgets) textAppearance(doc, field, widget, typeof v === 'string' ? v : '');
    } else if (field.type === 'list') {
        for (const widget of field.widgets) listAppearance(doc, field, widget, Array.isArray(v) ? v : []);
    }
}

// -------------------------------------------------------------------------------------------------
// Filling in
// -------------------------------------------------------------------------------------------------

/**
 * Fills in the fields of the form with values by name. A name that is not in the form, or an option the field does not have, is ignored.
 *
 * @group Method
 */
export function applyFormValues(doc: PdfDocument, values: PdfFormValues): void {
    if (!Object.keys(values).length) return;

    let fields: Field[];

    try {
        fields = collectFields(doc);
    } catch {
        return;
    }

    for (const [name, value] of Object.entries(values)) {
        for (const field of fields.filter((f) => f.name === name)) {
            try {
                fill(doc, field, value);
            } catch {
                // A value the field cannot hold leaves the field as it was.
            }
        }
    }
}

function fill(doc: PdfDocument, field: Field, value: string | string[] | boolean): void {
    const dict = field.dict;
    const setCheck = (widgets: Widget[], active: string | null) => {
        for (const widget of widgets) {
            const state = onState(doc, widget);

            widget.dict.set('AS', PdfName.of(active !== null && state === active ? state : 'Off'));
        }
    };

    switch (field.type) {
        case 'text': {
            const text = Array.isArray(value) ? value.join('\n') : String(value ?? '');

            if (text) dict.set('V', PdfString.fromText(text));
            else dict.delete('V');

            setAppearances(doc, field);
            break;
        }
        case 'checkbox': {
            const first = field.widgets[0];

            if (!first) break;

            const on = onState(doc, first);

            if (value) {
                buttonAppearance(doc, field, first, on);
                dict.set('V', PdfName.of(on));
                setCheck(field.widgets, on);
            } else {
                dict.set('V', PdfName.of('Off'));
                setCheck(field.widgets, null);
            }

            break;
        }
        case 'radio': {
            if (!value || Array.isArray(value)) {
                dict.set('V', PdfName.of('Off'));
                setCheck(field.widgets, null);

                break;
            }

            const index = radioOptions(doc, field).indexOf(String(value));

            if (index < 0) break;

            const on = onState(doc, field.widgets[index]);

            for (const widget of field.widgets) buttonAppearance(doc, field, widget, onState(doc, widget));

            dict.set('V', PdfName.of(on));
            setCheck(field.widgets, on);
            break;
        }
        case 'dropdown': {
            const text = Array.isArray(value) ? (value[0] ?? '') : String(value ?? '');
            const options = optionList(doc, field);

            if (!text) dict.delete('V');
            else {
                const option = options.find((o) => o.display === text || o.value === text);

                if (!option) break;

                dict.set('V', PdfString.fromText(option.value));
            }

            setAppearances(doc, field);
            break;
        }
        case 'list': {
            const chosen = (Array.isArray(value) ? value : value ? [String(value)] : []).map(String);
            const options = optionList(doc, field);
            const picked = chosen.map((c) => options.find((o) => o.display === c || o.value === c)).filter((o): o is { value: string; display: string } => !!o);

            if (!picked.length) {
                dict.delete('V');
                dict.delete('I');
            } else {
                dict.set('V', picked.length === 1 ? PdfString.fromText(picked[0].value) : picked.map((p) => PdfString.fromText(p.value)));
                dict.set(
                    'I',
                    picked.map((p) => options.indexOf(p)).sort((a, b) => a - b)
                );
            }

            setAppearances(doc, field);
            break;
        }
    }
}

// -------------------------------------------------------------------------------------------------
// Flattening
// -------------------------------------------------------------------------------------------------

function activeAppearance(doc: PdfDocument, widget: Widget): { ref: PdfRef; stream: PdfStream } | null {
    const ap = doc.getDict(widget.dict, 'AP');

    if (!ap) return null;

    let entry = ap.get('N');
    let target = doc.resolve(entry);

    if (target instanceof PdfDict && !(target instanceof PdfStream)) {
        const state = doc.getName(widget.dict, 'AS');

        if (!state) return null;

        entry = target.get(state);
        target = doc.resolve(entry);
    }

    return target instanceof PdfStream && entry instanceof PdfRef ? { ref: entry, stream: target } : null;
}

/**
 * Makes the fields of the form part of the pages, so they can no longer be changed. Fields without an appearance are given one first, and
 * when the form asks for its appearances to be rebuilt (`NeedAppearances`) every text and choice field is redrawn.
 *
 * @group Method
 */
export function flattenForm(doc: PdfDocument): void {
    const form = acroForm(doc);

    if (!form) return;

    let fields: Field[];

    try {
        fields = collectFields(doc);
    } catch {
        return;
    }

    const rebuild = doc.resolve(form.get('NeedAppearances')) === true;

    for (const field of fields) {
        const missing = field.widgets.some((w) => !activeAppearance(doc, w));

        if ((rebuild || missing) && (field.type === 'text' || field.type === 'dropdown' || field.type === 'list')) setAppearances(doc, field);
    }

    const pages = doc.getPages();
    const byDict = new Map<PdfDict, PdfPageNode>();

    for (const page of pages) for (const annotation of page.annotations) byDict.set(annotation, page);

    const widgets = new Set<PdfDict>();
    const draw = new Map<PdfPageNode, string>();

    for (const field of fields) {
        for (const widget of field.widgets) {
            widgets.add(widget.dict);

            const page = byDict.get(widget.dict);
            const appearance = activeAppearance(doc, widget);
            const rect = rectOf(doc, widget.dict);
            const flags = doc.getNumber(widget.dict, 'F') ?? 0;

            // A hidden widget, or one that is not shown, leaves nothing on the page.
            if (!page || !appearance || !rect || flags & 2 || flags & 32) continue;

            const box = doc.getArray(appearance.stream.dict, 'BBox')?.map((n) => doc.resolve(n)) as number[] | undefined;
            const matrix = (doc.getArray(appearance.stream.dict, 'Matrix')?.map((n) => doc.resolve(n)) as number[] | undefined) ?? [1, 0, 0, 1, 0, 0];

            if (!box || box.length < 4 || matrix.length < 6) continue;

            const xs = [box[0], box[2]];
            const ys = [box[1], box[3]];
            const corners = xs.flatMap((x) => ys.map((y) => [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]]));
            const minX = Math.min(...corners.map((c) => c[0]));
            const maxX = Math.max(...corners.map((c) => c[0]));
            const minY = Math.min(...corners.map((c) => c[1]));
            const maxY = Math.max(...corners.map((c) => c[1]));
            const sx = maxX - minX ? (rect[2] - rect[0]) / (maxX - minX) : 1;
            const sy = maxY - minY ? (rect[3] - rect[1]) / (maxY - minY) : 1;
            const name = addResource(doc, page, 'XObject', 'Fm', appearance.ref);

            draw.set(page, (draw.get(page) ?? '') + `q ${formatNumber(sx)} 0 0 ${formatNumber(sy)} ${formatNumber(rect[0] - minX * sx)} ${formatNumber(rect[1] - minY * sy)} cm /${name} Do Q\n`);
        }
    }

    for (const [page, content] of draw) appendContent(doc, page, content);

    for (const page of pages) {
        const annots = doc.getArray(page.dict, 'Annots');

        if (!annots) continue;

        page.dict.set(
            'Annots',
            annots.filter((a) => {
                const d = doc.resolve(a);

                return !(d instanceof PdfDict && widgets.has(d));
            })
        );
    }

    doc.catalog.delete('AcroForm');
}
