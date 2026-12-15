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

/** Star field options with the defaults filled in. */
export function resolveField(o: StarFieldOptions = {}): Required<StarFieldOptions> {
    const { density = 0.00015, allTwinkle = true, twinkleProbability = 0.7, minTwinkleSpeed = 0.5, maxTwinkleSpeed = 1 } = o;
    return { density, allTwinkle, twinkleProbability, minTwinkleSpeed, maxTwinkleSpeed };
}

/** Create the stars for an area. Pure, pass a custom `rand` for tests. */
export function createStars(width: number, height: number, o: StarFieldOptions = {}, rand: () => number = Math.random): Star[] {
    const { density, allTwinkle, twinkleProbability, minTwinkleSpeed, maxTwinkleSpeed } = resolveField(o);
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

export interface Shot {
    /** Head position in px. */
    x: number;
    y: number;
    /** Direction in degrees. */
    angle: number;
    /** Speed in px per frame at 60 fps. */
    speed: number;
}

/**
 * One shooting star at a time: waits a random delay, enters from a random edge, flies straight
 * and is dropped once it leaves the area. Shared by the GPU and Canvas2D renderers, so the timing
 * is the same on every backend. Pure, pass a custom `rand` for tests.
 */
export class ShootingStarSim {
    shot: Shot | null = null;
    private next = 0;

    /** Spawn when due, advance by `dt` seconds and return the current shot (null when none). `time` is in seconds. */
    update(o: ShootingStarOptions, w: number, h: number, dt: number, time: number, rand: () => number = Math.random): Shot | null {
        const [minS, maxS, minD, maxD] = [o.minSpeed ?? 10, o.maxSpeed ?? 30, o.minDelay ?? 1200, o.maxDelay ?? 4200];
        if (!this.shot && time >= this.next) {
            const side = Math.floor(rand() * 4);
            const off = rand();
            const starts = [
                { x: off * w, y: 0, angle: 45 },
                { x: w, y: off * h, angle: 135 },
                { x: off * w, y: h, angle: 225 },
                { x: 0, y: off * h, angle: 315 }
            ];
            this.shot = { ...starts[side], speed: minS + rand() * (maxS - minS) };
            this.next = time + (minD + rand() * (maxD - minD)) / 1000;
        }
        const s = this.shot;
        if (!s) return null;
        const rad = (s.angle * Math.PI) / 180;
        const step = s.speed * dt * 60;
        s.x += Math.cos(rad) * step;
        s.y += Math.sin(rad) * step;
        if (s.x < -50 || s.x > w + 50 || s.y < -50 || s.y > h + 50) {
            this.shot = null;
            return null;
        }
        return s;
    }

    /** Forget the current shot, for example when shooting stars are turned off. */
    reset(): void {
        this.shot = null;
    }
}

/** Head and tail of a shot as `[headX, headY, tailX, tailY]`, the tail trailing `length` px behind. */
export function shotSegment(s: Shot, length: number): [number, number, number, number] {
    const rad = (s.angle * Math.PI) / 180;
    return [s.x, s.y, s.x - Math.cos(rad) * length, s.y - Math.sin(rad) * length];
}

/** Side of a grid cell, in px, for a star density. The GPU field draws about one star in every four cells. Never below 3 px. */
export function starCell(density: number): number {
    return Math.max(3, Math.sqrt(1 / Math.max(density, 1e-9)) / 2);
}

/** Probability that a grid cell of `cell` px holds a star, so the average stays `density` stars per px squared. */
export function starChance(density: number, cell: number): number {
    return Math.min(1, Math.max(0, density) * cell * cell);
}
