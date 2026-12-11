import type { GanttExportOptions } from '@openng/optimus-ui/types/gantt';
import { afterEach, describe, expect, it } from 'vitest';
import { fixtureFont, snapshotWith } from './export-fixture';
import { fixtureModel } from './io-fixture';
import { prepareGanttPrint } from './print';

interface FakeFrame {
    attributes: Record<string, string>;
    contentDocument: { close(): void; fonts: { ready: Promise<void> }; open(): void; write(html: string): void };
    contentWindow: { focus(): void; print(): void };
    html: string;
    printed: number;
    removed: number;
    remove(): void;
    setAttribute(name: string, value: string): void;
    style: Record<string, string>;
}

function installDocument(options: { printThrows?: boolean } = {}): { frames: FakeFrame[]; restore: () => void } {
    const frames: FakeFrame[] = [];
    const host = globalThis as unknown as { document?: unknown };
    const previous = host.document;
    host.document = {
        body: { appendChild: () => undefined },
        createElement: () => {
            const frame: FakeFrame = {
                attributes: {},
                contentDocument: { close: () => undefined, fonts: { ready: Promise.resolve() }, open: () => undefined, write: (html: string) => void (frame.html = html) },
                contentWindow: {
                    focus: () => undefined,
                    print: () => {
                        if (options.printThrows) throw new Error('blocked');
                        frame.printed++;
                    }
                },
                html: '',
                printed: 0,
                remove: () => void frame.removed++,
                removed: 0,
                setAttribute: (name: string, value: string) => void (frame.attributes[name] = value),
                style: {}
            };
            frames.push(frame);
            return frame;
        }
    };
    return { frames, restore: () => void (host.document = previous) };
}

const options = (extra: Partial<Omit<GanttExportOptions, 'format'>> = {}): Omit<GanttExportOptions, 'format'> => ({ fonts: [fixtureFont()], zone: 'UTC', ...extra });
const snapshot = () => snapshotWith(fixtureModel());

let restore: (() => void) | null = null;
afterEach(() => {
    restore?.();
    restore = null;
});

describe('prepareGanttPrint', () => {
    it('prepares a hidden paginated frame without opening the dialog, prints on demand and closes idempotently', async () => {
        const fake = installDocument();
        restore = fake.restore;
        const result = await prepareGanttPrint(snapshot(), options());
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const frame = fake.frames[0]!;
        expect(frame.printed).toBe(0);
        expect(frame.attributes['aria-hidden']).toBe('true');
        expect(frame.html).toContain('@page{size:297mm 210mm;margin:0}');
        expect(frame.html).toContain('@font-face');
        expect(frame.html).toContain('Build on site');
        expect(frame.html.match(/class="page"/g)).toHaveLength(1);
        expect(result.value.print().ok).toBe(true);
        expect(frame.printed).toBe(1);
        result.value.close();
        result.value.close();
        expect(frame.removed).toBe(1);
        const after = result.value.print();
        expect(after).toMatchObject({ ok: false, reason: 'disposed' });
        expect(frame.printed).toBe(1);
    });

    it('reports a failed print dialog as a result', async () => {
        const fake = installDocument({ printThrows: true });
        restore = fake.restore;
        const result = await prepareGanttPrint(snapshot(), options());
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const printed = result.value.print();
        expect(printed.ok).toBe(false);
        if (!printed.ok) expect(printed.diagnostics[0]!.code).toBe('print-failed');
        result.value.close();
    });

    it('needs a browser document and reviewed losses', async () => {
        const none = await prepareGanttPrint(snapshot(), options());
        expect(none).toMatchObject({ ok: false, reason: 'unsupported' });
        const fake = installDocument();
        restore = fake.restore;
        const scoped = options({ scope: { kind: 'selection', tasks: [{ projectId: 'delivery', taskId: 'build' }] } });
        const refused = await prepareGanttPrint(snapshot(), scoped);
        expect(refused.ok).toBe(false);
        if (!refused.ok) expect(refused.diagnostics[0]!.code).toBe('loss-review-required');
        expect(fake.frames).toHaveLength(0);
        const accepted = await prepareGanttPrint(snapshot(), { ...scoped, acceptedLossIds: ['omitted:export-link-build-inspect'] });
        expect(accepted.ok).toBe(true);
        if (accepted.ok) accepted.value.close();
    });

    it('uses letter portrait page size and rejects partial schedules', async () => {
        const fake = installDocument();
        restore = fake.restore;
        const letter = await prepareGanttPrint(snapshot(), options({ fitWidthPages: 1, orientation: 'portrait', paper: 'letter' }));
        expect(letter.ok).toBe(true);
        expect(fake.frames[0]!.html).toContain('@page{size:215.9mm 279.4mm;margin:0}');
        if (letter.ok) letter.value.close();
        const partial = await prepareGanttPrint(snapshotWith(fixtureModel(), 'partial', 'partial'), options());
        expect(partial.ok).toBe(false);
    });
});
