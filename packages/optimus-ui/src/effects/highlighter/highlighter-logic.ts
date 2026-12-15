export type HighlighterAction = 'highlight' | 'underline' | 'strike-through' | 'box' | 'circle' | 'crossed-off' | 'bracket';
export type HighlighterBracket = 'left' | 'right' | 'top' | 'bottom';

/** Vector paths drawn in a 0..100 box with a non scaling stroke. */
export function shapePaths(action: HighlighterAction, brackets: HighlighterBracket[] = ['left', 'right']): string[] {
    switch (action) {
        case 'box':
            return ['M1 1 H99 V99 H1 Z'];
        case 'circle':
            return ['M50 2 C85 2 98 25 98 50 C98 78 78 98 50 98 C20 98 2 78 2 50 C2 22 22 2 50 2'];
        case 'crossed-off':
            return ['M0 0 L100 100', 'M100 0 L0 100'];
        case 'bracket':
            return brackets.map((b) => ({ left: 'M6 1 H1 V99 H6', right: 'M94 1 H99 V99 H94', top: 'M1 6 V1 H99 V6', bottom: 'M1 94 V99 H99 V94' })[b]);
        default:
            return [];
    }
}
