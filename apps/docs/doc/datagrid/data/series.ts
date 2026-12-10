import { Pipe, type PipeTransform } from '@angular/core';

type Series = ArrayLike<number> | null | undefined;

const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export const byIndex = ({ index }: { index: number }) => String(index);

export const byValue = ({ datum }: { datum: number }) => datum;

@Pipe({ name: 'series' })
export class SeriesPipe implements PipeTransform {
    transform(values: Series): number[] {
        return values ? Array.from(values) : [];
    }
}

@Pipe({ name: 'seriesLabel' })
export class SeriesLabelPipe implements PipeTransform {
    transform(values: Series, name: string, format: (value: number) => string = (value) => plain.format(value)): string {
        if (!values || values.length === 0) return `${name}, no data`;

        let low = values[0];
        let high = values[0];

        for (let i = 1; i < values.length; i++) {
            low = Math.min(low, values[i]);
            high = Math.max(high, values[i]);
        }

        const first = values[0];
        const last = values[values.length - 1];
        const trend = last > first ? 'rising' : last < first ? 'falling' : 'flat';

        return `${name}: last ${format(last)}, ${trend}, between ${format(low)} and ${format(high)}`;
    }
}

@Pipe({ name: 'winLossLabel' })
export class WinLossLabelPipe implements PipeTransform {
    transform(values: Series, name: string): string {
        let wins = 0;
        let losses = 0;
        let ties = 0;

        for (let i = 0; values && i < values.length; i++) {
            if (values[i] > 0) wins++;
            else if (values[i] < 0) losses++;
            else ties++;
        }

        return `${name}: ${wins} won, ${losses} lost, ${ties} even`;
    }
}
