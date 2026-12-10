/**
 * Aggregations of the group rows, the footers, the tree parents and the pivot cells.
 *
 * `sum`, `avg`, `min` and `max` skip empty values (`null`, `undefined`, `''`, NaN); `count` is the number of rows that hold a value; `first` and
 * `last` are the value of the first and last row that holds one, in view order; a function gets every value and a context that reads another
 * column for the same rows. A group with only empty values has no number: a blank cell, and `count` shows 0.
 */
import type { DataGridAggregateContext, DataGridAggregateFunction, DataGridAggregation, DataGridAggregateReducer } from '@openng/optimus-ui/types/datagrid';
import { isEmptyValue } from './util';

/** The names of the built in aggregations. */
export const DATA_GRID_AGGREGATE_FUNCTIONS: readonly DataGridAggregateFunction[] = ['sum', 'avg', 'min', 'max', 'count', 'first', 'last'];

/** Whether a name is a built in aggregation. */
export function isAggregateFunctionName(value: unknown): value is DataGridAggregateFunction {
    return typeof value === 'string' && (DATA_GRID_AGGREGATE_FUNCTIONS as readonly string[]).includes(value);
}

function asNumber(value: unknown): number {
    return typeof value === 'bigint' ? Number(value) : typeof value === 'number' ? value : value instanceof Date ? value.getTime() : Number(value);
}

/**
 * Runs an aggregation over the values of a column. With `empty: 'zero'` (a group footer) a sum of nothing is 0; otherwise a sum, an average,
 * a minimum and a maximum of nothing are `undefined`.
 */
export function reduceAggregation(values: readonly unknown[], aggregation: DataGridAggregation | DataGridAggregateReducer, context: DataGridAggregateContext, empty: 'blank' | 'zero' = 'blank'): unknown {
    if (typeof aggregation === 'function') return aggregation(values, context);
    switch (aggregation) {
        case 'count': {
            let count = 0;
            for (const value of values) if (!isEmptyValue(value)) count++;
            return count;
        }
        case 'first':
            for (const value of values) if (!isEmptyValue(value)) return value;
            return undefined;
        case 'last':
            for (let i = values.length - 1; i >= 0; i--) if (!isEmptyValue(values[i])) return values[i];
            return undefined;
        case 'min':
        case 'max': {
            let best: unknown;
            for (const value of values) {
                if (isEmptyValue(value)) continue;
                if (best === undefined || (aggregation === 'min' ? (value as number) < (best as number) : (value as number) > (best as number))) best = value;
            }
            return best;
        }
        case 'sum':
        case 'avg': {
            let sum = 0;
            let count = 0;
            for (const value of values) {
                if (isEmptyValue(value)) continue;
                const n = asNumber(value);
                if (Number.isNaN(n)) continue;
                sum += n;
                count++;
            }
            if (aggregation === 'sum') return count === 0 && empty === 'blank' ? undefined : sum;
            return count === 0 ? undefined : sum / count;
        }
        default:
            return undefined;
    }
}

/** The sum of a bigint column is a number: a function does better for values past 2^53. Reads a number from any value, NaN when it has none. */
export function numberOf(value: unknown): number {
    return isEmptyValue(value) ? Number.NaN : asNumber(value);
}
