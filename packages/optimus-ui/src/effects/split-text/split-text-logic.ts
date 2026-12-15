export type SplitBy = 'chars' | 'words' | 'lines';
export interface SplitGroup {
    /** Animated pieces of this group. */
    units: string[];
    /** True for a block level line. */
    line: boolean;
}

/** Split text into groups of animated units. Characters stay grouped by word so lines never break inside a word. */
export function splitText(text: string, by: SplitBy): SplitGroup[] {
    if (by === 'lines') return text.split(/\r?\n/).map((l) => ({ units: [l], line: true }));
    return text
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => ({ units: by === 'chars' ? Array.from(w) : [w], line: false }));
}
