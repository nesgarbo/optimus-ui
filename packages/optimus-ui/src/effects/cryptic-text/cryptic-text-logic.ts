/** Build one frame: the first `revealed` characters are real, the rest random from `charset`. Spaces are kept. */
export function scrambleFrame(text: string, revealed: number, charset: string, random: () => number = Math.random): string {
    const chars = Array.from(text);
    const pool = Array.from(charset);
    return chars.map((c, i) => (c === ' ' || i < revealed ? c : pool[Math.floor(random() * pool.length)])).join('');
}
