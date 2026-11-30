/**
 * The standard security handler, opened with the empty password: RC4 (40 and 128 bits), AES-128 (AESV2) and AES-256 (AESV3, revisions 5 and 6).
 *
 * Strings and streams are decrypted one object at a time, as the document loads them. A document is never saved encrypted: the output has no
 * `/Encrypt` entry and holds plain data, so the permissions it carried are dropped with the password.
 *
 * MD5 is not in Web Crypto, so it is written out here. The AES used to decrypt is written out too, because the parser asks for plain bytes
 * synchronously and Web Crypto only answers asynchronously; Web Crypto does the SHA-2 digests, which only the opening of the file needs.
 */
import { PdfDict, PdfName, PdfString, type PdfObject } from './pdf-objects';

/**
 * Raised when the file is encrypted and the empty password does not open it.
 *
 * @group Interface
 */
export class PdfPasswordError extends Error {
    constructor(message = 'The document is encrypted and needs a password') {
        super(message);
        this.name = 'PdfPasswordError';
    }
}

// -------------------------------------------------------------------------------------------------
// MD5
// -------------------------------------------------------------------------------------------------

const MD5_SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const MD5_K = new Uint32Array(64);

for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;

/**
 * The MD5 digest of some bytes.
 *
 * @group Method
 */
export function md5(data: Uint8Array): Uint8Array {
    const length = data.length;
    const padded = new Uint8Array((((length + 8) >> 6) + 1) << 6);

    padded.set(data);
    padded[length] = 0x80;

    const view = new DataView(padded.buffer);

    view.setUint32(padded.length - 8, (length << 3) >>> 0, true);
    view.setUint32(padded.length - 4, Math.floor(length / 0x20000000), true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;
    const m = new Uint32Array(16);

    for (let offset = 0; offset < padded.length; offset += 64) {
        for (let i = 0; i < 16; i++) m[i] = view.getUint32(offset + i * 4, true);

        let a = a0;
        let b = b0;
        let c = c0;
        let d = d0;

        for (let i = 0; i < 64; i++) {
            let f: number;
            let g: number;

            if (i < 16) {
                f = (b & c) | (~b & d);
                g = i;
            } else if (i < 32) {
                f = (d & b) | (~d & c);
                g = (5 * i + 1) & 15;
            } else if (i < 48) {
                f = b ^ c ^ d;
                g = (3 * i + 5) & 15;
            } else {
                f = c ^ (b | ~d);
                g = (7 * i) & 15;
            }

            f = (f + a + MD5_K[i] + m[g]) | 0;
            a = d;
            d = c;
            c = b;

            const shift = MD5_SHIFTS[(i >> 4) * 4 + (i & 3)];

            b = (b + ((f << shift) | (f >>> (32 - shift)))) | 0;
        }

        a0 = (a0 + a) | 0;
        b0 = (b0 + b) | 0;
        c0 = (c0 + c) | 0;
        d0 = (d0 + d) | 0;
    }

    const out = new Uint8Array(16);
    const outView = new DataView(out.buffer);

    outView.setUint32(0, a0, true);
    outView.setUint32(4, b0, true);
    outView.setUint32(8, c0, true);
    outView.setUint32(12, d0, true);

    return out;
}

// -------------------------------------------------------------------------------------------------
// RC4
// -------------------------------------------------------------------------------------------------

/**
 * RC4, which encrypts and decrypts alike.
 *
 * @group Method
 */
export function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
    const s = new Uint8Array(256);

    for (let i = 0; i < 256; i++) s[i] = i;

    for (let i = 0, j = 0; i < 256; i++) {
        j = (j + s[i] + key[i % key.length]) & 0xff;

        const t = s[i];

        s[i] = s[j];
        s[j] = t;
    }

    const out = new Uint8Array(data.length);

    for (let n = 0, i = 0, j = 0; n < data.length; n++) {
        i = (i + 1) & 0xff;
        j = (j + s[i]) & 0xff;

        const t = s[i];

        s[i] = s[j];
        s[j] = t;
        out[n] = data[n] ^ s[(s[i] + s[j]) & 0xff];
    }

    return out;
}

// -------------------------------------------------------------------------------------------------
// AES
// -------------------------------------------------------------------------------------------------

const SBOX = new Uint8Array(256);
const INV_SBOX = new Uint8Array(256);
const MUL2 = new Uint8Array(256);
const MUL3 = new Uint8Array(256);
const MUL9 = new Uint8Array(256);
const MUL11 = new Uint8Array(256);
const MUL13 = new Uint8Array(256);
const MUL14 = new Uint8Array(256);

