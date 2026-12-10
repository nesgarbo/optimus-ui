export const EPOCH = Date.UTC(2024, 0, 1);
export const YEAR = 31536000000;

export function seededRandom(seed = 42): () => number {
    let state = seed >>> 0;

    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return state / 4294967296;
    };
}
