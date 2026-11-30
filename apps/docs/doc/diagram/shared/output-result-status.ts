/** The sentence a demo shows under its output controls: the outcome of the last result, or the hint to start with. */
export function outputResultStatus(result: { ok: boolean; diagnostics: readonly { severity: string; message: string }[] } | null, ready: string, initial: string, recovery = 'Adjust the settings and try again.'): string {
    if (!result) return initial;

    if (result.ok) return ready + ' ' + initial;

    const failure = result.diagnostics.find((item) => item.severity === 'error')?.message ?? result.diagnostics[0]?.message ?? 'Output could not be created.';

    return failure + ' ' + recovery;
}
