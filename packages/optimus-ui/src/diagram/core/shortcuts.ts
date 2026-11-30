/**
 * Keyboard shortcut data and matching. `command` means Control or Meta; matching is case-insensitive and compares the command, Shift and
 * Alt flags exactly.
 *
 * @module diagram/core/shortcuts
 */
import type { DiagramEditingAction, DiagramKeyInput } from '@openng/optimus-ui/types/diagram';

export type CommandShortcut = DiagramKeyInput & { id: string };

const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] as const;

/** The registry mapping that applies while the host has not replaced it. Each entry names a built-in command ID. */
export const DEFAULT_COMMAND_SHORTCUTS: readonly CommandShortcut[] = Object.freeze([
    { id: 'delete', key: 'Delete' },
    { id: 'delete', key: 'Backspace' },
    { id: 'undo', key: 'z', command: true },
    { id: 'redo', key: 'z', command: true, shift: true },
    { id: 'redo', key: 'y', command: true },
    { id: 'duplicate', key: 'd', command: true },
    { id: 'forward', key: ']', command: true },
    { id: 'backward', key: '[', command: true },
    { id: 'front', key: ']', command: true, shift: true },
    { id: 'back', key: '[', command: true, shift: true },
    { id: 'rotate', key: 'r', alt: true },
    ...ARROWS.flatMap((arrow) => [
        { id: `nudge-${arrow}-1`, key: arrow, alt: true },
        { id: `nudge-${arrow}-10`, key: arrow, alt: true, shift: true }
    ])
]);

/** The shifted symbols a US keyboard reports for the bracket keys. */
const SHIFTED: Readonly<Record<string, string>> = { '}': ']', '{': '[' };

function normalizeKey(key: string): string {
    return (SHIFTED[key] ?? key).toLowerCase();
}

/** Whether `input` is the key combination `shortcut` describes. */
export function keyMatches(shortcut: DiagramKeyInput, input: DiagramKeyInput): boolean {
    if (typeof shortcut.key !== 'string' || typeof input.key !== 'string') return false;

    return normalizeKey(shortcut.key) === normalizeKey(input.key) && !!shortcut.command === !!input.command && !!shortcut.shift === !!input.shift && !!shortcut.alt === !!input.alt;
}

export function findShortcut<T extends DiagramKeyInput>(list: readonly T[], input: DiagramKeyInput): T | undefined {
    return list.find((s) => keyMatches(s, input));
}

export type { DiagramEditingAction };
