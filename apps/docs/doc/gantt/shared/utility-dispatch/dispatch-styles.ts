export const dispatchStyles = `
        .dispatch {
            container: utility-dispatch / inline-size;
            min-inline-size: 0;
        }
        p-gantt-root {
            block-size: auto;
            min-inline-size: 0;
        }
        .dispatch-toolbar,
        .dispatch-actions,
        .dispatch-order-actions,
        .dispatch-editor-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
        }
        .dispatch-toolbar {
            justify-content: space-between;
            padding: 0.75rem 1rem;
        }
        .dispatch-toolbar p,
        .dispatch-orders p,
        .dispatch-editor-order p,
        .dispatch-editor > p {
            margin: 0;
            color: var(--p-text-muted-color);
            font-size: 0.875rem;
        }
        .dispatch-toolbar h3,
        .dispatch-orders h4,
        .dispatch-editor h2 {
            margin: 0;
            font-size: 1rem;
            font-weight: 600;
            line-height: 1.5;
        }
        .dispatch-load-slot {
            block-size: 10.5rem;
            overflow: auto;
        }
        .dispatch-load {
            list-style: none;
            padding: 0;
            margin: 0;
            font-size: 0.875rem;
            font-variant-numeric: tabular-nums;
        }
        .dispatch-bucket {
            display: grid;
            grid-template-columns: minmax(9rem, 1fr) minmax(9rem, 1.25fr) minmax(7rem, 0.75fr) minmax(8rem, auto);
            align-items: center;
            gap: 0.75rem;
            border-block-start: 1px solid var(--p-content-border-color);
            padding: 0.5rem 1rem;
        }
        .dispatch-actions [data-unavailable] {
            opacity: var(--p-disabled-opacity, 0.6);
        }
        .dispatch-order-current {
            background: var(--p-highlight-background);
            border-radius: var(--p-content-border-radius);
        }
        .dispatch-selected {
            background: var(--p-content-hover-background);
        }
        .dispatch-crew,
        .dispatch-measure {
            display: grid;
            gap: 0.25rem;
            min-inline-size: 0;
        }
        .dispatch-crew small {
            color: var(--p-text-muted-color);
        }
        .dispatch-track {
            position: relative;
            block-size: 0.5rem;
            border-radius: var(--p-content-border-radius);
            background: light-dark(var(--p-surface-200), var(--p-surface-700));
            color: var(--p-primary-color);
        }
        .dispatch-demand {
            display: block;
            block-size: 100%;
            border-radius: inherit;
            background: currentColor;
        }
        .dispatch-limit {
            position: absolute;
            inset-block: -0.125rem;
            border-inline-start: 2px solid var(--p-text-color);
        }
        .dispatch-overload {
            color: light-dark(var(--p-red-700), var(--p-red-300));
        }
        .dispatch-state {
            font-weight: 500;
        }
        .dispatch-orders {
            display: grid;
            gap: 0.25rem;
            max-block-size: min(24rem, calc(100dvh - 5rem));
            overflow: auto;
        }
        .dispatch-feedback {
            margin: 0;
            padding: 0.5rem 1rem;
            color: var(--p-text-color);
            font-size: 0.875rem;
        }
        .p-gantt-workspace.dispatch-workspace {
            min-block-size: 0;
            block-size: 20rem;
            flex: none;
            border-block-start: 1px solid var(--p-content-border-color);
        }
        :host ::ng-deep .dispatch-workspace .p-gantt-taskbar,
        :host ::ng-deep .dispatch-workspace .p-gantt-taskbar > [data-edge] {
            cursor: pointer;
            touch-action: auto;
        }
        :host ::ng-deep .dispatch-workspace .dispatch-tooltips-dismissed .p-gantt-tooltip,
        :host ::ng-deep .dispatch-workspace .p-gantt-taskbar:not(:hover, :focus-visible) + .p-gantt-tooltip {
            display: none;
        }
        .dispatch-editor {
            display: grid;
            align-content: start;
            gap: 0.75rem;
            min-inline-size: 0;
        }
        .dispatch-editor-choice {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr);
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
            justify-items: start;
        }
        .dispatch-editor-actions {
            margin-inline-start: auto;
            justify-content: end;
        }
        .dispatch-editor .dispatch-editor-notice {
            color: light-dark(var(--p-red-700), var(--p-red-300));
        }
        .dispatch-editor-notice {
            block-size: 2.5rem;
            overflow: auto;
        }
        @container utility-dispatch (width < 36rem) {
            .dispatch-load-slot {
                block-size: 19rem;
            }
            .dispatch-bucket {
                grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                gap: 0.25rem 0.75rem;
            }
            .dispatch-bucket > gantt-demo-action {
                justify-self: start;
            }
        }
    `;
