import { ContentUsageDoc } from '@/doc/diagram/content/usage-doc';
import { ContentDefaultAndTypeSpecificTemplatesDoc } from '@/doc/diagram/content/default-and-type-specific-templates-doc';
import { ContentEditSavedFieldsDoc } from '@/doc/diagram/content/edit-saved-fields-doc';
import { ContentComponentBackedNodesDoc } from '@/doc/diagram/content/component-backed-nodes-doc';
import { ContentSizingCenteringAndClippingDoc } from '@/doc/diagram/content/sizing-centering-and-clipping-doc';
import { ContentControlsAndLifetimeDoc } from '@/doc/diagram/content/controls-and-lifetime-doc';

/**
 * Page "Content" of the Diagram docs (nodes). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/content/`.
 */
export const CONTENT_PAGE = {
    id: 'content',
    label: 'Content',
    group: 'nodes',
    description: 'Render template or component node content, edit saved fields, and keep local drafts separate from diagram history.',
    children: [
        { id: 'content-usage', label: 'Usage', component: ContentUsageDoc },
        { id: 'content-default-and-type-specific-templates', label: 'Default and type-specific templates', component: ContentDefaultAndTypeSpecificTemplatesDoc },
        { id: 'content-edit-saved-fields', label: 'Edit saved fields', component: ContentEditSavedFieldsDoc },
        { id: 'content-component-backed-nodes', label: 'Component-backed nodes', component: ContentComponentBackedNodesDoc },
        { id: 'content-sizing-centering-and-clipping', label: 'Sizing, centering and clipping', component: ContentSizingCenteringAndClippingDoc },
        { id: 'content-controls-and-lifetime', label: 'Controls and lifetime', component: ContentControlsAndLifetimeDoc }
    ] as { id: string; label: string; component: unknown }[]
};
