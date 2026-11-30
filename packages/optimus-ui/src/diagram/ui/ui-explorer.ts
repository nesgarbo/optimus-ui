import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, effect, ElementRef, inject, Injector, input, signal, untracked, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import type { DiagramSemanticEntry } from '@openng/optimus-ui/types/diagram';
import { queryDiagramSemanticPage } from '../core/semantic-query';
import type { DiagramViewport } from '../diagram-viewport';
import { DiagramContextPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { fillDiagramText } from './ui-text';

/** Results per page of the explorer. */
const EXPLORER_PAGE_SIZE = 20 as const;

/**
 * UI-neutral explorer state: the search text, the result page and the actions on a result. The model and the session stay the only graph
 * authorities: results are record summaries, never mounted node views, and a result is checked against the current model before it is acted on.
 */
@Directive({ standalone: true })
export abstract class DiagramExplorerModel extends DiagramContextPart {
    readonly search = signal('');
    readonly offset = signal(0);
    readonly feedback = signal('');
    readonly pageSize = EXPLORER_PAGE_SIZE;
    /** The results of the current page, from the saved records; availability follows the live geometry. */
    readonly result = computed(() => {
        this.diagram.scene();
        this.diagram.geometryVersion();

        const session = this.diagram.session();
        const page = queryDiagramSemanticPage(this.diagram.model(), this.diagram.interaction().pageId, {
            search: this.search(),
            offset: this.offset(),
            limit: EXPLORER_PAGE_SIZE,
            isVisible: (id) => session.geometry.isVisible(id),
            text: this.diagram.wording()
        });

        return { entries: [...page.entries], pageName: page.pageName, total: page.total, matching: page.matching, offset: page.offset };
    });
    readonly selected = computed(() => this.diagram.interaction().selectedIds);

    setSearch(value: string): void {
        this.search.set(value);
        this.offset.set(0);
        this.feedback.set('');
    }

    next(): void {
        const result = this.result();

        if (result.offset + EXPLORER_PAGE_SIZE < result.matching) this.offset.set(result.offset + EXPLORER_PAGE_SIZE);

        this.feedback.set('');
    }

    previous(): void {
        this.offset.set(Math.max(0, this.result().offset - EXPLORER_PAGE_SIZE));
        this.feedback.set('');
    }

    /** Selects a result and keeps the view. False when the result changed or is unavailable. */
    select(entry: DiagramSemanticEntry): boolean {
        if (!this.current(entry)) return false;

        this.diagram.session().select([entry.id]);
        this.feedback.set(fillDiagramText(this.t().explorerSelected, { name: entry.name }));

        return true;
    }

    /** Selects, focuses and recenters on a result without changing the zoom. False when the result changed or is unavailable. */
    reveal(entry: DiagramSemanticEntry): boolean {
        if (!this.current(entry)) return false;

        const session = this.diagram.session();

        session.select([entry.id]);
        session.focus(entry.id);

        if (!session.reveal(entry.id)) {
            this.feedback.set(fillDiagramText(this.t().explorerUnavailable, { name: entry.name, reason: this.diagram.wording().cannotReveal }));

            return false;
        }

        this.feedback.set(fillDiagramText(this.t().explorerRevealed, { name: entry.name }));

        return true;
    }

    /** The row is checked against the saved records again: it may have been edited, hidden or collapsed since it was listed. */
    private current(entry: DiagramSemanticEntry): boolean {
        const page = queryDiagramSemanticPage(this.diagram.model(), this.diagram.interaction().pageId, {
            search: entry.id,
            limit: 50,
            isVisible: (id) => this.diagram.session().geometry.isVisible(id),
            text: this.diagram.wording()
        });
        const fresh = page.entries.find((e) => e.id === entry.id && e.kind === entry.kind);

        if (!fresh || fresh.name !== entry.name || fresh.available !== entry.available) {
            this.feedback.set(this.t().explorerChanged);

            return false;
        }

        if (!fresh.available) {
            this.feedback.set(fillDiagramText(this.t().explorerUnavailable, { name: fresh.name, reason: fresh.unavailableReason ?? this.diagram.wording().unavailableInView }));

            return false;
        }

        return true;
    }
}

/**
 * Keeps the keyboard where the user was while results change: when the focused result disappears (paging, a new search, an edit), the
 * focus moves to the first remaining `data-explorer-item` action, or to the `data-explorer-search` field.
 */
@Directive({
    // eslint-disable-next-line @angular-eslint/directive-selector
    selector: '[pDiagramExplorerFocus]',
    standalone: true
})
export class DiagramExplorerFocus {
    readonly pDiagramExplorerFocus = input.required<DiagramExplorerModel>();

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly injector = inject(Injector);
    private hadFocus = false;
    private first = true;

    constructor() {
        const onFocus = () => (this.hadFocus = true);
        const onBlur = (event: FocusEvent) => {
            if (!event.relatedTarget) return;

            this.hadFocus = this.host.contains(event.relatedTarget as Node);
        };

        this.host.addEventListener('focusin', onFocus);
        this.host.addEventListener('focusout', onBlur);
        inject(DestroyRef).onDestroy(() => {
            this.host.removeEventListener('focusin', onFocus);
            this.host.removeEventListener('focusout', onBlur);
        });

        effect(() => {
            this.pDiagramExplorerFocus().result();

            if (this.first) {
                this.first = false;

                return;
            }

            untracked(() => afterNextRender({ read: () => this.restore() }, { injector: this.injector }));
        });
    }

    private restore(): void {
        const active = this.host.ownerDocument.activeElement;

        if (!this.hadFocus || (active && active !== this.host.ownerDocument.body && this.host.contains(active))) return;

        const target = this.host.querySelector<HTMLElement>('[data-explorer-item] button:not(:disabled)') ?? this.host.querySelector<HTMLElement>('[data-explorer-search]');

        target?.focus({ preventScroll: true });
    }
}

/**
 * A searchable companion of the canvas: it lists the records of the current page in batches of 20, selects a result, or reveals and focuses it.
 * Results are record summaries, never mounted rich node views, so offscreen items are found before their views exist. Pass the viewport as `canvas`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-explorer-ui',
    exportAs: 'pDiagramExplorerUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, InputText, Message, DiagramExplorerFocus],
    template: `
        <section class="p-diagram-explorer" [attr.aria-label]="t().explorer" [pDiagramExplorerFocus]="this">
            <input pInputText class="p-inputtext-sm p-diagram-explorer-search" data-explorer-search type="search" [attr.aria-label]="t().searchPage" [placeholder]="t().searchPage" [ngModel]="search()" (ngModelChange)="setSearch($event)" />
            @let page = result();
            <div class="p-diagram-explorer-summary" role="status" aria-live="polite">{{ page.matching }} / {{ page.total }} · {{ page.pageName }}</div>
            <ol class="p-diagram-explorer-list" [attr.aria-label]="t().explorerResults">
                @for (entry of page.entries; track entry.kind + ':' + entry.id) {
                    <li class="p-diagram-explorer-item" data-explorer-item [attr.data-selected]="selected().includes(entry.id) ? '' : null" [attr.data-unavailable]="entry.available ? null : ''">
                        <div class="p-diagram-explorer-text">
                            <strong class="p-diagram-explorer-name">{{ entry.name }}</strong>
                            <span class="p-diagram-explorer-meta">{{ entry.kind }} · {{ entry.context }}</span>
                            <span class="p-diagram-explorer-meta">{{ entry.relationship }}</span>
                            @if (!entry.available) {
                                <span class="p-diagram-explorer-reason">{{ entry.unavailableReason }}</span>
                            }
                        </div>
                        <div class="p-diagram-explorer-actions">
                            <p-button size="small" severity="secondary" [outlined]="true" [label]="t().select" [ariaLabel]="fill(t().selectResult, { name: entry.name })" [disabled]="!entry.available" (onClick)="select(entry)" />
                            <p-button size="small" [label]="t().reveal" [ariaLabel]="fill(t().revealResult, { name: entry.name })" [disabled]="!entry.available" (onClick)="revealAndFocus(entry)" />
                        </div>
                    </li>
                } @empty {
                    <li class="p-diagram-explorer-empty">{{ fill(t().explorerEmpty, { query: search() }) }}</li>
                }
            </ol>
            <div class="p-diagram-explorer-pager">
                <p-button icon="pi pi-angle-left" size="small" severity="secondary" [text]="true" [ariaLabel]="t().previousPage" [disabled]="page.offset === 0" (onClick)="previous()" />
                <span>{{ page.matching ? fill(t().paginationRange, { start: page.offset + 1, end: page.offset + page.entries.length, total: page.matching }) : '' }}</span>
                <p-button icon="pi pi-angle-right" size="small" severity="secondary" [text]="true" [ariaLabel]="t().nextPage" [disabled]="page.offset + pageSize >= page.matching" (onClick)="next()" />
            </div>
            <div role="status" aria-live="polite">
                @if (feedback()) {
                    <p-message size="small" variant="simple" severity="secondary" [text]="feedback()" />
                }
            </div>
        </section>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-explorer-ui', 'data-scope': 'diagramui', 'data-part': 'explorer' }
})
export class DiagramExplorerUI extends DiagramExplorerModel {
    /** The viewport the explorer reveals in; it receives the keyboard focus after a reveal. */
    readonly canvas = input.required<DiagramViewport>();

    /** Reveals a result, then gives the canvas the keyboard focus. */
    revealAndFocus(entry: DiagramSemanticEntry): void {
        if (this.reveal(entry)) this.canvas().focus();
    }
}
