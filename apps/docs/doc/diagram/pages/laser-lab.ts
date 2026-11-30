import { LaserLabTurnMirrorDoc } from '@/doc/diagram/laser-lab/turn-a-mirror-follow-the-light-doc';
import { LaserLabSuppliesDoc } from '@/doc/diagram/laser-lab/what-diagram-supplies-doc';
import { LaserLabStateDoc } from '@/doc/diagram/laser-lab/keep-four-kinds-of-state-separate-doc';
import { LaserLabAdaptDoc } from '@/doc/diagram/laser-lab/adapt-the-example-doc';

/**
 * Page "Laser Lab" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/laser-lab/`.
 */
export const LASER_LAB_PAGE = {
    id: 'laser-lab',
    label: 'Laser Lab',
    group: 'examples',
    description: 'Rotate real Diagram mirrors to guide a beam through three original puzzles.',
    children: [
        { id: 'laser-lab-turn-a-mirror-follow-the-light', label: 'Turn a mirror, follow the light', component: LaserLabTurnMirrorDoc },
        { id: 'laser-lab-what-diagram-supplies', label: 'What Diagram supplies', component: LaserLabSuppliesDoc },
        { id: 'laser-lab-keep-four-kinds-of-state-separate', label: 'Keep four kinds of state separate', component: LaserLabStateDoc },
        { id: 'laser-lab-adapt-the-example', label: 'Adapt the example', component: LaserLabAdaptDoc }
    ] as { id: string; label: string; component: unknown }[]
};
