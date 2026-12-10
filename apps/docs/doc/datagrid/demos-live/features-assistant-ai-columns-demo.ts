import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal, untracked, viewChild } from '@angular/core';
import { columnVisibilityPlugin, createColumnFill, type DataGridColumnFill, DataGridParts, DataGridRoot, type DataGridRowWindow, DataGridSortIconsUI, flashPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { seededRandom } from '../data/random';

const TICKETS = 5_000;

interface Ticket {
    id: number;
    customer: string;
    message: string;
    sentiment?: 'Positive' | 'Neutral' | 'Negative' | null;
    topic?: string | null;
}

const OPENERS = [
    ['The invoice for March charged us twice', 'Billing'],
    ['Export to Excel stopped working after the update', 'Bug'],
    ['Could you add a dark theme to the dashboard', 'Feature request'],
    ['Thanks, the new search is much faster', 'Praise'],
    ['We cannot log in since this morning', 'Access'],
    ['How do I move a user to another team', 'How to'],
    ['The refund still has not arrived', 'Billing'],
    ['Charts render blank on Safari', 'Bug']
] as const;
const CLOSERS = ['', ' Please look into it today.', ' This blocks our whole team.', ' No rush.', ' Great work otherwise!', ' We are close to cancelling.'];
const NAMES = ['Northwind', 'Harbor Labs', 'Cedar Health', 'Ember Retail', 'Fjord Logistics', 'Atlas Media', 'Quill Analytics', 'Summit Foods'];

function createTickets(count: number): Ticket[] {
    const random = seededRandom(31);

    return Array.from({ length: count }, (_, i) => {
        const [opening] = OPENERS[Math.floor(random() * OPENERS.length)];

        return { id: 1001 + i, customer: NAMES[Math.floor(random() * NAMES.length)], message: opening + '.' + CLOSERS[Math.floor(random() * CLOSERS.length)] };
    });
}

function standInSentiment(tickets: readonly Ticket[]): Promise<Ticket['sentiment'][]> {
    const values = tickets.map((ticket) => (/thanks|great|faster/i.test(ticket.message) ? 'Positive' : /cancel|blocks|twice|cannot|still has not/i.test(ticket.message) ? 'Negative' : 'Neutral'));

    return new Promise((resolve) => setTimeout(() => resolve(values), 350 + tickets.length * 15));
}

function standInTopic(tickets: readonly Ticket[]): Promise<string[]> {
    const values = tickets.map((ticket) => OPENERS.find(([opening]) => ticket.message.startsWith(opening))?.[1] ?? 'Other');

    return new Promise((resolve) => setTimeout(() => resolve(values), 450 + tickets.length * 15));
}

@Component({
    selector: 'data-grid-ai-columns-demo',
    imports: [DataGridParts, DataGridSortIconsUI],
    standalone: true,
    template: `
        <p class="status m-0 mb-3">{{ status() }}</p>
        <p-data-grid-root #grid="pDataGrid" [data]="tickets" dataKey="id" [plugins]="plugins" ariaLabel="Support tickets with columns a model fills" [rowHover]="true" (rowWindowChange)="requestWindow($event)">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="id" dataType="number" [width]="96">
                                <p-data-grid-sort><p-data-grid-thead-title>Ticket</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="customer" [width]="150" [hideBelow]="640"><p-data-grid-thead-title>Customer</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="message" [flex]="1" [minWidth]="150"><p-data-grid-thead-title>Message</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="sentiment" [width]="130">
                                <p-data-grid-sort><p-data-grid-thead-title>Sentiment</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="topic" [width]="140">
                                <p-data-grid-sort><p-data-grid-thead-title>Topic</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let ticket of tickets">
                            <p-data-grid-cell field="id" />
                            <p-data-grid-cell field="customer" />
                            <p-data-grid-cell field="message" />
                            <p-data-grid-cell field="sentiment">
                                @if (ticket.sentiment) {
                                    <span>{{ ticket.sentiment }}</span>
                                } @else {
                                    <span class="text-muted-color">{{ label(sentiment, ticket.id) }}</span>
                                }
                            </p-data-grid-cell>
                            <p-data-grid-cell field="topic">
                                @if (ticket.topic) {
                                    <span>{{ ticket.topic }}</span>
                                } @else {
                                    <span class="text-muted-color">{{ label(topic, ticket.id) }}</span>
                                }
                            </p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesAssistantAiColumnsDemo {
    readonly plugins = [liveDataPlugin(), flashPlugin(), columnVisibilityPlugin()];
    readonly tickets: Ticket[] = createTickets(TICKETS);
    readonly status = signal('Scroll the tickets: the model fills Sentiment and Topic for the rows in view, twenty at a time.');
    private readonly grid = viewChild.required(DataGridRoot);
    private readonly version = signal(0);
    private calls = 0;
    private stop: (() => void) | null = null;
    sentiment: DataGridColumnFill | null = null;
    topic: DataGridColumnFill | null = null;

    constructor() {
        afterNextRender(() => {
            const grid = this.grid();

            const counted =
                <T>(ask: (tickets: readonly Ticket[]) => Promise<T[]>) =>
                (tickets: readonly Ticket[]) => {
                    this.calls++;

                    return ask(tickets);
                };

            this.sentiment = createColumnFill<Ticket>(grid.engine, { field: 'sentiment', fill: counted(standInSentiment) });
            this.topic = createColumnFill<Ticket>(grid.engine, { field: 'topic', fill: counted(standInTopic) });

            for (const fill of [this.sentiment, this.topic]) fill.onChange(() => this.changed());

            this.stop = grid.engine.onChange(() => this.requestWindow());
            this.requestWindow();
        });

        inject(DestroyRef).onDestroy(() => {
            this.stop?.();
            this.sentiment?.dispose();
            this.topic?.dispose();
        });
    }

    protected requestWindow(window: DataGridRowWindow | null = untracked(() => this.grid().rowWindow())): void {
        if (!window) return;

        this.sentiment?.request(window.first, window.last);
        this.topic?.request(window.first, window.last);
    }

    stateOf(fill: DataGridColumnFill | null, key: number): string | null {
        this.version();

        return fill?.stateOf(key) ?? null;
    }

    label(fill: DataGridColumnFill | null, key: number): string {
        return this.stateOf(fill, key) === 'failed' ? 'Not answered' : 'Asking...';
    }

    private changed(): void {
        const filled = this.tickets.length > 0 ? this.grid().engine.getRowCount() : 0;
        let done = 0;

        for (let view = 0; view < filled; view++) if (this.grid().engine.getValue(view, 'sentiment') != null) done++;

        this.status.set(`${done.toLocaleString('en-US')} of ${TICKETS.toLocaleString('en-US')} tickets classified with ${this.calls} calls to the model. Sort by Sentiment or Topic to order what is filled.`);
        this.version.update((value) => value + 1);
    }
}
