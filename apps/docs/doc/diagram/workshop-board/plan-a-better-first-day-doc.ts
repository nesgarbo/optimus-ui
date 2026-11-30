import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DrawingBoardDemo } from '@/doc/diagram/workshop-board/drawing-board-demo';
import { DRAWING_BOARD_CONFIG } from '@/doc/diagram/workshop-board/drawing-board-config';
import { workshopDocument } from '@/doc/diagram/workshop-board/fixture';

@Component({
    selector: 'diagram-workshop-board-plan-a-better-first-day-doc',
    imports: [AppCode, AppDocSectionText, DrawingBoardDemo],
    template: `
        <app-docsectiontext>
            <p>This fictional onboarding workshop starts with two observations, two ideas and a small experiment. Draw another possibility, edit a note or reorganize the board. All changes stay in this mounted example.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <drawing-board-demo />
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><b>1.</b> Use <b>Observations</b>, <b>Ideas</b> and <b>Next step</b> to move around the board at a readable scale. <b>Fit drawing</b> shows the complete scene.</p>
            <p><b>2.</b> Choose the note or text tool and drag on the canvas. The new object opens for editing at once. Double-click an existing object to edit its text.</p>
            <p><b>3.</b> The <b>Style</b> controls change the color or text size of the selection; shapes also support fill and stroke. With nothing selected they set the style of the next object, and <b>Add</b> inserts it without dragging.</p>
            <p><b>4.</b> Choose <b>Select notes</b> in the arrangement toolbar, or Shift-click objects yourself. Try <b>Align row</b>, <b>Align column</b> and <b>Space evenly</b>, then Undo.</p>
            <p><b>5.</b> Choose <b>Group</b> to move selected objects together. Select the group and choose <b>Ungroup</b> to keep its objects and remove the group.</p>
            <p>
                <b>To front</b> and <b>To back</b> change the stacking order. The arrangement buttons follow the availability checks of Diagram: alignment needs two independent nodes and spacing needs three. Groups use real container ownership, so
                moving a group moves its children.
            </p>
        </app-docsectiontext>
    `,
    providers: [
        {
            provide: DRAWING_BOARD_CONFIG,
            useValue: {
                title: 'A better first day',
                description: 'An onboarding workshop · Fictional sample',
                model: workshopDocument,
                firstNodeId: 'observation',
                arrange: true,
                exportFilename: 'workshop-board',
                sections: [
                    { id: 'observation', label: 'Observations' },
                    { id: 'idea-a', label: 'Ideas' },
                    { id: 'experiment', label: 'Next step' }
                ]
            }
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorkshopBoardPlanABetterFirstDayDoc {}
