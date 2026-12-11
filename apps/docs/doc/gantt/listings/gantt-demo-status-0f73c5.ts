import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { ganttDemoPopoverDt, ganttDemoPopoverStyleClass, ganttDemoPopoverStyles } from '@/doc/gantt/shared/GanttDemoPopover';

interface StatusEntry {
    readonly key: string;
    readonly text: string;
    readonly urgent: boolean;
}

const itemSelector = '.p-gantt-diagnostic-list > li, [role="alert"]';
const urgentSeverities = new Set(['error', 'fatal']);
let nextId = 0;

/**
 * One-line demo status. Projected content is the source; the line shows one message at a time, the latest to appear.
 * Plain projected text is the demo message. Each \`[role="alert"]\` element and each Gantt diagnostic list item is its own entry.
 * When one update brings a demo message and diagnostics together, the demo message wins.
 * The other entries never stack in the line: a "+N more" button opens a Popover that lists them, newest first.
 * Gantt's floating gesture notice is hidden in a root whose status line carries \`p-gantt-diagnostics\`, so a failed change is reported once.
 */
@Component({
    selector: 'gantt-demo-status',
    imports: [ButtonDirective, Popover],
    standalone: true,
    template: \`
        <p class="gantt-demo-status-line" role="status" aria-atomic="true" [attr.aria-live]="current()?.urgent ? 'assertive' : 'polite'" [attr.title]="current()?.text || null">{{ current()?.text }}</p>
        @if (others().length) {
            <button
                pButton
                type="button"
                size="small"
                severity="secondary"
                [text]="true"
                class="gantt-demo-status-more"
                aria-haspopup="dialog"
                [attr.aria-label]="others().length + ' more ' + (others().length === 1 ? 'message' : 'messages')"
                [attr.aria-expanded]="more.overlayVisible()"
                [attr.aria-controls]="more.overlayVisible() ? panelId : null"
                (click)="more.toggle($event)"
            >
                +{{ others().length }} more
            </button>
        }
        <p-popover #more appendTo="body" ariaLabel="Other messages" [styleClass]="styleClass" [dt]="tokens" [pt]="{ root: { id: panelId, 'aria-modal': 'false' } }">
            <ng-template #content>
                <ul class="gantt-demo-status-more-list">
                    @for (entry of others(); track entry.key) {
                        <li [class.gantt-demo-status-more-urgent]="entry.urgent">{{ entry.text }}</li>
                    }
                </ul>
            </ng-template>
        </p-popover>
        <ng-content select="[ganttDemoStatusActions]" />
        <div #source class="gantt-demo-status-source"><ng-content /></div>
    \`,
    styles: [
        \`
            .gantt-demo-status {
                display: flex;
                align-items: center;
                gap: 0.75rem;
                box-sizing: border-box;
                flex: none;
                min-inline-size: 0;
                block-size: var(--gantt-demo-status-size, 2.75rem);
                padding: 0 1rem;
                overflow: hidden;
                border-top: 1px solid var(--p-content-border-color);
                color: var(--p-text-muted-color);
                font-size: 0.79rem;
                line-height: 1.25rem;
            }
            .gantt-demo-status-line {
                flex: 1 1 auto;
                min-inline-size: 0;
                margin: 0;
                overflow: hidden;
                white-space: nowrap;
                text-overflow: ellipsis;
            }
            .gantt-demo-status-urgent .gantt-demo-status-line {
                color: light-dark(var(--p-red-700), var(--p-red-300));
            }
            .gantt-demo-status > p-popover {
                display: contents;
            }
            .gantt-demo-status > .gantt-demo-status-more {
                flex: none;
                white-space: nowrap;
            }
            .gantt-demo-status-more-list {
                display: grid;
                gap: 0.5rem;
                max-inline-size: min(28rem, calc(100vw - 3.5rem));
                max-block-size: min(20rem, calc(100dvh - 5rem));
                margin: 0;
                padding: 0;
                overflow: auto;
                overscroll-behavior: contain;
                list-style: none;
                font-size: 0.875rem;
                overflow-wrap: anywhere;
            }
            .gantt-demo-status-more-urgent {
                color: light-dark(var(--p-red-700), var(--p-red-300));
            }
            .gantt-demo-status > [ganttDemoStatusActions] {
                display: flex;
                flex: none;
                align-items: center;
                gap: 0.5rem;
            }
            .gantt-demo-status-source {
                display: none !important;
            }
            .p-gantt-root:has(.gantt-demo-status-source .p-gantt-diagnostics) .p-gantt-gesture-handoff {
                display: none;
            }
        \`,
        ganttDemoPopoverStyles
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'gantt-demo-status', '[class.gantt-demo-status-urgent]': '!!current()?.urgent' }
})
export class GanttDemoStatus {
    /** Present entries, newest first. */
    protected readonly entries = signal<readonly StatusEntry[]>([]);
    readonly diagnosticEntries = computed(() => this.entries().filter(({ key }) => key.startsWith('item:')));
    protected readonly current = computed<StatusEntry | undefined>(() => this.entries()[0]);
    protected readonly others = computed(() => this.entries().slice(1));
    protected readonly panelId = 'gantt-demo-status-more-' + nextId++;
    protected readonly styleClass = ganttDemoPopoverStyleClass;
    protected readonly tokens = ganttDemoPopoverDt;
    private readonly source = viewChild.required<ElementRef<HTMLElement>>('source');
    private readonly more = viewChild.required<Popover>('more');
    private order: string[] = [];

    constructor() {
        const destroyRef = inject(DestroyRef);

        effect(() => {
            if (!this.others().length && this.more().overlayVisible()) this.more().hide();
        });

        afterNextRender(() => {
            const source = this.source().nativeElement;
            const observer = new MutationObserver(() => this.read(source));

            this.read(source);
            observer.observe(source, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-severity', 'role'] });
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }

    private read(source: HTMLElement): void {
        const entries = readEntries(source);
        const present = new Map(entries.map((entry) => [entry.key, entry]));

        this.order = this.order.filter((key) => present.has(key));

        const fresh = entries.filter((entry) => !this.order.includes(entry.key));
        const rank = (entry: StatusEntry) => (entry.key.startsWith('message:') ? 2 : entry.urgent ? 1 : 0);

        for (const entry of fresh.sort((left, right) => rank(left) - rank(right))) this.order.push(entry.key);

        const next = this.order.map((key) => present.get(key)!).reverse();
        const signature = (list: readonly StatusEntry[]) => list.map((entry) => entry.key + (entry.urgent ? '!' : '')).join('\\n');

        if (signature(next) !== signature(this.entries())) this.entries.set(next);
    }
}

/** Projected entries in document order: alerts and diagnostic items, then the plain demo message. */
function readEntries(source: HTMLElement): StatusEntry[] {
    const items = [...source.querySelectorAll<HTMLElement>(itemSelector)].filter((element) => !element.parentElement?.closest('[role="alert"]'));
    const entries: StatusEntry[] = [];

    for (const element of items) {
        const text = textOf(element);

        if (text) entries.push({ key: 'item:' + text, text, urgent: element.getAttribute('role') === 'alert' || urgentSeverities.has(element.dataset['severity'] ?? '') });
    }

    const message = textOf(source, (element) => element.matches(itemSelector) || element.matches('p-gantt-diagnostics'));

    if (message) entries.push({ key: 'message:' + message, text: message, urgent: false });

    return entries.filter((entry, index) => entries.findIndex((other) => other.key === entry.key) === index);
}

function textOf(root: Node, skip?: (element: Element) => boolean): string {
    const parts: string[] = [];

    const walk = (node: Node) => {
        for (const child of Array.from(node.childNodes)) {
            if (child.nodeType === Node.TEXT_NODE) parts.push(child.textContent ?? '');
            else if (child.nodeType === Node.ELEMENT_NODE && !skip?.(child as Element)) walk(child);
        }
    };

    walk(root);

    return parts
        .join(' ')
        .replace(/\\s+/g, ' ')
        .replace(/\\s+([.,;:!?])/g, '$1')
        .trim();
}`
};
