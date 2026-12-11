import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, ViewEncapsulation } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { ganttExampleCards } from './gallery-data';
import { ganttExamplesGalleryStyles } from './gallery-styles';

const allExamples = 'All examples';

/** The Gantt examples gallery: a searchable, filterable grid of example cards with a static preview of each plan. */
@Component({
    selector: 'gantt-examples-page',
    standalone: true,
    imports: [RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'chart-examples-page' },
    template: `
        <header class="examples-header">
            <h1>Gantt examples</h1>
            <p>Explore scheduling scenarios and complete Gantt workflows. Open any example to try it and copy its Angular source.</p>
        </header>
        <section class="examples-controls" aria-label="Filter Gantt examples">
            <div class="examples-toolbar">
                <label class="examples-search">
                    <svg data-p-icon="search" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-search">
                        <path
                            d="M8.76953 1.25C12.9226 1.25 16.2898 4.61656 16.29 8.76953C16.29 10.576 15.6515 12.2326 14.5898 13.5293L18.5303 17.4697C18.823 17.7626 18.8231 18.2374 18.5303 18.5303C18.2374 18.8231 17.7626 18.823 17.4697 18.5303L13.5293 14.5898C12.2326 15.6515 10.576 16.29 8.76953 16.29C4.61656 16.2898 1.25 12.9226 1.25 8.76953C1.25025 4.61672 4.61672 1.25025 8.76953 1.25ZM8.76953 2.75C5.44515 2.75025 2.75025 5.44514 2.75 8.76953C2.75 12.0941 5.44499 14.7898 8.76953 14.79C12.0943 14.79 14.79 12.0943 14.79 8.76953C14.7898 5.445 12.0941 2.75 8.76953 2.75Z"
                            fill="currentColor"
                        ></path>
                    </svg>
                    <input #searchInput type="search" aria-label="Search Gantt examples" placeholder="Search examples" [value]="query()" (input)="query.set(searchInput.value)" />
                </label>
                <span role="status" class="examples-count">{{ filteredExamples().length }} {{ filteredExamples().length === 1 ? 'example' : 'examples' }}</span>
            </div>
            <div role="group" aria-label="Example category" class="examples-filters">
                @for (category of categories; track category.name) {
                    <button type="button" [class.selected]="selectedCategory() === category.name" [attr.aria-pressed]="selectedCategory() === category.name" (click)="selectedCategory.set(category.name)">
                        {{ category.name }} <span class="filter-count">{{ category.count }}</span>
                    </button>
                }
            </div>
        </section>
        <ul class="examples-grid" aria-label="Gantt examples">
            @for (example of filteredExamples(); track example.id) {
                <li [id]="example.id">
                    <a class="example-card" [routerLink]="['/gantt/examples', example.id]" [attr.data-example]="example.id">
                        <div class="example-preview" aria-hidden="true" [innerHTML]="previews[example.id]"></div>
                        <div class="example-details">
                            <span class="example-type">{{ example.category }}</span>
                            <h2>
                                {{ example.title }}
                                <svg data-p-icon="arrow-up-right" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-arrow-up-right">
                                    <path
                                        d="M14.9502 4.2998C14.9948 4.29983 15.0386 4.30402 15.0811 4.31152C15.0869 4.31255 15.0928 4.31328 15.0986 4.31445C15.114 4.31755 15.1285 4.3241 15.1436 4.32812C15.1748 4.33647 15.2061 4.34496 15.2363 4.35742C15.2865 4.37819 15.3339 4.40393 15.3779 4.43457C15.4138 4.45958 15.4484 4.48752 15.4805 4.51953C15.5116 4.55073 15.538 4.58523 15.5625 4.62012C15.5663 4.62559 15.5715 4.63016 15.5752 4.63574C15.625 4.71074 15.6578 4.79315 15.6777 4.87793C15.6794 4.88484 15.6822 4.89146 15.6836 4.89844C15.6849 4.90495 15.6863 4.91143 15.6875 4.91797C15.6951 4.96082 15.7002 5.00477 15.7002 5.0498V13.54C15.7001 13.954 15.3641 14.2898 14.9502 14.29C14.5361 14.29 14.2003 13.9541 14.2002 13.54V6.86035L5.58013 15.4805C5.28729 15.7731 4.81244 15.7731 4.51959 15.4805C4.22683 15.1876 4.22691 14.7128 4.51959 14.4199L13.1397 5.7998H6.46001C6.0458 5.7998 5.71002 5.46402 5.71002 5.0498C5.71015 4.6357 6.04588 4.2998 6.46001 4.2998H14.9502Z"
                                        fill="currentColor"
                                    ></path>
                                </svg>
                            </h2>
                            <p>{{ example.description }}</p>
                        </div>
                    </a>
                </li>
            } @empty {
                <li class="examples-empty">
                    <h2>No matching examples</h2>
                    <button type="button" (click)="clear()">Clear filters</button>
                </li>
            }
        </ul>
    `,
    styles: ganttExamplesGalleryStyles
})
export class GanttExamplesPage {
    private readonly sanitizer = inject(DomSanitizer);
    private readonly document = inject(DOCUMENT);
    private readonly fragment = inject(ActivatedRoute).snapshot.fragment;

    readonly query = signal('');
    readonly selectedCategory = signal(allExamples);
    readonly categories = [allExamples, ...new Set(ganttExampleCards.map(({ category }) => category))].map((name) => ({
        name,
        count: name === allExamples ? ganttExampleCards.length : ganttExampleCards.filter(({ category }) => category === name).length
    }));
    readonly previews: Record<string, SafeHtml> = Object.fromEntries(ganttExampleCards.map(({ id, preview }) => [id, this.sanitizer.bypassSecurityTrustHtml(preview)]));
    readonly filteredExamples = computed(() => {
        const query = this.query().trim().toLocaleLowerCase();
        const category = this.selectedCategory();

        return ganttExampleCards.filter((card) => (category === allExamples || category === card.category) && `${card.title} ${card.category} ${card.description}`.toLocaleLowerCase().includes(query));
    });

    constructor() {
        const fragment = this.fragment;
        const view = this.document.defaultView;

        if (!fragment || !view || !ganttExampleCards.some(({ id }) => id === fragment)) return;

        const reveal = () => view.requestAnimationFrame(() => this.document.getElementById(fragment)?.scrollIntoView({ behavior: 'instant' }));

        if (this.document.readyState === 'complete') reveal();
        else {
            view.addEventListener('load', reveal, { once: true });
            inject(DestroyRef).onDestroy(() => view.removeEventListener('load', reveal));
        }
    }

    clear(): void {
        this.query.set('');
        this.selectedCategory.set(allExamples);
    }
}
