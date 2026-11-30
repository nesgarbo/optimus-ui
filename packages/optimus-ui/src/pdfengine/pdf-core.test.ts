import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { aesCbcDecrypt, md5, PdfPasswordError, rc4 } from './pdf-crypt';
import { PdfDocument } from './pdf-document';
import { applyPredictor, decodeAscii85, decodeAsciiHex, decodeLzw, decodeRunLength, encodeFlate, inflate, inflateAsync } from './pdf-filters';
import { parseContentStream, parseObject } from './pdf-parser';
import { PdfDict, PdfName, PdfRef, PdfString, type PdfObject } from './pdf-objects';
import { aesCbc, bytesOfText, buildPdf, dec, enc, hash2B, join, onePage, PAD, sha, stream, viaPdfJs } from './pdf-test-support';

const text = (o: PdfObject) => (o instanceof PdfString ? o.toText() : '');

/** The text a document shows, read by the engine itself from its content streams. */
async function shown(doc: PdfDocument): Promise<string[]> {
    const out: string[] = [];

    for (let i = 0; i < doc.pageCount; i++) {
        let s = '';

        for (const content of doc.page(i).contents) {
            for (const op of parseContentStream((await doc.decodeStream(content)).data)) if (op.op === 'Tj') s += text(op.args[0]);
        }

        out.push(s);
    }

    return out;
}

describe('parser', () => {
    it('reads every kind of object', () => {
        const dict = parseObject('<< /A (a\\(b\\)\\101\\n\\\nz) /B <4142 4> /C /N#41me /D [1 2.5 -.5 3 0 R true null] /E 12 0 R /F << /G [[]] >> >>') as PdfDict;

        expect(text(dict.get('A')!)).toBe('a(b)A\nz');
        expect(Array.from((dict.get('B') as PdfString).bytes)).toEqual([0x41, 0x42, 0x40]);
        expect((dict.get('C') as PdfName).value).toBe('NAme');
        expect(dict.get('D')).toEqual([1, 2.5, -0.5, new PdfRef(3, 0), true, null]);
        expect(dict.get('E')).toEqual(new PdfRef(12, 0));
        expect(((dict.get('F') as PdfDict).get('G') as PdfObject[]).length).toBe(1);
    });

    it('reads a content stream, with an inline image whose data holds "EI"', () => {
        const stream = join(bytesOfText('q 1 0 0 1 10 20 cm BT /F1 12 Tf (Hi) Tj ET BI /W 6 /H 1 /CS /G /BPC 8 ID '), bytesOfText('ab EI '), bytesOfText('\nEI Q'));
        const ops = [...parseContentStream(stream)];

        expect(ops.map((o) => o.op)).toEqual(['q', 'cm', 'BT', 'Tf', 'Tj', 'ET', 'BI', 'Q']);
        expect(ops[1].args).toEqual([1, 0, 0, 1, 10, 20]);

        const image = ops[6].inlineImage!;

        expect(dec.decode(image.data)).toBe('ab EI ');
        expect((image.dict.get('ColorSpace') as PdfName).value).toBe('DeviceGray');
        expect(image.dict.get('Width')).toBe(6);
    });

    it('finds the end of a filtered inline image by looking at what follows EI', () => {
        const ops = [...parseContentStream(bytesOfText('BI /W 2 /H 2 /F /AHx /CS /RGB ID 00 EI 11 22> EI Q'))];

        expect(ops.map((o) => o.op)).toEqual(['BI', 'Q']);
        expect(dec.decode(ops[0].inlineImage!.data)).toBe('00 EI 11 22>');
    });
});

