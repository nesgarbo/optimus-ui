/**
 * Copying a page from one document into another, with everything it needs: its content, resources, fonts, images and annotations.
 */
import type { PdfDocument } from './pdf-document';
import { PdfDict, PdfName, PdfRef, PdfStream, type PdfObject } from './pdf-objects';

/**
 * Copies a page of `source` into `target`, as an object of the target that is not in its page tree yet. The attributes the page inherited are
 * written into it. A link from the page to another page of the source is dropped.
 *
 * @group Method
 */
export function importPage(target: PdfDocument, source: PdfDocument, index: number): PdfRef {
    const node = source.page(index);
    const pageNums = new Set(source.pageRefs().map((r) => r.num));
    const self = node.ref;
    const map = new Map<number, PdfRef>();
    const queue: [PdfObject, PdfRef][] = [];
    const created = target.add(null);

    if (self) map.set(self.num, created);

    const copy = (value: PdfObject): PdfObject => {
        if (value instanceof PdfRef) {
            if (pageNums.has(value.num) && value.num !== self?.num) return null;

            let ref = map.get(value.num);

            if (!ref) {
                ref = target.add(null);
                map.set(value.num, ref);

                const object = source.resolve(value);

                if (object !== null) queue.push([object, ref]);
            }

            return ref;
        }

        if (Array.isArray(value)) return value.map(copy);
        if (value instanceof PdfDict) return copyDict(value);
        if (value instanceof PdfStream) return new PdfStream(copyDict(value.dict), value.data);

        return value;
    };
    const copyDict = (dict: PdfDict, skip?: string): PdfDict => {
        const out = new PdfDict();

        for (const [key, entry] of dict.entries) if (key !== skip) out.set(key, copy(entry));

        return out;
    };

    const page = copyDict(node.dict, 'Parent');

    if (!node.dict.has('Resources')) page.set('Resources', copy(node.resources));
    if (!node.dict.has('MediaBox')) page.set('MediaBox', [...node.mediaBox]);
    if (!node.dict.has('CropBox') && node.cropBox.some((n, i) => n !== node.mediaBox[i])) page.set('CropBox', [...node.cropBox]);
    if (!node.dict.has('Rotate') && node.rotate) page.set('Rotate', node.rotate);

    page.set('Type', PdfName.of('Page'));

    // The queue is drained after the page is built, because copying the page is what fills it.
    for (let i = 0; i < queue.length; i++) {
        const [object, ref] = queue[i];

        target.set(ref, copy(object));
    }

    target.set(created, page);
    registerFields(target, source, node.dict, map);

    return created;
}

/**
 * Lists the top-level fields of the widgets a copied page brought in under the form of the target, so that they remain fields.
 */
function registerFields(target: PdfDocument, source: PdfDocument, page: PdfDict, map: Map<number, PdfRef>): void {
    const annots = source.getArray(page, 'Annots');

    if (!annots) return;

    const tops = new Set<number>();

    for (const item of annots) {
        let ref = item instanceof PdfRef ? item : null;
        let dict = source.resolve(item);

        if (!(dict instanceof PdfDict) || source.getName(dict, 'Subtype') !== 'Widget') continue;

        for (let hops = 0; hops < 32; hops++) {
            const parent = dict instanceof PdfDict ? dict.get('Parent') : undefined;

            if (!(parent instanceof PdfRef)) break;

            ref = parent;
            dict = source.resolve(parent);
        }

        if (ref) tops.add(ref.num);
    }

    if (!tops.size) return;

    const catalog = target.catalog;
    let form = target.getDict(catalog, 'AcroForm');

    if (!form) {
        form = new PdfDict({ Fields: [] });
        catalog.set('AcroForm', form);
    }

    let fields = target.getArray(form, 'Fields');

    if (!fields) {
        fields = [];
        form.set('Fields', fields);
    }

    for (const num of tops) {
        const ref = map.get(num);

        if (ref && !fields.some((f) => f instanceof PdfRef && f.num === ref.num)) fields.push(ref);
    }
}