(function init() {
    const rotl = (x: number, n: number) => ((x << n) | (x >> (8 - n))) & 0xff;
    let p = 1;
    let q = 1;

    do {
        p = (p ^ ((p << 1) & 0xff) ^ (p & 0x80 ? 0x1b : 0)) & 0xff;
        q ^= (q << 1) & 0xff;
        q ^= (q << 2) & 0xff;
        q ^= (q << 4) & 0xff;

        if (q & 0x80) q ^= 0x09;

        SBOX[p] = (q ^ rotl(q, 1) ^ rotl(q, 2) ^ rotl(q, 3) ^ rotl(q, 4) ^ 0x63) & 0xff;
    } while (p !== 1);

    SBOX[0] = 0x63;

    for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;

    const xtime = (x: number) => ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 0xff;

    for (let i = 0; i < 256; i++) {
        const x2 = xtime(i);
        const x4 = xtime(x2);
        const x8 = xtime(x4);

        MUL2[i] = x2;
        MUL3[i] = x2 ^ i;
        MUL9[i] = x8 ^ i;
        MUL11[i] = x8 ^ x2 ^ i;
        MUL13[i] = x8 ^ x4 ^ i;
        MUL14[i] = x8 ^ x4 ^ x2;
    }
})();

/**
 * AES with a 128 or 256 bit key.
 *
 * @group Interface
 */
export class Aes {
    private readonly rounds: number;
    private readonly keys: Uint8Array;

    constructor(key: Uint8Array) {
        const words = key.length / 4;

        this.rounds = words + 6;

        const total = 4 * (this.rounds + 1);
        const keys = new Uint8Array(total * 4);

        keys.set(key);

        let rcon = 1;

        for (let i = words; i < total; i++) {
            let t0 = keys[(i - 1) * 4];
            let t1 = keys[(i - 1) * 4 + 1];
            let t2 = keys[(i - 1) * 4 + 2];
            let t3 = keys[(i - 1) * 4 + 3];

            if (i % words === 0) {
                const first = t0;

                t0 = SBOX[t1] ^ rcon;
                t1 = SBOX[t2];
                t2 = SBOX[t3];
                t3 = SBOX[first];
                rcon = (rcon << 1) ^ (rcon & 0x80 ? 0x11b : 0);
            } else if (words > 6 && i % words === 4) {
                t0 = SBOX[t0];
                t1 = SBOX[t1];
                t2 = SBOX[t2];
                t3 = SBOX[t3];
            }

            keys[i * 4] = keys[(i - words) * 4] ^ t0;
            keys[i * 4 + 1] = keys[(i - words) * 4 + 1] ^ t1;
            keys[i * 4 + 2] = keys[(i - words) * 4 + 2] ^ t2;
            keys[i * 4 + 3] = keys[(i - words) * 4 + 3] ^ t3;
        }

        this.keys = keys;
    }

    encryptBlock(input: Uint8Array, inOffset: number, output: Uint8Array, outOffset: number): void {
        const s = new Uint8Array(16);
        const t = new Uint8Array(16);
        const { keys, rounds } = this;

        for (let i = 0; i < 16; i++) s[i] = input[inOffset + i] ^ keys[i];

        for (let round = 1; round <= rounds; round++) {
            for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) t[c * 4 + r] = SBOX[s[((c + r) & 3) * 4 + r]];

            if (round < rounds) {
                for (let c = 0; c < 4; c++) {
                    const a0 = t[c * 4];
                    const a1 = t[c * 4 + 1];
                    const a2 = t[c * 4 + 2];
                    const a3 = t[c * 4 + 3];

                    s[c * 4] = MUL2[a0] ^ MUL3[a1] ^ a2 ^ a3;
                    s[c * 4 + 1] = a0 ^ MUL2[a1] ^ MUL3[a2] ^ a3;
                    s[c * 4 + 2] = a0 ^ a1 ^ MUL2[a2] ^ MUL3[a3];
                    s[c * 4 + 3] = MUL3[a0] ^ a1 ^ a2 ^ MUL2[a3];
                }
            } else s.set(t);

            for (let i = 0; i < 16; i++) s[i] ^= keys[round * 16 + i];
        }

