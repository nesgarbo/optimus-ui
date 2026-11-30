import { Plugin } from './state';
import type { Command } from './state';
import type { EditorView } from './view';

const isMac = typeof navigator !== 'undefined' && /Mac|iP(hone|[oa]d)/.test(navigator.platform);
const isWindows = typeof navigator !== 'undefined' && /Win/.test(navigator.platform);

/* Key names by legacy key code, for browsers (and synthetic events) that do not fill in `key`. */
const BASE_NAMES: Record<number, string> = {
    8: 'Backspace',
    9: 'Tab',
    10: 'Enter',
    12: 'NumLock',
    13: 'Enter',
    16: 'Shift',
    17: 'Control',
    18: 'Alt',
    20: 'CapsLock',
    27: 'Escape',
    32: ' ',
    33: 'PageUp',
    34: 'PageDown',
    35: 'End',
    36: 'Home',
    37: 'ArrowLeft',
    38: 'ArrowUp',
    39: 'ArrowRight',
    40: 'ArrowDown',
    44: 'PrintScreen',
    45: 'Insert',
    46: 'Delete',
    59: ';',
    61: '=',
    91: 'Meta',
    92: 'Meta',
    106: '*',
    107: '+',
    108: ',',
    109: '-',
    110: '.',
    111: '/',
    144: 'NumLock',
    145: 'ScrollLock',
    160: 'Shift',
    161: 'Shift',
    162: 'Control',
    163: 'Control',
    164: 'Alt',
    165: 'Alt',
    173: '-',
    186: ';',
    187: '=',
    188: ',',
    189: '-',
    190: '.',
    191: '/',
    192: '`',
    219: '[',
    220: '\\',
    221: ']',
    222: "'"
};

const SHIFT_NAMES: Record<number, string> = {
    48: ')',
    49: '!',
    50: '@',
    51: '#',
    52: '$',
    53: '%',
    54: '^',
    55: '&',
    56: '*',
    57: '(',
    59: ':',
    61: '+',
    173: '_',
    186: ':',
    187: '+',
    188: '<',
    189: '_',
    190: '>',
    191: '?',
    192: '~',
    219: '{',
    220: '|',
    221: '}',
    222: '"'
};

for (let i = 0; i < 10; i++) BASE_NAMES[48 + i] = BASE_NAMES[96 + i] = String(i);

for (let i = 1; i <= 24; i++) BASE_NAMES[i + 111] = `F${i}`;

for (let i = 65; i <= 90; i++) {
    BASE_NAMES[i] = String.fromCharCode(i + 32);
    SHIFT_NAMES[i] = String.fromCharCode(i);
}

for (const code in BASE_NAMES) if (!(code in SHIFT_NAMES)) SHIFT_NAMES[code as unknown as number] = BASE_NAMES[code as unknown as number];

const isMacPlatform = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);

/**
 * The name of the key an event is about: `event.key`, with fallbacks to the key code where the
 * browser does not report a usable one.
 *
 * @group Function
 */
export function keyName(event: KeyboardEvent): string {
    // On macOS, keys held with Shift and Cmd do not reflect the effect of Shift in `key`.
    const ignoreKey = (isMacPlatform && event.metaKey && event.shiftKey && !event.ctrlKey && !event.altKey) || event.key === 'Unidentified';
    let name = (!ignoreKey && event.key) || (event.shiftKey ? SHIFT_NAMES : BASE_NAMES)[event.keyCode] || event.key || 'Unidentified';

    if (name === 'Esc') name = 'Escape';

    if (name === 'Del') name = 'Delete';

    if (name === 'Left') name = 'ArrowLeft';

    if (name === 'Up') name = 'ArrowUp';

    if (name === 'Right') name = 'ArrowRight';

    if (name === 'Down') name = 'ArrowDown';

    return name;
}

/**
 * Brings a key name such as `Shift-Mod-z` to the canonical form the lookup uses: modifiers in the
 * fixed order Shift, Meta, Ctrl, Alt in front of the key, `Mod` resolved to the platform's key.
 *
 * @group Function
 */
export function normalizeKeyName(name: string): string {
    const parts = name.split(/-(?!$)/);
    let result = parts[parts.length - 1];

    if (result === 'Space') result = ' ';

    let alt = false;
    let ctrl = false;
    let shift = false;
    let meta = false;

    for (let i = 0; i < parts.length - 1; i++) {
        const mod = parts[i];

        if (/^(cmd|meta|m)$/i.test(mod)) meta = true;
        else if (/^a(lt)?$/i.test(mod)) alt = true;
        else if (/^(c|ctrl|control)$/i.test(mod)) ctrl = true;
        else if (/^s(hift)?$/i.test(mod)) shift = true;
        else if (/^mod$/i.test(mod)) {
            if (isMac) meta = true;
            else ctrl = true;
        } else throw new Error(`Unrecognized modifier name: ${mod}`);
    }

    if (alt) result = `Alt-${result}`;

    if (ctrl) result = `Ctrl-${result}`;

    if (meta) result = `Meta-${result}`;

    if (shift) result = `Shift-${result}`;

    return result;
}

function normalize(map: Record<string, Command>): Record<string, Command> {
    const copy: Record<string, Command> = Object.create(null);

    for (const prop in map) copy[normalizeKeyName(prop)] = map[prop];

    return copy;
}

function modifiers(name: string, event: KeyboardEvent, shift = true): string {
    if (event.altKey) name = `Alt-${name}`;

    if (event.ctrlKey) name = `Ctrl-${name}`;

    if (event.metaKey) name = `Meta-${name}`;

    if (shift && event.shiftKey) name = `Shift-${name}`;

    return name;
}

/**
 * A keydown handler for a set of bindings, in the format `keymap` takes.
 *
 * @group Function
 */
export function keydownHandler(bindings: Record<string, Command>): (view: EditorView, event: KeyboardEvent) => boolean {
    const map = normalize(bindings);

    return (view, event) => {
        const name = keyName(event);
        const direct = map[modifiers(name, event)];

        if (direct && direct(view.state, view.dispatch.bind(view), view)) return true;

        if (name.length === 1 && name !== ' ') {
            if (event.shiftKey) {
                // The name may already have been modified by shift: try it without the modifier.
                const noShift = map[modifiers(name, event, false)];

                if (noShift && noShift(view.state, view.dispatch.bind(view), view)) return true;
            }

            let baseName: string | undefined;

            if ((event.altKey || event.metaKey || event.ctrlKey) && !(isWindows && event.ctrlKey && event.altKey) && (baseName = BASE_NAMES[event.keyCode]) && baseName !== name) {
                // With a modifier held, or a non-ASCII character produced, fall back to the key code.
                const fromCode = map[modifiers(baseName, event)];

                if (fromCode && fromCode(view.state, view.dispatch.bind(view), view)) return true;
            }
        }

        return false;
    };
}

/**
 * A plugin that handles key presses through a map of key names to commands.
 *
 * @group Function
 */
export function keymap(bindings: Record<string, Command>): Plugin {
    return new Plugin({ props: { handleKeyDown: keydownHandler(bindings) } });
}
