import { signal } from '@angular/core';
import type { PdfFontFamily } from '@openng/optimus-ui/types/pdfeditor';
import { ASCENT } from './pdf-model';
import { createTextMeasurer, LINE_HEIGHT, TEXT_PADDING, wrapText, type TextMeasurer } from './pdf-backend';

/** The fonts of a text, as a browser draws them. */
export const CSS_FONTS: Record<PdfFontFamily, string> = {
    helvetica: 'Helvetica, Arial, sans-serif',
    times: '"Times New Roman", Times, serif',
    courier: '"Courier New", Courier, monospace'
};

/** The look of a text that the screen and the saved file must agree on. */
export interface TextLook {
    text: string;
    width: number;
    fontSize: number;
    fontFamily: PdfFontFamily;
}

/**
 * Measures and wraps the text of annotations the way the file will, so that the screen breaks lines where the saved PDF does.
 * Until the font metrics have loaded it falls back to a rough width.
 */
export class PdfTextMetrics {
    private readonly measurer = signal<TextMeasurer | null>(null);
    private token = 0;

    /** The font the editor was given for text that the standard fonts cannot show, as bytes. */
    unicodeBytes: Uint8Array | null = null;

    /** Loads the metrics, with a font of its own when one is given. Only the latest call lands. */
    async load(bytes: Uint8Array | null): Promise<void> {
        const token = ++this.token;
        const measurer = await createTextMeasurer(bytes);

        if (token !== this.token) return;

        this.unicodeBytes = bytes;
        this.measurer.set(measurer);
    }

    /** Stops a load that is under way from landing. */
    dispose(): void {
        this.token++;
    }

    /** How far the letters of the first line rise above its baseline. */
    ascent(a: { fontFamily: PdfFontFamily; fontSize: number; text?: string }): number {
        return this.measurer()?.ascent(a.text ?? '', a.fontSize, a.fontFamily) ?? ASCENT[a.fontFamily] * a.fontSize;
    }

    /** The lines a text breaks into. */
    lines(a: TextLook): string[] {
        const m = this.measurer();

        return wrapText(a.text, Math.max(a.width - TEXT_PADDING * 2, 1), (t) => (m ? m(t, a.fontSize, a.fontFamily) : t.length * a.fontSize * 0.5));
    }

    /** The height a text takes in a box of a width. */
    height(text: string, width: number, size: number, family: PdfFontFamily): number {
        return Math.max(this.lines({ text, width, fontSize: size, fontFamily: family }).length, 1) * size * LINE_HEIGHT + TEXT_PADDING * 2;
    }
}
