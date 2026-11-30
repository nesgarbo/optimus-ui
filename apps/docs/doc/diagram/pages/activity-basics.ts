import { ActivityBasicsUsageDoc } from '@/doc/diagram/activity-basics/usage-doc';
import { ActivityBasicsSmallActivityDoc } from '@/doc/diagram/activity-basics/small-activity-doc';
import { ActivityBasicsPinsAndObjectsDoc } from '@/doc/diagram/activity-basics/pins-and-objects-doc';
import { ActivityBasicsDecisionFlowsDoc } from '@/doc/diagram/activity-basics/decision-flows-doc';
import { ActivityBasicsControlProfilesDoc } from '@/doc/diagram/activity-basics/control-profiles-doc';
import { ActivityBasicsReferenceDoc } from '@/doc/diagram/activity-basics/reference-doc';

/**
 * Page "Activity Basics" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/activity-basics/`.
 */
export const ACTIVITY_BASICS_PAGE = {
    id: 'activity-basics',
    label: 'Activity Basics',
    group: 'notations',
    description: 'Author readable actions, control/object flows, ordered pins and guarded decisions.',
    children: [
        { id: 'activity-basics-usage', label: 'Usage', component: ActivityBasicsUsageDoc },
        { id: 'activity-basics-small-activity', label: 'Start with a small Activity', component: ActivityBasicsSmallActivityDoc },
        { id: 'activity-basics-pins-and-objects', label: 'Connect objects through ordered pins', component: ActivityBasicsPinsAndObjectsDoc },
        { id: 'activity-basics-decision-flows', label: 'Author a guarded decision', component: ActivityBasicsDecisionFlowsDoc },
        { id: 'activity-basics-control-profiles', label: 'Control profiles and incomplete authoring', component: ActivityBasicsControlProfilesDoc },
        { id: 'activity-basics-reference', label: 'Core data and editing reference', component: ActivityBasicsReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
