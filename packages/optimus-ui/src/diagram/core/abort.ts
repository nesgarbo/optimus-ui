import type { DiagramDataAbortSignal } from '@openng/optimus-ui/types/diagram';

/** A DOM-free abort controller. Its signal is advisory: providers decide how to stop their own transport. */
export function createDiagramAbortController(): { signal: DiagramDataAbortSignal; abort(): void } {
    const listeners = new Set<() => void>();
    let aborted = false;
    const signal: DiagramDataAbortSignal = {
        get aborted() {
            return aborted;
        },
        addEventListener: (_type, listener) => {
            listeners.add(listener);
        },
        removeEventListener: (_type, listener) => {
            listeners.delete(listener);
        }
    };

    return {
        signal,
        abort() {
            if (aborted) return;

            aborted = true;

            // One failing listener must not keep the others from learning about the abort.
            for (const listener of [...listeners]) {
                try {
                    listener();
                } catch {
                    // ignored on purpose
                }
            }

            listeners.clear();
        }
    };
}
