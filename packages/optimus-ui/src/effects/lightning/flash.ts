const FLASH_ACTIVE = 1.25;

/**
 * Intensity multiplier of the optional flash cycle: a bright strike that decays over
 * 1.25 s, then darkness for `timeoutMs`. Pure so it can be tested.
 */
export function flashFactor(clock: number, timeoutMs: number): number {
    const t = clock % (FLASH_ACTIVE + timeoutMs / 1000);
    return t < FLASH_ACTIVE ? Math.min(75, FLASH_ACTIVE / (t + 1 / 60)) : 0;
}
