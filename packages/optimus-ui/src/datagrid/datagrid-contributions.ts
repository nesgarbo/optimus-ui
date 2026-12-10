import { computed, effect, signal, type Signal } from '@angular/core';
import { onContributionsChange, resolveContributions, type DataGridContributionPoint } from './core';
import type { DataGridRootContext } from './datagrid-context';
import type { DataGridContribution } from './datagrid-features';

/**
 * What the parts that draw plugin items (the toolbar and the column menu) share: the items of a point as a signal that follows the plugins, and the
 * way to run one.
 *
 * @module datagrid-contributions
 */

/** The items plugins added to a point, localized, as a signal. Call it where a field can inject (a part's field initializer). */
export function contributionSignal(grid: DataGridRootContext, point: DataGridContributionPoint, target?: () => unknown): Signal<ReadonlyArray<DataGridContribution>> {
    const tick = signal(0);
    effect((cleanup) => {
        grid.orderTick();
        const stop = onContributionsChange(grid.engine, () => tick.update((count) => count + 1));
        cleanup(stop);
    });
    return computed(() => {
        tick();
        grid.columnsTick();
        // The labels follow the locale and the text the application gives.
        grid.resolvedLocale();
        grid.resolvedLocaleText();
        return resolveContributions(grid.engine as never, point, target?.()) as ReadonlyArray<DataGridContribution>;
    });
}

/** Runs the command of an item with the target as its arguments. False when the item is gone or disabled. */
export function runContribution(grid: DataGridRootContext, items: ReadonlyArray<DataGridContribution>, id: string, args?: Record<string, unknown>): boolean {
    const item = items.find((candidate) => candidate.id === id);
    if (!item || item.disabled) return false;
    return grid.engine.executeCommand(item.command, args) !== false;
}