        output.set(s, outOffset);
    }

    decryptBlock(input: Uint8Array, inOffset: number, output: Uint8Array, outOffset: number): void {
        const s = new Uint8Array(16);
        const t = new Uint8Array(16);
        const { keys, rounds } = this;

        for (let i = 0; i < 16; i++) s[i] = input[inOffset + i] ^ keys[rounds * 16 + i];

        for (let round = rounds - 1; round >= 0; round--) {
            for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) t[((c + r) & 3) * 4 + r] = INV_SBOX[s[c * 4 + r]];

            for (let i = 0; i < 16; i++) t[i] ^= keys[round * 16 + i];

            if (round > 0) {
                for (let c = 0; c < 4; c++) {
                    const a0 = t[c * 4];
                    const a1 = t[c * 4 + 1];
                    const a2 = t[c * 4 + 2];
                    const a3 = t[c * 4 + 3];

                    s[c * 4] = MUL14[a0] ^ MUL11[a1] ^ MUL13[a2] ^ MUL9[a3];
                    s[c * 4 + 1] = MUL9[a0] ^ MUL14[a1] ^ MUL11[a2] ^ MUL13[a3];
                    s[c * 4 + 2] = MUL13[a0] ^ MUL9[a1] ^ MUL14[a2] ^ MUL11[a3];
                    s[c * 4 + 3] = MUL11[a0] ^ MUL13[a1] ^ MUL9[a2] ^ MUL14[a3];
                }
            } else s.set(t);
        }

        output.set(s, outOffset);
    }
}

/**
 * AES-CBC decryption. The first 16 bytes are the IV; PKCS#7 padding is removed when it is valid. Data that is not a whole number of blocks is cut to one.
 *
 * @group Method
 */
export function aesCbcDecrypt(key: Uint8Array, data: Uint8Array, iv?: Uint8Array, unpad = true): Uint8Array {
    let vector = iv;
    let body = data;

    if (!vector) {
        if (data.length < 16) return new Uint8Array(0);

        vector = data.subarray(0, 16);
        body = data.subarray(16);
    }

    const blocks = body.length >> 4;
    const out = new Uint8Array(blocks * 16);
    const aes = new Aes(key);

    for (let b = 0; b < blocks; b++) {
        aes.decryptBlock(body, b * 16, out, b * 16);

        const previous = b === 0 ? vector : body.subarray((b - 1) * 16, b * 16);

        for (let i = 0; i < 16; i++) out[b * 16 + i] ^= previous[i];
    }

    if (unpad && out.length) {
        const pad = out[out.length - 1];

        if (pad >= 1 && pad <= 16 && pad <= out.length) return out.subarray(0, out.length - pad);
    }

    return out;
}

/**
 * AES-CBC encryption without padding, over whole blocks: what the revision 6 key derivation uses.
 *
 * @group Method
 */
export function aesCbcEncryptNoPad(key: Uint8Array, iv: Uint8Array, data: Uint8Array): Uint8Array {
    const out = new Uint8Array(data.length);
    const aes = new Aes(key);
    const block = new Uint8Array(16);

    for (let b = 0; b < data.length; b += 16) {
        for (let i = 0; i < 16; i++) block[i] = data[b + i] ^ (b === 0 ? iv[i] : out[b - 16 + i]);

        aes.encryptBlock(block, 0, out, b);
    }

    return out;
}

// -------------------------------------------------------------------------------------------------
// The handler
// -------------------------------------------------------------------------------------------------

const PAD = Uint8Array.from([0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a]);

type Method = 'none' | 'rc4' | 'aesv2' | 'aesv3';

function concat(...parts: Uint8Array[]): Uint8Array {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;

    for (const part of parts) {
        out.set(part, at);
        at += part.length;
    }

    return out;
}

async function sha(algorithm: 'SHA-256' | 'SHA-384' | 'SHA-512', data: Uint8Array): Promise<Uint8Array> {
    const subtle = globalThis.crypto?.subtle;

    if (!subtle) throw new Error('This document is encrypted and needs Web Crypto, which is not available');

    return new Uint8Array(await subtle.digest(algorithm, data as BufferSource));
}

/**
 * Hash 2.B of ISO 32000-2, the key derivation of revision 6.
 */
async function hash2B(password: Uint8Array, salt: Uint8Array, udata: Uint8Array): Promise<Uint8Array> {
    let k = await sha('SHA-256', concat(password, salt, udata));
    let last = 0;

    for (let i = 0; i < 64 || last > i - 32; i++) {
        const unit = concat(password, k, udata);
        const k1 = new Uint8Array(unit.length * 64);

        for (let r = 0; r < 64; r++) k1.set(unit, r * unit.length);

        const e = aesCbcEncryptNoPad(k.subarray(0, 16), k.subarray(16, 32), k1);
        let mod = 0;

        for (let n = 0; n < 16; n++) mod += e[n];

        mod %= 3;
        k = await sha(mod === 0 ? 'SHA-256' : mod === 1 ? 'SHA-384' : 'SHA-512', e);
        last = e[e.length - 1];
    }

    return k.subarray(0, 32);
}

