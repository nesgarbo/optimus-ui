import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, input, linkedSignal } from '@angular/core';
import type { GanttImportCandidate } from '@openng/optimus-ui/gantt';
import { Paginator, type PaginatorPassThrough } from '@openng/optimus-ui/paginator';

const disabledPageButton = ':disabled, .p-disabled';

@Component({
    selector: 'gantt-demo-identity-mappings',
    imports: [Paginator],
    standalone: true,
    template: \`<fieldset class="grid min-w-0 gap-3 border-0 p-0">
        <legend class="mb-3 font-semibold">{{ label() }} · {{ mappings().length }}</legend>
        @if (mappings().length > pageSize) {
            <p-paginator
                role="navigation"
                [attr.aria-label]="label() + ' pages'"
                [first]="first()"
                [rows]="pageSize"
                [totalRecords]="mappings().length"
                [showPageLinks]="false"
                [showJumpToPageInput]="true"
                [showCurrentPageReport]="true"
                currentPageReportTemplate="{first}–{last} of {totalRecords}"
                [pt]="paginatorOptions"
                (onPageChange)="first.set($event.first ?? 0); tableViewport.scrollTop = 0"
                (click)="retainPagerFocus($event)"
            />
        }
        <div #tableViewport class="max-h-64 min-w-0 overflow-auto" tabindex="0" role="region" [attr.aria-label]="label()">
            <table class="w-full min-w-max border-collapse text-start text-sm [&_th]:p-3 [&_th]:text-start [&_th]:whitespace-nowrap [&_td]:p-3 [&_td]:whitespace-nowrap [&_tr]:border-b [&_tr]:border-surface-200 dark:[&_tr]:border-surface-700">
                <thead>
                    <tr>
                        <th scope="col">Entity</th>
                        <th scope="col">External type</th>
                        <th scope="col">External identity</th>
                        <th scope="col">Local identity</th>
                    </tr>
                </thead>
                <tbody>
                    @for (mapping of page(); track mapping) {
                        <tr>
                            <td>{{ mapping.entity }}</td>
                            <td>{{ mapping.externalId.kind }}</td>
                            <td>{{ mapping.externalId.value }}</td>
                            <td>{{ mapping.localId }}</td>
                        </tr>
                    }
                </tbody>
            </table>
        </div>
    </fieldset>\`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'block min-w-0' }
})
export class GanttDemoIdentityMappings {
    readonly mappings = input.required<GanttImportCandidate['idMap']>();
    readonly label = input('Identity mappings');
    private readonly injector = inject(Injector);
    protected readonly pageSize = 10;
    protected readonly first = linkedSignal({ source: this.mappings, computation: () => 0 });
    protected readonly page = computed(() => this.mappings().slice(this.first(), this.first() + this.pageSize));
    protected readonly paginatorOptions: PaginatorPassThrough = {
        current: { 'aria-live': 'polite', class: 'max-sm:basis-full max-sm:text-center' },
        pcJumpToPageInput: { pcInputText: { root: { 'aria-label': 'Go to mapping page', title: 'Go to mapping page', style: { maxWidth: '5.25rem' } } } }
    };

    protected retainPagerFocus(event: MouseEvent): void {
        const { currentTarget: pager, target: button, detail } = event;

        if (detail !== 0 || !(pager instanceof HTMLElement) || !(button instanceof HTMLButtonElement) || button.matches(disabledPageButton)) return;

        const document = button.ownerDocument;

        if (document.activeElement !== button) return;

        afterNextRender(
            () => {
                const focused = document.activeElement;

                if (!button.isConnected || !button.matches(disabledPageButton) || (focused !== button && !(button.disabled && focused === document.body))) return;

                pager.querySelector<HTMLInputElement>('input[role="spinbutton"]:enabled')?.focus();
            },
            { injector: this.injector }
        );
    }
}`
};
