import { ParcelSorterRouteASampleBatchDoc } from '@/doc/diagram/parcel-sorter/route-a-sample-batch-doc';
import { ParcelSorterAuthoredSceneAndHostStateDoc } from '@/doc/diagram/parcel-sorter/authored-scene-and-host-state-doc';
import { ParcelSorterClockPauseAndReducedMotionDoc } from '@/doc/diagram/parcel-sorter/clock-pause-and-reduced-motion-doc';
import { ParcelSorterKeyboardAndDependenciesDoc } from '@/doc/diagram/parcel-sorter/keyboard-and-dependencies-doc';
import { ParcelSorterCustomizeAndLimitsDoc } from '@/doc/diagram/parcel-sorter/customize-and-limits-doc';

/**
 * Page "Parcel Sorter" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/parcel-sorter/`.
 */
export const PARCEL_SORTER_PAGE = {
    id: 'parcel-sorter',
    label: 'Parcel Sorter',
    group: 'examples',
    description: 'Route a finite sample batch through physical diverters and recover blocked collection bays.',
    children: [
        { id: 'parcel-sorter-route-a-sample-batch', label: 'Route a sample batch', component: ParcelSorterRouteASampleBatchDoc },
        { id: 'parcel-sorter-authored-scene-and-host-state', label: 'Authored scene and host state', component: ParcelSorterAuthoredSceneAndHostStateDoc },
        { id: 'parcel-sorter-clock-pause-and-reduced-motion', label: 'Clock, Pause and reduced motion', component: ParcelSorterClockPauseAndReducedMotionDoc },
        { id: 'parcel-sorter-keyboard-and-dependencies', label: 'Keyboard and dependencies', component: ParcelSorterKeyboardAndDependenciesDoc },
        { id: 'parcel-sorter-customize-and-limits', label: 'Customize and limits', component: ParcelSorterCustomizeAndLimitsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