function bytesOf(value: PdfObject | undefined): Uint8Array {
    return value instanceof PdfString ? value.bytes : new Uint8Array(0);
}

function equalBytes(a: Uint8Array, b: Uint8Array, length = Math.min(a.length, b.length)): boolean {
    if (a.length < length || b.length < length) return false;

    for (let i = 0; i < length; i++) if (a[i] !== b[i]) return false;

    return true;
}

/**
 * An opened standard security handler: it decrypts the strings and streams of one document.
 *
 * @group Interface
 */
export class PdfCrypt {
    private constructor(
        private readonly key: Uint8Array,
        private readonly revision: number,
        private readonly stringMethod: Method,
        private readonly streamMethod: Method,
        readonly encryptMetadata: boolean
    ) {}

    /**
     * Opens the handler with the empty password. Throws `PdfPasswordError` when that password is not accepted, or when the document uses a handler
     * this engine does not know.
     *
     * @param encrypt the resolved `/Encrypt` dictionary
     * @param id the first string of the trailer's `/ID`, empty when there is none
     * @param resolve resolves a reference to a direct object (a crypt filter dictionary may be indirect)
     */
    static async open(encrypt: PdfDict, id: Uint8Array, resolve: (o: PdfObject | undefined) => PdfObject): Promise<PdfCrypt> {
        const filter = resolve(encrypt.get('Filter'));

        if (!(filter instanceof PdfName) || filter.value !== 'Standard') throw new PdfPasswordError('The document uses a security handler that is not supported');

        const number = (key: string, fallback: number): number => {
            const v = resolve(encrypt.get(key));

            return typeof v === 'number' ? v : fallback;
        };
        const version = number('V', 0);
        const revision = number('R', 2);
        const permissions = number('P', 0) | 0;
        const o = bytesOf(resolve(encrypt.get('O')));
        const u = bytesOf(resolve(encrypt.get('U')));
        const metadata = resolve(encrypt.get('EncryptMetadata'));
        const encryptMetadata = metadata !== false;
        let stringMethod: Method = 'rc4';
        let streamMethod: Method = 'rc4';
        let length = number('Length', 40);

        if (version >= 4) {
            const cf = resolve(encrypt.get('CF'));
            const method = (slot: string): Method => {
                const name = resolve(encrypt.get(slot));

                if (!(name instanceof PdfName) || name.value === 'Identity') return 'none';

                const dict = cf instanceof PdfDict ? resolve(cf.get(name.value)) : null;
                const cfm = dict instanceof PdfDict ? resolve(dict.get('CFM')) : null;

                if (cfm instanceof PdfName) {
                    if (cfm.value === 'AESV2') return 'aesv2';
                    if (cfm.value === 'AESV3') return 'aesv3';
                    if (cfm.value === 'V2') return 'rc4';
                }

                return 'none';
            };

            stringMethod = method('StrF');
            streamMethod = method('StmF');

            if (version === 4) length = 128;
        }

        if (version === 5 || revision >= 5) {
            const key = await PdfCrypt.openModern(encrypt, revision, u, resolve);

            return new PdfCrypt(key, revision, stringMethod === 'rc4' ? 'aesv3' : stringMethod, streamMethod === 'rc4' ? 'aesv3' : streamMethod, encryptMetadata);
        }

        if (version < 1 || version > 4) throw new PdfPasswordError('The document uses an encryption version that is not supported');

        const keyLength = revision === 2 ? 5 : Math.min(Math.max(length >> 3, 5), 16);
        const key = PdfCrypt.legacyKey(PAD, o, permissions, id, revision, keyLength, encryptMetadata);

        if (PdfCrypt.checkUser(key, u, id, revision)) return new PdfCrypt(key, revision, stringMethod, streamMethod, encryptMetadata);

        // The empty password may be the owner's: the user password is then what the owner entry holds.
        const ownerKey = PdfCrypt.ownerKey(revision, keyLength);
        let userPassword = o.subarray(0, 32);

        if (revision === 2) userPassword = rc4(ownerKey, userPassword);
        else
            for (let i = 19; i >= 0; i--)
                userPassword = rc4(
                    ownerKey.map((b) => b ^ i),
                    userPassword
                );

        const viaOwner = PdfCrypt.legacyKey(userPassword, o, permissions, id, revision, keyLength, encryptMetadata);

        if (PdfCrypt.checkUser(viaOwner, u, id, revision)) return new PdfCrypt(viaOwner, revision, stringMethod, streamMethod, encryptMetadata);

        throw new PdfPasswordError();
    }