describe('filters', () => {
    const sample = enc.encode(Array.from({ length: 3000 }, (_, i) => `word${(i * 7919) % 1000}`).join(' '));

    it('inflates what the browser deflates, a block in the middle and a big one', async () => {
        const packed = await encodeFlate(sample);

        expect(packed.length).toBeLessThan(sample.length / 2);
        expect(inflate(packed)).toEqual(sample);

        const big = Uint8Array.from({ length: 400000 }, (_, i) => (i * 7 + (i >> 5)) & 0xff);

        expect(await inflateAsync(await encodeFlate(big))).toEqual(big);
    });

    it('gives back what it could read of a stream that is cut short or corrupt', async () => {
        const packed = await encodeFlate(sample);
        const cut = inflate(packed.subarray(0, packed.length >> 1));

        expect(cut.length).toBeGreaterThan(1000);
        expect(Array.from(cut.subarray(0, 100))).toEqual(Array.from(sample.subarray(0, 100)));

        const bad = packed.slice();

        bad[bad.length >> 1] ^= 0xff;
        expect(inflate(bad).length).toBeGreaterThan(0);
    });

    it('decodes LZW, ASCII85, ASCIIHex and RunLength', () => {
        expect(Array.from(decodeLzw(Uint8Array.from([0x80, 0x0b, 0x60, 0x50, 0x22, 0x0c, 0x0c, 0x85, 0x01])))).toEqual([45, 45, 45, 45, 45, 65, 45, 45, 45, 66]);
        expect(dec.decode(decodeAscii85(enc.encode('<~9jqo^~>')))).toBe('Man ');
        expect(dec.decode(decodeAscii85(enc.encode('9jqo^~>')))).toBe('Man ');
        expect(dec.decode(decodeAsciiHex(enc.encode('48 65 6C6c 6F7>')))).toBe('Hellop');
        expect(Array.from(decodeRunLength(Uint8Array.from([2, 65, 66, 67, 254, 68, 128, 9])))).toEqual([65, 66, 67, 68, 68, 68]);
    });

    it('undoes PNG and TIFF predictors', () => {
        const png = Uint8Array.from([1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 3, 2, 2, 2, 2, 4, 5, 5, 5, 5]);

        expect(Array.from(applyPredictor(png, { predictor: 15, colors: 1, bitsPerComponent: 8, columns: 4 }))).toEqual([1, 2, 3, 4, 2, 3, 4, 5, 3, 5, 6, 7, 8, 13, 18, 23]);
        expect(Array.from(applyPredictor(Uint8Array.from([1, 1, 1, 1, 10, 10, 10, 10]), { predictor: 2, colors: 1, bitsPerComponent: 8, columns: 4 }))).toEqual([1, 2, 3, 4, 10, 20, 30, 40]);
    });
});

describe('crypto primitives', () => {
    it('match the known vectors', () => {
        const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

        expect(hex(md5(new Uint8Array(0)))).toBe('d41d8cd98f00b204e9800998ecf8427e');
        expect(hex(md5(enc.encode('abc')))).toBe('900150983cd24fb0d6963f7d28e17f72');
        expect(hex(md5(enc.encode('a'.repeat(1000))))).toBe('cabe45dcc9ae5b66ba86600cca6b8ba8');
        expect(hex(rc4(enc.encode('Key'), enc.encode('Plaintext')))).toBe('bbf316e8d940af0ad3');
    });

    it('decrypts what Web Crypto encrypts, with 128 and 256 bit keys', async () => {
        for (const size of [16, 32]) {
            const key = Uint8Array.from({ length: size }, (_, i) => i * 3);
            const iv = Uint8Array.from({ length: 16 }, (_, i) => 200 - i);
            const data = enc.encode('Sixteen byte blocks and then some more, odd length.');

            expect(aesCbcDecrypt(key, join(iv, await aesCbc(key, iv, data, true)))).toEqual(data);
        }
    });
});

type Kind = 'rc4-40' | 'rc4-128' | 'aes-128' | 'aes-256-r5' | 'aes-256-r6';

