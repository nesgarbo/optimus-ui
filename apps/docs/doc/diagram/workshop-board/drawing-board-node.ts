import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { DIAGRAM_NODE_CONTEXT, DiagramModule } from '@openng/optimus-ui/diagram';
@Component({
    selector: 'drawing-board-node',
    imports: [DiagramModule],
    template: `
        @if (!node().container) {
            <div
                class="drawing-ink"
                [attr.data-ink]="node().data?.['ink'] ?? 'neutral'"
                [attr.data-fill]="node().data?.['fill'] ?? 'none'"
                [attr.data-weight]="node().data?.['weight'] ?? 2"
                [attr.data-kind]="node().type"
                [style.font-size.px]="node().data?.['fontSize'] ?? 18"
            >
                @if (editing()) {
                    <textarea #field pDiagramField="title" aria-label="Edit drawing text" maxlength="500" spellcheck="false" (pointerdown)="$event.stopPropagation()" (dblclick)="$event.stopPropagation()" (blur)="finished.emit()"></textarea>
                } @else {
                    <span>{{ node().data?.['title'] }}</span>
                }
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'drawing-board-node' }
})
export class DrawingBoardNode {
    readonly node = inject(DIAGRAM_NODE_CONTEXT).node;
    readonly editing = input(false);
    readonly finished = output();
    private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');
    constructor() {
        afterRenderEffect(() => {
            const field = this.field()?.nativeElement;
            if (field) {
                field.focus();
                field.select();
            }
        });
    }
}
