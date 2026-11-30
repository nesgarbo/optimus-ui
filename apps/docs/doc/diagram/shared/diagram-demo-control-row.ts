import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/** A wrapping row of labelled controls above a diagram demo. */
@Component({
    selector: 'diagram-demo-control-row',
    standalone: true,
    template: '<ng-content />',
    styles: [
        `
            diagram-demo-control-row.diagram-demo-control-row {
                display: flex;
                flex-wrap: wrap;
                align-items: end;
                gap: 0.75rem;
                min-width: 0;
                max-width: 100%;
                --diagram-demo-control-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.375rem) + 2px);
            }
            .diagram-demo-control-row > :is(label, .actions, .primary-controls, .secondary-controls) {
                min-width: 0;
                max-width: 100%;
            }
            .diagram-demo-control-row > label {
                gap: 0.375rem;
            }
            .diagram-demo-control-row > label:has(> p-toggleswitch) {
                display: inline-flex;
                flex-direction: row;
                align-items: center;
                align-self: end;
                gap: 0.5rem;
                min-block-size: var(--diagram-demo-control-size);
                cursor: pointer;
            }
            .diagram-demo-control-row > label > p-toggleswitch {
                flex-shrink: 0;
            }
            .diagram-demo-control-row > button,
            .diagram-demo-control-row > .actions > button {
                max-inline-size: 100%;
                white-space: normal;
                text-align: start;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'diagram-demo-control-row' }
})
export class DiagramDemoControlRow {}
