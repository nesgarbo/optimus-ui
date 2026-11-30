/**
 * Changing what a page shows: adding content to it, adding resources it names, and the geometry of a page that is shown turned.
 */
import type { PdfDocument } from './pdf-document';
import { PdfDict, PdfRef, PdfStream, type PdfObject, type PdfPageNode } from './pdf-objects';

/**
 * The six numbers of a PDF transformation matrix.
 *
 * @group Types
 */
export type Matrix = [number, number, number, number, number, number];

/**
 * A rectangle from its top left.
 *
 * @group Interface
 */
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

type Rotation = 0 | 90 | 180 | 270;

/**
 * Normalises any angle to 0, 90, 180 or 270.
 *
 * @group Method
 */
export function normalizeRotation(angle: number): Rotation {
    const turns = ((Math.round(angle / 90) % 4) + 4) % 4;

    return (turns * 90) as Rotation;
}

/**
 * The size of a page as it is shown: swapped when it is turned a quarter.
 *
 * @group Method
 */
export function shownSize(width: number, height: number, rotation: Rotation): { width: number; height: number } {
    return rotation === 90 || rotation === 270 ? { width: height, height: width } : { width, height };
}

/**
 * The matrix that takes a point of the page as it is shown, measured from its bottom left and going up, to user space.
 * `width` and `height` are those of the unrotated page; `x0` and `y0` are the origin of its crop box.
 *
 * @group Method
 */
export function shownToUser(width: number, height: number, rotation: Rotation, x0 = 0, y0 = 0): Matrix {
    switch (rotation) {
        case 90:
            return [0, 1, -1, 0, width + x0, y0];
        case 180:
            return [-1, 0, 0, -1, width + x0, height + y0];
        case 270:
            return [0, -1, 1, 0, x0, height + y0];
        default:
            return [1, 0, 0, 1, x0, y0];
    }
}

/**
 * The box a rectangle of user space takes in the page as it is shown, from its top left.
 *
 * @group Method
 */
export function userBoxToShown(box: Box, width: number, height: number, rotation: Rotation, x0 = 0, y0 = 0): Box {
    const shown = shownSize(width, height, rotation);
    const corner = (ux: number, uy: number): [number, number] => {
        const rx = ux - x0;
        const ry = uy - y0;
        let sx: number;
        let sy: number;

        switch (rotation) {
            case 90:
                sx = ry;
                sy = width - rx;
                break;
            case 180:
                sx = width - rx;
                sy = height - ry;
                break;
            case 270:
                sx = height - ry;
                sy = rx;
                break;
            default:
                sx = rx;
                sy = ry;
        }

        return [sx, shown.height - sy];
    };
    const a = corner(box.x, box.y);
    const b = corner(box.x + box.width, box.y + box.height);

    return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(a[0] - b[0]), height: Math.abs(a[1] - b[1]) };
}

/**
 * The crop box and rotation of a page, as the editor places things on it.
 *
 * @group Interface
 */
export interface PageGeometry {
    x0: number;
    y0: number;
    width: number;
    height: number;
    rotation: Rotation;
}

export function pageGeometry(page: PdfPageNode): PageGeometry {
    const [x0, y0, x1, y1] = page.cropBox;

    return { x0, y0, width: x1 - x0, height: y1 - y0, rotation: page.rotate };
}

// -------------------------------------------------------------------------------------------------
// Content and resources
// -------------------------------------------------------------------------------------------------

const wrapped = new WeakSet<PdfDict>();
const localised = new WeakSet<PdfDict>();

function bytesOf(text: string): Uint8Array {
    const out = new Uint8Array(text.length);

    for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;

    return out;
}

/**
 * Appends content to the end of a page. What the page drew before is wrapped in `q ... Q` once, so that its leftover graphics state cannot
 * touch what is added.
 *
 * @group Method
 */
export function appendContent(doc: PdfDocument, page: PdfPageNode, content: string): void {
    const dict = page.dict;
    const raw = dict.get('Contents');
    const current: PdfObject[] = [];
    const resolved = raw instanceof PdfRef ? doc.resolve(raw) : raw;

    if (Array.isArray(resolved)) current.push(...resolved);
    else if (raw instanceof PdfRef) current.push(raw);
    else if (raw instanceof PdfStream) current.push(doc.add(raw));

    if (!wrapped.has(dict)) {
        wrapped.add(dict);

        if (current.length) {
            current.unshift(doc.add(new PdfStream(new PdfDict(), bytesOf('q\n'))));
            current.push(doc.add(new PdfStream(new PdfDict(), bytesOf('\nQ\n'))));
        }
    }

    current.push(doc.add(new PdfStream(new PdfDict(), bytesOf(content))));
    dict.set('Contents', current);
}

/**
 * The page's own resources dictionary, made private to it: resources are often shared between pages, and adding to a shared one adds to all.
 *
 * @group Method
 */
export function ownResources(doc: PdfDocument, page: PdfPageNode): PdfDict {
    const existing = page.dict.get('Resources');
    const direct = existing instanceof PdfDict ? existing : null;

    if (direct && localised.has(direct)) return direct;

    const copy = new PdfDict(page.resources.entries);

    for (const category of ['Font', 'XObject', 'ExtGState']) {
        const sub = doc.getDict(page.resources, category);

        if (sub) copy.set(category, new PdfDict(sub.entries));
    }

    localised.add(copy);
    page.dict.set('Resources', copy);

    return copy;
}

/**
 * Adds an entry to a category of a page's resources and gives the name to use in the content. The name is not taken by anything else on the page.
 *
 * @group Method
 */
export function addResource(doc: PdfDocument, page: PdfPageNode, category: 'Font' | 'XObject' | 'ExtGState', prefix: string, value: PdfObject): string {
    const resources = ownResources(doc, page);
    let sub = resources.get(category);

    if (!(sub instanceof PdfDict)) {
        sub = new PdfDict();
        resources.set(category, sub);
    }

    let n = 1;

    while (sub.has(prefix + n)) n++;

    sub.set(prefix + n, value);

    return prefix + n;
}
