import type { DiagramClipboardTransport } from '@openng/optimus-ui/types/diagram';

type AsyncClipboard = { writeText?: (text: string) => Promise<void>; readText?: () => Promise<string> };

/**
 * The transport over the asynchronous browser Clipboard API, or undefined when it is not available (server rendering, an insecure page, an
 * old browser). A permission refusal rejects the promise, which the clipboard controller reports as a diagnostic; nothing falls back to an
 * internal buffer.
 */
export function createDiagramBrowserClipboardTransport(clipboard: AsyncClipboard | undefined = typeof navigator === 'undefined' ? undefined : navigator.clipboard): DiagramClipboardTransport | undefined {
    if (!clipboard || typeof clipboard.writeText !== 'function' || typeof clipboard.readText !== 'function') return undefined;

    return {
        async write(text, context) {
            if (context.signal.aborted) throw new Error('The clipboard write was cancelled.');

            await clipboard.writeText!(text);
        },

        async read(context) {
            if (context.signal.aborted) throw new Error('The clipboard read was cancelled.');

            return clipboard.readText!();
        }
    };
}
