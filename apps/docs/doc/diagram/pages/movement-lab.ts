import { MovementLabScrubDoc } from '@/doc/diagram/movement-lab/scrub-and-compare-a-pose-doc';
import { MovementLabGeometryDoc } from '@/doc/diagram/movement-lab/host-coordinates-and-controlled-geometry-doc';
import { MovementLabAnglesDoc } from '@/doc/diagram/movement-lab/angles-and-reference-projection-doc';
import { MovementLabPlaybackDoc } from '@/doc/diagram/movement-lab/finite-playback-and-lifecycle-doc';
import { MovementLabCustomizeDoc } from '@/doc/diagram/movement-lab/copy-and-customize-doc';

/**
 * Page "Movement Lab" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/movement-lab/`.
 */
export const MOVEMENT_LAB_PAGE = {
    id: 'movement-lab',
    label: 'Movement Lab',
    group: 'examples',
    description: 'Explore a seated leg and foot, inspect geometric angles and compare a pinned frame.',
    children: [
        { id: 'movement-lab-scrub-and-compare-a-pose', label: 'Scrub and compare a pose', component: MovementLabScrubDoc },
        { id: 'movement-lab-host-coordinates-and-controlled-geometry', label: 'Host coordinates and controlled geometry', component: MovementLabGeometryDoc },
        { id: 'movement-lab-angles-and-reference-projection', label: 'Angles and reference projection', component: MovementLabAnglesDoc },
        { id: 'movement-lab-finite-playback-and-lifecycle', label: 'Finite playback and lifecycle', component: MovementLabPlaybackDoc },
        { id: 'movement-lab-copy-and-customize', label: 'Copy and customize', component: MovementLabCustomizeDoc }
    ] as { id: string; label: string; component: unknown }[]
};
