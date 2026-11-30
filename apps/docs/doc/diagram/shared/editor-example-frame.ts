import { afterRenderEffect, ChangeDetectionStrategy, Component, contentChild, ElementRef, input, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { DiagramRoot } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';

@Component({
    selector: 'editor-example-frame',
    standalone: true,
    imports: [ButtonDirective],
    template: `<section
        #workspace
        class="editor-example"
        [class.editor-example-expanded]="expanded()"
        [class.editor-example-controls-open]="controlsOpen()"
        [attr.role]="expanded() ? 'dialog' : 'region'"
        [attr.aria-modal]="expanded() ? true : null"
        [attr.aria-label]="title()"
        (keydown)="key($event)"
    >
        <header class="editor-example-heading">
            <div>
                <h3>{{ title() }}</h3>
                <p>{{ description() }}</p>
            </div>
            <button class="editor-controls-toggle" pButton severity="secondary" [text]="true" type="button" [attr.aria-expanded]="controlsOpen()" (click)="controlsOpen.set(!controlsOpen())">Controls</button>
            <button
                #expandButton
                pButton
                severity="secondary"
                [text]="true"
                type="button"
                [attr.aria-label]="expanded() ? 'Close expanded workspace' : 'Expand workspace'"
                [attr.title]="expanded() ? 'Close expanded workspace' : 'Expand workspace'"
                (click)="expanded.set(!expanded())"
            >
                @if (expanded()) {
                    <i class="pi pi-times" aria-hidden="true"></i>
                } @else {
                    <i class="pi pi-expand" aria-hidden="true"></i>
                }
            </button>
        </header>
        <ng-content />
    </section>`,
    styles: [
        `
            editor-example-frame {
                border-radius: inherit;
            }
            .editor-example {
                border-radius: inherit;
                --example-surface: var(--p-content-background);
                --example-canvas: light-dark(var(--p-surface-50), var(--p-surface-950));
                --example-border: var(--p-content-border-color);
                --example-muted: var(--p-text-muted-color);
                --example-ink: var(--p-text-color);
                --example-tint: color-mix(in srgb, var(--p-primary-color) 9%, var(--example-surface));
                color: var(--example-ink);
                background: var(--example-surface);
                font-size: 13px;
                line-height: 1.5;
                container-type: inline-size;
            }
            .editor-example .p-button:not(p-diagram-node *) {
                min-block-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.5rem) + 2px);
            }
            .editor-example .example-editor .p-button:not(p-diagram-node *) {
                font-size: var(--p-button-font-size);
                line-height: 1.5;
                padding: var(--p-button-padding-y) var(--p-button-padding-x);
            }
            .editor-example .example-editor .p-diagram-sidebar-toggle {
                block-size: auto;
                inline-size: auto;
            }
            .editor-example-expanded {
                display: flex;
                flex-direction: column;
                position: fixed;
                inset: 16px;
                z-index: 1000;
                overflow: auto;
                border: 1px solid var(--example-border);
                border-radius: 14px;
            }
            .editor-example .editor-controls-toggle {
                display: none;
            }
            .editor-example-heading {
                border-start-start-radius: inherit;
                border-start-end-radius: inherit;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
                padding: 18px 20px;
                background: var(--example-canvas);
            }
            .editor-example-heading > div {
                min-width: 0;
                flex: 1;
            }
            .editor-example-heading > button {
                flex-shrink: 0;
            }
            .editor-example-expanded .editor-example-heading {
                position: sticky;
                top: 0;
                z-index: 20;
                background: var(--example-surface);
            }
            .editor-example-heading h3 {
                font-size: 22px;
                font-weight: 650;
                line-height: 1.3;
                margin: 0 0 4px;
            }
            .editor-example-heading p {
                font-size: 13px;
                margin: 0;
                color: var(--example-muted);
            }
            .editor-example .controls {
                padding: 12px 16px;
                gap: 8px;
                align-items: center;
            }
            .editor-example diagram-demo-control-row.controls {
                align-items: end;
            }
            .editor-example .controls label {
                font-size: 12px;
            }
            .editor-example .lesson {
                font-size: 12px;
                color: var(--example-muted);
                padding: 0 16px 12px;
                max-width: 75ch;
            }
            .editor-example .example-toolbar {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                align-items: center;
                padding: 10px 16px;
            }
            .editor-example .example-toolbar > details[open] {
                flex-basis: 100%;
            }
            .editor-example summary {
                cursor: pointer;
                font-size: 12px;
                padding: 6px 0;
                color: var(--example-muted);
            }
            .editor-example summary:focus-visible {
                outline: 2px solid var(--p-primary-color);
                outline-offset: 3px;
            }
            .editor-example .example-extra-tools {
                display: flex;
                flex-wrap: wrap;
                gap: 12px;
                align-items: center;
                padding: 12px 0 0;
            }
            .editor-example .feedback {
                font-size: 12px;
                background: var(--example-canvas);
                border-top: 1px solid var(--example-border);
                margin: 0;
                padding: 10px 16px;
            }
            .editor-example p-diagram-viewport {
                display: block;
                height: 580px !important;
                min-height: 580px !important;
                background: var(--example-canvas) !important;
                --p-diagram-node-background: var(--example-surface);
            }
            .editor-example .p-diagram-label-text {
                font-size: 13px;
            }
            .editor-example .example-editor {
                --diagram-editor-height: auto;
                --diagram-editor-canvas-height: 580px;
            }
            .editor-example .p-diagram-sidebar-ui[data-collapsed='false'] {
                max-height: 580px;
            }
            .editor-example .p-diagram-sidebar-ui[data-collapsed='true'] {
                margin: 12px;
            }
            .editor-example .p-diagram-node[data-selected='true'] {
                outline: 2px solid var(--p-primary-color);
                outline-offset: 3px;
            }
            .editor-example .example-strip {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                padding: 0 16px 12px;
            }
            .editor-example .example-strip button {
                font-size: 12px;
                gap: 8px;
            }
            .editor-example .example-strip button[aria-pressed='true'] {
                background: var(--example-tint);
            }
            .editor-example .example-strip small {
                color: var(--example-muted);
                font-variant-numeric: tabular-nums;
            }
            @container (max-width:700px) {
                .editor-example .editor-controls-toggle {
                    display: inline-flex;
                }
                .editor-example:not(.editor-example-controls-open) .example-secondary {
                    display: none !important;
                }
                .editor-example-heading p {
                    display: none;
                }
                .editor-example-heading {
                    padding: 12px 16px;
                    gap: 8px;
                }
                .editor-example .controls label:has(> p-select) {
                    flex: 1 1 160px;
                }
                .editor-example .controls p-select {
                    width: 100% !important;
                    max-width: 100%;
                }
                .editor-example .p-diagram-sidebar-ui[data-collapsed='false'] {
                    max-height: 380px;
                }
            }
            @media (min-width: 0px) {
                .editor-example-expanded {
                    display: flex;
                    flex-direction: column;
                    overflow: auto;
                }
                .editor-example-expanded .editor-example-heading,
                .editor-example-expanded .controls,
                .editor-example-expanded .example-strip,
                .editor-example-expanded .feedback {
                    flex-shrink: 0;
                }
                .editor-example-expanded > p-diagram-root,
                .editor-example-expanded p-diagram-er-root {
                    display: flex;
                    flex-direction: column;
                    flex: 1;
                    min-height: 0;
                }
                .editor-example-expanded .example-editor {
                    flex: 1;
                    min-height: 280px !important;
                    --diagram-editor-canvas-height: 0px;
                }
                .editor-example-expanded .example-editor .p-diagram-editor-grid {
                    height: 100%;
                    min-height: 0;
                    grid-template-rows: auto auto auto minmax(0, 1fr) !important;
                }
                .editor-example-expanded .p-diagram-canvas-ui {
                    min-height: 0;
                    height: 100%;
                }
                .editor-example-expanded p-diagram-viewport {
                    height: 100% !important;
                    min-height: 0 !important;
                }
                .editor-example-expanded .p-diagram-sidebar-ui[data-collapsed='false'] {
                    max-height: none;
                }
            }
            @container (max-width: 55rem) {
                .editor-example-expanded .example-editor .p-diagram-editor-grid {
                    grid-template-rows: auto auto auto minmax(280px, 1fr) auto !important;
                }
            }
            @container (max-width: 35rem) {
                .editor-example-expanded .example-editor .p-diagram-editor-grid {
                    grid-template-rows: auto auto auto auto minmax(280px, 1fr) auto !important;
                }
            }
            @media (max-width: 600px) {
                .editor-example-expanded {
                    inset: 0;
                    border-radius: 0;
                }
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    exportAs: 'editorExampleFrame'
})
export class EditorExampleFrame {
    readonly title = input.required<string>();
    readonly description = input.required<string>();
    readonly firstNode = input.required<string>();
    readonly expanded = signal(false);
    readonly controlsOpen = signal(false);
    readonly root = contentChild(DiagramRoot, { descendants: true });
    readonly workspace = viewChild<ElementRef<HTMLElement>>('workspace');
    readonly expandButton = viewChild<ElementRef<HTMLButtonElement>>('expandButton');
    key(event: KeyboardEvent): void {
        if (!this.expanded()) return;

        if (event.key === 'Escape' && !event.defaultPrevented) {
            this.expanded.set(false);
            this.expandButton()?.nativeElement.focus();
            event.preventDefault();

            return;
        }

        if (event.key !== 'Tab') return;

        const el = this.workspace()?.nativeElement;
        const items = [...(el?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,[tabindex="0"]') ?? [])].filter((e) => {
            if (e.tabIndex < 0 || e.matches(':disabled,input[type="hidden"]') || !e.getClientRects().length || e.closest('[hidden],[inert]')) return false;

            const visibility = getComputedStyle(e).visibility;

            if (visibility === 'hidden' || visibility === 'collapse') return false;

            for (let parent = e.parentElement; parent; parent = parent.parentElement) {
                if (parent.matches('details:not([open])') && !parent.querySelector(':scope > summary')?.contains(e)) return false;
            }

            return true;
        });
        const first = items[0],
            last = items.at(-1),
            active = el?.ownerDocument.activeElement;

        if (event.shiftKey && active === first) {
            last?.focus();
            event.preventDefault();
        } else if (!event.shiftKey && active === last) {
            first?.focus();
            event.preventDefault();
        }
    }
    constructor() {
        let framed: DiagramRoot | undefined;
        let wasExpanded: boolean | undefined;

        afterRenderEffect(() => {
            const root = this.root(),
                size = root?.interaction().size,
                expanded = this.expanded();

            if (!root || !size?.width || !size.height) return;

            if (framed === root && wasExpanded === expanded) return;

            const viewport = this.workspace()?.nativeElement.querySelector('p-diagram-viewport');

            if (!viewport || Math.abs(viewport.clientWidth - size.width) > 1 || Math.abs(viewport.clientHeight - size.height) > 1) return;

            framed = root;
            wasExpanded = expanded;
            untracked(() => {
                const selected = root.interaction().selectedIds[0];

                root.session().fit(selected ? [selected] : undefined);

                if (root.interaction().viewport.zoom < 0.9) {
                    root.session().zoomAt(1);
                    root.session().reveal(selected ?? this.firstNode());
                }
            });
        });
    }
}
