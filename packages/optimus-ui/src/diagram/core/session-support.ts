/**
 * Small shared helpers of the session layer: diagnostics, transaction identities, listener sets and the readonly freeze.
 *
 * @module diagram/core/session-support
 */
import type { DiagramEditAvailability, DiagramEditResult, DiagramStoreDiagnostic, DiagramStoreDiagnosticCode, DiagramTransactionResult, DiagramTransactionStatus } from '@openng/optimus-ui/types/diagram';
import { deepFreeze } from './utils';

export function diag(code: DiagramStoreDiagnosticCode, path: string, message: string): DiagramStoreDiagnostic {
    return { code, path, message };
}

export const AVAILABLE: DiagramEditAvailability = Object.freeze({ available: true, diagnostics: Object.freeze([]) as readonly DiagramStoreDiagnostic[] });

/** Merges availabilities: unavailable as soon as one is, with all diagnostics. */
export function combineAvailability(...items: readonly DiagramEditAvailability[]): DiagramEditAvailability {
    const diagnostics = items.flatMap((i) => i.diagnostics);

    return { available: items.every((i) => i.available), diagnostics };
}

export function denied(diagnostics: DiagramStoreDiagnostic | readonly DiagramStoreDiagnostic[]): DiagramEditAvailability {
    return { available: false, diagnostics: Array.isArray(diagnostics) ? diagnostics : [diagnostics as DiagramStoreDiagnostic] };
}

/** The first diagnostic message as a display reason, or an empty string. */
export function reasonOf(availability: Pick<DiagramEditAvailability, 'diagnostics'>): string {
    return availability.diagnostics[0]?.message ?? '';
}

let sessionSequence = 0;

/** A unique prefix per session so that sessions sharing a store never reuse a transaction ID. */
export function nextSessionToken(): string {
    return `session-${++sessionSequence}`;
}

/** A counter-based ID factory under a session prefix. */
export function createIdFactory(token: string): (kind: string) => string {
    let n = 0;

    return (kind) => `${token}:${kind}-${++n}`;
}

export function resultOf(status: DiagramTransactionStatus, id: string, revision: number, diagnostics: readonly DiagramStoreDiagnostic[] = []): DiagramEditResult {
    return { status, transactionId: id, revision, diagnostics };
}

export function rejection(id: string, revision: number, diagnostics: DiagramStoreDiagnostic | readonly DiagramStoreDiagnostic[]): DiagramEditResult {
    return resultOf('rejected', id, revision, Array.isArray(diagnostics) ? diagnostics : [diagnostics as DiagramStoreDiagnostic]);
}

export function asEditResult(result: DiagramTransactionResult, createdIds?: readonly string[]): DiagramEditResult {
    return createdIds?.length ? { ...result, createdIds } : result;
}

/** A tiny listener set that isolates failing listeners. */
export class Emitter<T> {
    private readonly listeners = new Set<(value: T) => void>();

    subscribe(listener: (value: T) => void): () => void {
        this.listeners.add(listener);

        return () => {
            this.listeners.delete(listener);
        };
    }

    emit(value: T): void {
        for (const listener of [...this.listeners]) {
            try {
                listener(value);
            } catch {
                // A listener cannot break the owner.
            }
        }
    }

    clear(): void {
        this.listeners.clear();
    }
}

export const freeze = deepFreeze;

export function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

export function isFinitePoint(value: unknown): boolean {
    const p = value as { x?: unknown; y?: unknown } | null;

    return !!p && typeof p === 'object' && isFiniteNumber(p.x) && isFiniteNumber(p.y);
}
