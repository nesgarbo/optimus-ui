/**
 * Helpers of the engine's tests: hand-built files, an encryptor, and pdf.js as an oracle. Not part of the public API.
 */
export const enc = new TextEncoder();
export const dec = new TextDecoder('latin1');

export function bytesOfText(text: string): Uint8Array {
    return Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
}

export function join(...parts: Uint8Array[]): Uint8Array {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;

    for (const p of parts) {
        out.set(p, at);
        at += p.length;
    }

    return out;
}

export interface BuiltPdf {
    bytes: Uint8Array;
    offsets: Map<number, number>;
    xrefAt: number;
}

/**
 * Writes a classic file from numbered objects. A string body is written as text; bytes as they are.
 */
export function buildPdf(objects: [number, string | Uint8Array][], trailer: string): BuiltPdf {
    const parts: Uint8Array[] = [bytesOfText('%PDF-1.4\n')];
    const offsets = new Map<number, number>();
    let length = parts[0].length;

    for (const [num, body] of objects) {
        offsets.set(num, length);

        const chunk = join(bytesOfText(`${num} 0 obj\n`), typeof body === 'string' ? bytesOfText(body) : body, bytesOfText('\nendobj\n'));

        parts.push(chunk);
        length += chunk.length;
    }

    const size = Math.max(...objects.map(([n]) => n)) + 1;
    let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;

    for (let n = 1; n < size; n++) xref += offsets.has(n) ? `${String(offsets.get(n)).padStart(10, '0')} 00000 n \n` : '0000000000 65535 f \n';

    parts.push(bytesOfText(`${xref}trailer\n<< /Size ${size} ${trailer} >>\nstartxref\n${length}\n%%EOF\n`));

    return { bytes: join(...parts), offsets, xrefAt: length };
}

export function stream(dict: string, data: string | Uint8Array): Uint8Array {
    const body = typeof data === 'string' ? bytesOfText(data) : data;

    return join(bytesOfText(`<< ${dict} /Length ${body.length} >>\nstream\n`), body, bytesOfText('\nendstream'));
}

/** One page that shows `text`, in the three objects a page needs. */
export function onePage(text: string, extraTrailer = ''): [number, string | Uint8Array][] {
    void extraTrailer;

    return [
        [1, '<< /Type /Catalog /Pages 2 0 R >>'],
        [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
        [3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 100] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>'],
        [4, stream('', `BT /F1 18 Tf 10 50 Td (${text}) Tj ET`)],
        [5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
    ];
}

type PdfJs = typeof import('pdfjs-dist');

let library: Promise<PdfJs> | undefined;

function pdfjs(): Promise<PdfJs> {
    return (library ??= (async () => {
        const lib = await import('pdfjs-dist');

        // @ts-ignore -- the worker has no types; evaluating it in the page makes pdf.js talk to it without a thread
        await import('pdfjs-dist/build/pdf.worker.mjs');

        return lib;
    })());
}

/**
 * Opens bytes in pdf.js, which is the oracle: how many pages it sees and the text of each. Operators are read to prove the page parses.
 */
export async function viaPdfJs(bytes: Uint8Array): Promise<{ pages: number; text: string[] }> {
    const lib = await pdfjs();
    const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 });
    const doc = await task.promise;
    const text: string[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();

        await page.getOperatorList();
        text.push(content.items.map((item) => ('str' in item ? item.str : '')).join(''));
    }

    const pages = doc.numPages;

    await task.destroy();

    return { pages, text };
}

/**
 * Draws a page with pdf.js and gives its pixels, from the top left.
 */
export async function renderWithPdfJs(bytes: Uint8Array, pageNumber = 1, scale = 1): Promise<{ width: number; height: number; pixel: (x: number, y: number) => [number, number, number, number] }> {
    const lib = await pdfjs();
    const task = lib.getDocument({ data: bytes.slice(), verbosity: 0 });
    const doc = await task.promise;
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');

    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    const context = canvas.getContext('2d')!;

    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    await task.destroy();

    return {
        width: canvas.width,
        height: canvas.height,
        pixel: (x, y) => Array.from(context.getImageData(Math.round(x), Math.round(y), 1, 1).data) as [number, number, number, number]
    };
}

// -------------------------------------------------------------------------------------------------
// Encryption
// -------------------------------------------------------------------------------------------------

export const PAD = Uint8Array.from([0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a]);

export async function aesCbc(key: Uint8Array, iv: Uint8Array, data: Uint8Array, pad: boolean): Promise<Uint8Array> {
    const k = await crypto.subtle.importKey('raw', key as BufferSource, 'AES-CBC', false, ['encrypt']);
    const out = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv: iv as BufferSource }, k, data as BufferSource));

    // Web Crypto always pads; without padding the extra block is dropped.
    return pad ? out : out.subarray(0, data.length);
}

export async function sha(algorithm: string, data: Uint8Array): Promise<Uint8Array> {
    return new Uint8Array(await crypto.subtle.digest(algorithm, data as BufferSource));
}

/** Algorithm 2.B of ISO 32000-2, for an empty password. */
export async function hash2B(salt: Uint8Array): Promise<Uint8Array> {
    let k = await sha('SHA-256', salt);

    for (let i = 0; ; i++) {
        const k1 = join(...Array.from({ length: 64 }, () => k));
        const e = await aesCbc(k.subarray(0, 16), k.subarray(16, 32), k1, false);
        let mod = 0;

        for (let n = 0; n < 16; n++) mod += e[n];

        k = await sha(['SHA-256', 'SHA-384', 'SHA-512'][mod % 3], e);

        if (i >= 63 && e[e.length - 1] <= i - 31) break;
    }

    return k.subarray(0, 32);
}
