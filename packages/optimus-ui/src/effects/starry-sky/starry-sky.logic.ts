export interface Star {
    x: number;
    y: number;
    r: number;
    /** Base opacity, used when the star does not twinkle. */
    o: number;
    /** Twinkle period divisor, 0 when static. */
    tw: number;
}

export interface ShootingStarOptions {
    /** Speed range in px per frame at 60 fps. */
    minSpeed?: number;
    maxSpeed?: number;
    /** Delay range between shooting stars in ms. */
    minDelay?: number;
    maxDelay?: number;
    starColor?: string;
    trailColor?: string;
    /** Trail length in px. */
    trailLength?: number;
}

export interface StarFieldOptions {
    /** Stars per px squared. */
    density?: number;
    /** Every star twinkles. When false only `twinkleProbability` of them do. */
    allTwinkle?: boolean;
    twinkleProbability?: number;
    minTwinkleSpeed?: number;
    maxTwinkleSpeed?: number;
}

/** Create the stars for an area. Pure, pass a custom `rand` for tests. */
export function createStars(width: number, height: number, o: StarFieldOptions = {}, rand: () => number = Math.random): Star[] {
    const { density = 0.00015, allTwinkle = true, twinkleProbability = 0.7, minTwinkleSpeed = 0.5, maxTwinkleSpeed = 1 } = o;
    const n = Math.floor(width * height * density);
    return Array.from({ length: n }, () => {
        const twinkles = allTwinkle || rand() < twinkleProbability;
        return { x: rand() * width, y: rand() * height, r: rand() * 0.05 + 0.5, o: rand() * 0.5 + 0.5, tw: twinkles ? minTwinkleSpeed + rand() * (maxTwinkleSpeed - minTwinkleSpeed) : 0 };
    });
}

/** Opacity of a star at time `t` seconds. */
export function starOpacity(s: Star, t: number): number {
    return s.tw ? 0.5 + Math.abs(Math.sin(t / s.tw) * 0.5) : s.o;
}
