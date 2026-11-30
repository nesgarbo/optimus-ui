import { WorkshopBoardPlanABetterFirstDayDoc } from '@/doc/diagram/workshop-board/plan-a-better-first-day-doc';
import { WorkshopBoardDrawingAndEditingDoc } from '@/doc/diagram/workshop-board/drawing-and-editing-doc';
import { WorkshopBoardAdaptTheExampleDoc } from '@/doc/diagram/workshop-board/adapt-the-example-doc';

/**
 * Page "Workshop Board" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/workshop-board/`.
 */
export const WORKSHOP_BOARD_PAGE = {
    id: 'workshop-board',
    label: 'Workshop Board',
    group: 'examples',
    description: 'Turn observations into ideas with a drawing board, editable notes and selection arrangement controls.',
    children: [
        { id: 'workshop-board-plan-a-better-first-day', label: 'Plan a better first day', component: WorkshopBoardPlanABetterFirstDayDoc },
        { id: 'workshop-board-drawing-and-editing', label: 'Drawing and editing', component: WorkshopBoardDrawingAndEditingDoc },
        { id: 'workshop-board-adapt-the-example', label: 'Adapt the example', component: WorkshopBoardAdaptTheExampleDoc }
    ] as { id: string; label: string; component: unknown }[]
};