    private static legacyKey(password: Uint8Array, o: Uint8Array, p: number, id: Uint8Array, revision: number, length: number, encryptMetadata: boolean): Uint8Array {
        const flags = new Uint8Array([p & 0xff, (p >> 8) & 0xff, (p >> 16) & 0xff, (p >>> 24) & 0xff]);
        const parts = [password.length >= 32 ? password.subarray(0, 32) : concat(password, PAD).subarray(0, 32), o.subarray(0, 32), flags, id];

        if (revision >= 4 && !encryptMetadata) parts.push(new Uint8Array([0xff, 0xff, 0xff, 0xff]));

        let key = md5(concat(...parts));

        if (revision >= 3) for (let i = 0; i < 50; i++) key = md5(key.subarray(0, length));

        return key.slice(0, length);
    }

    private static ownerKey(revision: number, length: number): Uint8Array {
        let digest = md5(PAD);

        if (revision >= 3) for (let i = 0; i < 50; i++) digest = md5(digest);

        return digest.slice(0, length);
    }

    private static checkUser(key: Uint8Array, u: Uint8Array, id: Uint8Array, revision: number): boolean {
        if (revision === 2) return equalBytes(rc4(key, PAD), u, 32);

        let digest = rc4(key, md5(concat(PAD, id)));

        for (let i = 1; i <= 19; i++)
            digest = rc4(
                key.map((b) => b ^ i),
                digest
            );

        return equalBytes(digest, u, 16);
    }

    private static async openModern(encrypt: PdfDict, revision: number, u: Uint8Array, resolve: (o: PdfObject | undefined) => PdfObject): Promise<Uint8Array> {
        const ue = bytesOf(resolve(encrypt.get('UE')));

        if (u.length < 48 || ue.length < 32) throw new PdfPasswordError('The encryption dictionary is damaged');

        const empty = new Uint8Array(0);
        const validationSalt = u.subarray(32, 40);
        const keySalt = u.subarray(40, 48);
        const hash = async (salt: Uint8Array) => (revision >= 6 ? hash2B(empty, salt, empty) : sha('SHA-256', concat(empty, salt)));

        if (!equalBytes(await hash(validationSalt), u, 32)) throw new PdfPasswordError();

        const intermediate = await hash(keySalt);

        return aesCbcDecrypt(intermediate, ue.subarray(0, 32), new Uint8Array(16), false);
    }

    private objectKey(num: number, gen: number, method: Method): Uint8Array {
        if (method === 'aesv3') return this.key;

        const suffix = [num & 0xff, (num >> 8) & 0xff, (num >> 16) & 0xff, gen & 0xff, (gen >> 8) & 0xff];

        if (method === 'aesv2') suffix.push(0x73, 0x41, 0x6c, 0x54);

        return md5(concat(this.key, Uint8Array.from(suffix))).subarray(0, Math.min(this.key.length + 5, 16));
    }

    private run(data: Uint8Array, num: number, gen: number, method: Method): Uint8Array {
        if (method === 'none') return data;

        const key = this.objectKey(num, gen, method);

        return method === 'rc4' ? rc4(key, data) : aesCbcDecrypt(key, data);
    }

    decryptString(bytes: Uint8Array, num: number, gen: number): Uint8Array {
        return this.run(bytes, num, gen, this.stringMethod);
    }

    /**
     * Decrypts the data of a stream, leaving alone what is not encrypted: the cross-reference stream, the metadata when it is declared plain,
     * and a stream whose own `/Crypt` filter says `Identity`.
     */
    decryptStream(bytes: Uint8Array, num: number, gen: number, dict: PdfDict, resolve: (o: PdfObject | undefined) => PdfObject): Uint8Array {
        const type = resolve(dict.get('Type'));

        if (type instanceof PdfName && (type.value === 'XRef' || (type.value === 'Metadata' && !this.encryptMetadata))) return bytes;

        const filter = resolve(dict.get('Filter'));
        const filters = Array.isArray(filter) ? filter.map((f) => resolve(f)) : [filter];

        if (filters.some((f) => f instanceof PdfName && f.value === 'Crypt')) {
            const parms = resolve(dict.get('DecodeParms'));
            const first = Array.isArray(parms) ? resolve(parms[0]) : parms;
            const name = first instanceof PdfDict ? resolve(first.get('Name')) : null;

            if (!(name instanceof PdfName) || name.value === 'Identity') return bytes;
        }

        return this.run(bytes, num, gen, this.streamMethod);
    }
}