/** A one-page file encrypted with the empty password, made with a small encryptor written from the specification. */
async function encryptedFile(kind: Kind, wrongUser = false): Promise<Uint8Array> {
    const id = Uint8Array.from({ length: 16 }, (_, i) => i + 1);
    const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    const content = enc.encode('BT /F1 18 Tf 10 50 Td (Secret) Tj ET');
    const title = enc.encode('Top Title');
    const iv = Uint8Array.from({ length: 16 }, (_, i) => 100 + i);
    let encrypt: string;
    let seal: (num: number, data: Uint8Array) => Promise<Uint8Array>;

    if (kind.startsWith('aes-256')) {
        const fileKey = Uint8Array.from({ length: 32 }, (_, i) => i * 5 + 1);
        const vsalt = Uint8Array.from({ length: 8 }, (_, i) => i + 40);
        const ksalt = Uint8Array.from({ length: 8 }, (_, i) => i + 60);
        const r6 = kind.endsWith('r6');
        const hash = (salt: Uint8Array) => (r6 ? hash2B(salt) : sha('SHA-256', salt));
        const u = join(await hash(vsalt), vsalt, ksalt);
        const ue = await aesCbc(await hash(ksalt), new Uint8Array(16), fileKey, false);

        if (wrongUser) u[0] ^= 1;

        encrypt = `<< /Filter /Standard /V 5 /R ${r6 ? 6 : 5} /Length 256 /P -4 /O <${hex(new Uint8Array(48))}> /U <${hex(u)}> /OE <${hex(new Uint8Array(32))}> /UE <${hex(ue)}> /Perms <${hex(new Uint8Array(16))}> /CF << /StdCF << /CFM /AESV3 /Length 32 /AuthEvent /DocOpen >> >> /StmF /StdCF /StrF /StdCF >>`;
        seal = async (_, data) => join(iv, await aesCbc(fileKey, iv, data, true));
    } else {
        const revision = kind === 'rc4-40' ? 2 : kind === 'rc4-128' ? 3 : 4;
        const length = revision === 2 ? 5 : 16;
        const o = md5(enc.encode('owner'));
        const p = [0xfc, 0xff, 0xff, 0xff];
        let key = md5(join(PAD, o, o, Uint8Array.from(p), id));

        if (revision >= 3) for (let i = 0; i < 50; i++) key = md5(key.subarray(0, length));

        key = key.slice(0, length);

        let u: Uint8Array;

        if (revision === 2) u = rc4(key, PAD);
        else {
            u = rc4(key, md5(join(PAD, id)));

            for (let i = 1; i <= 19; i++)
                u = rc4(
                    key.map((b) => b ^ i),
                    u
                );

            u = join(u, new Uint8Array(16));
        }

        if (wrongUser) u[0] ^= 1;

        const v = revision === 2 ? 1 : revision === 3 ? 2 : 4;
        const extra = revision === 4 ? ' /CF << /StdCF << /CFM /AESV2 /Length 16 /AuthEvent /DocOpen >> >> /StmF /StdCF /StrF /StdCF' : '';

        encrypt = `<< /Filter /Standard /V ${v} /R ${revision} ${revision === 2 ? '' : '/Length 128'} /P -4 /O <${hex(join(o, o))}> /U <${hex(u)}>${extra} >>`.replace('<' + hex(join(o, o)) + '>', '<' + hex(o) + hex(o) + '>');
        // The owner entry is 32 bytes: the digest twice.
        seal = async (num, data) => {
            const suffix = [num & 0xff, (num >> 8) & 0xff, (num >> 16) & 0xff, 0, 0];

            if (revision === 4) suffix.push(0x73, 0x41, 0x6c, 0x54);

            const objectKey = md5(join(key, Uint8Array.from(suffix))).subarray(0, Math.min(length + 5, 16));

            return revision === 4 ? join(iv, await aesCbc(objectKey, iv, data, true)) : rc4(objectKey, data);
        };
    }

    const objects: [number, string | Uint8Array][] = onePage('x').slice(0, 3);

    objects.push([4, stream('', await seal(4, content))]);
    objects.push([5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']);
    objects.push([6, encrypt]);
    objects.push([7, `<< /Title <${hex(await seal(7, title))}> >>`]);

    return buildPdf(objects, `/Root 1 0 R /Info 7 0 R /Encrypt 6 0 R /ID [<${hex(id)}> <${hex(id)}>]`).bytes;
}

describe('encryption', () => {
    for (const kind of ['rc4-40', 'rc4-128', 'aes-128', 'aes-256-r5', 'aes-256-r6'] as Kind[]) {
        it(`opens ${kind} with the empty password, and saves the file decrypted`, async () => {
            const doc = await PdfDocument.load(await encryptedFile(kind));

            expect(doc.wasEncrypted).toBe(true);
            expect(await shown(doc)).toEqual(['Secret']);
            expect(text(doc.resolve((doc.resolve(doc.trailer.get('Info')) as PdfDict).get('Title')))).toBe('Top Title');

            const saved = await doc.save();

            expect(dec.decode(saved)).not.toContain('/Encrypt');
            expect(await shown(await PdfDocument.load(saved))).toEqual(['Secret']);
        });
    }

    it('says so when the empty password does not open the file', async () => {
        await expect(PdfDocument.load(await encryptedFile('rc4-128', true))).rejects.toBeInstanceOf(PdfPasswordError);
        await expect(PdfDocument.load(await encryptedFile('aes-256-r6', true))).rejects.toBeInstanceOf(PdfPasswordError);
    });

    it('is read by pdf.js too, as a check that the encryptor is honest', async () => {
        expect((await viaPdfJs(await encryptedFile('aes-128'))).text).toEqual(['Secret']);
    });
});

describe('documents', () => {
    async function made(options: { useObjectStreams: boolean }): Promise<Uint8Array> {
        const lib = await PDFDocument.create();
        const font = await lib.embedFont(StandardFonts.Helvetica);

        for (let i = 0; i < 3; i++) lib.addPage([300 + i * 10, 400]).drawText(`Page ${i + 1}`, { x: 20, y: 360, size: 18, font });

        lib.getPage(1).setRotation(degrees(90));
        lib.getPage(2).setCropBox(10, 20, 240, 375);
        lib.setTitle('Sample');

        return lib.save(options);
    }

    for (const useObjectStreams of [false, true]) {
        it(`reads what pdf-lib wrote (${useObjectStreams ? 'object streams and an xref stream' : 'a classic table'}), as pdf-lib reads it`, async () => {
            const bytes = await made({ useObjectStreams });
            const doc = await PdfDocument.load(bytes);
            const lib = await PDFDocument.load(bytes);

            expect(doc.pageCount).toBe(lib.getPageCount());

            lib.getPages().forEach((page, i) => {
                const mine = doc.page(i);
                const box = page.getCropBox();

                expect(mine.mediaBox[2] - mine.mediaBox[0]).toBe(page.getWidth());
                expect(mine.cropBox).toEqual([box.x, box.y, box.x + box.width, box.y + box.height]);
                expect(mine.rotate).toBe(page.getRotation().angle);
            });
            expect(await shown(doc)).toEqual(['Page 1', 'Page 2', 'Page 3']);
        });
    }

    for (const options of [{}, { compress: false }, { objectStreams: true }, { objectStreams: true, compress: false }]) {
        it(`saves and loads again unchanged, with ${JSON.stringify(options)}, and pdf.js reads the result`, async () => {
            const doc = await PdfDocument.load(await made({ useObjectStreams: !!(options as { objectStreams?: boolean }).objectStreams }));
            const saved = await doc.save(options);
            const again = await PdfDocument.load(saved);

            expect(again.reconstructed).toBe(false);
            expect(again.pageCount).toBe(3);
            expect(again.page(1).rotate).toBe(90);
            expect(await shown(again)).toEqual(['Page 1', 'Page 2', 'Page 3']);
            expect(await viaPdfJs(saved)).toEqual({ pages: 3, text: ['Page 1', 'Page 2', 'Page 3'] });
            expect((await PDFDocument.load(saved)).getPageCount()).toBe(3);
        });
    }

    it('inherits attributes from the page tree and follows a page tree with a loop and a missing type', async () => {
        const built = buildPdf(
            [
                [1, '<< /Type /Catalog /Pages 2 0 R >>'],
                [2, '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 /MediaBox [0 0 500 600] /Rotate 90 /Resources << /Font << /F1 5 0 R >> >> >>'],
                [3, '<< /Kids [4 0 R 2 0 R] /Parent 2 0 R /Type /Pages >>'],
                [4, '<< /Parent 3 0 R /Contents 7 0 R /Annots [8 0 R << /Subtype /Text /Rect [0 0 1 1] >> 99 0 R] >>'],
                [5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'],
                [6, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Rotate -90 /Contents [7 0 R 7 0 R] >>'],
                [7, stream('', 'BT (a) Tj ET')],
                [8, '<< /Subtype /Link /Rect [10 10 20 20] >>']
            ],
            '/Root 1 0 R'
        );
        const doc = await PdfDocument.load(built.bytes);
        const a = doc.page(0);
        const b = doc.page(1);

        expect(doc.pageCount).toBe(2);
        expect(a.mediaBox).toEqual([0, 0, 500, 600]);
        expect(a.rotate).toBe(90);
        expect(doc.getDict(a.resources, 'Font')).not.toBeNull();
        expect(a.annotations.length).toBe(2);
        expect(b.rotate).toBe(270);
        expect(b.contents.length).toBe(2);
    });
});

describe('damaged files', () => {
    const intact = () => buildPdf(onePage('Fine'), '/Root 1 0 R');

    it('rebuilds a file whose startxref points nowhere', async () => {
        const built = intact();
        const bytes = bytesOfText(dec.decode(built.bytes).replace(`startxref\n${built.xrefAt}`, 'startxref\n7'));
        const doc = await PdfDocument.load(bytes);

        expect(doc.reconstructed).toBe(true);
        expect(await shown(doc)).toEqual(['Fine']);
    });

    it('rebuilds a file whose xref offsets are wrong', async () => {
        const built = intact();
        const wrong = dec.decode(built.bytes).replace(/(\d{10}) 00000 n/g, (_, n) => `${String(+n + 5).padStart(10, '0')} 00000 n`);
        const doc = await PdfDocument.load(bytesOfText(wrong));

        expect(await shown(doc)).toEqual(['Fine']);
    });

    it('rebuilds a file that is cut off before its xref table and trailer', async () => {
        const built = intact();
        const doc = await PdfDocument.load(built.bytes.subarray(0, built.xrefAt));

        expect(doc.reconstructed).toBe(true);
        expect(await shown(doc)).toEqual(['Fine']);
    });

    it('reads a stream whose /Length is too short, too long, or a reference to nothing', async () => {
        for (const length of ['3', '9999', '77 0 R']) {
            const objects = onePage('Fine');

            objects[3] = [4, join(bytesOfText(`<< /Length ${length} >>\nstream\n`), enc.encode('BT /F1 18 Tf 10 50 Td (Fine) Tj ET'), bytesOfText('\nendstream'))];

            expect(await shown(await PdfDocument.load(buildPdf(objects, '/Root 1 0 R').bytes))).toEqual(['Fine']);
        }
    });

    it('skips junk before the header', async () => {
        const built = intact();
        const doc = await PdfDocument.load(join(enc.encode('junk junk\n'), built.bytes));

        expect(await shown(doc)).toEqual(['Fine']);
    });

    it('follows /Prev through an incremental update', async () => {
        const built = intact();
        const base = dec.decode(built.bytes);
        const at = built.bytes.length;
        const object = `4 0 obj\n<< /Length 38 >>\nstream\nBT /F1 18 Tf 10 50 Td (Newer) Tj ET\nendstream\nendobj\n`;
        const xrefAt = at + object.length;
        const update = `${object}xref\n4 1\n${String(at).padStart(10, '0')} 00000 n \ntrailer\n<< /Size 6 /Root 1 0 R /Prev ${built.xrefAt} >>\nstartxref\n${xrefAt}\n%%EOF\n`;
        const doc = await PdfDocument.load(bytesOfText(base + update));

        expect(doc.reconstructed).toBe(false);
        expect(await shown(doc)).toEqual(['Newer']);
    });

    it('is not a PDF when there is no header', async () => {
        await expect(PdfDocument.load(enc.encode('hello world'))).rejects.toThrow();
    });
});
