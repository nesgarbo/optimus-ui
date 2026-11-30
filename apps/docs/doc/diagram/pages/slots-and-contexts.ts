import { SlotsAndContextsDiagnosticAndPaletteFeedbackDoc } from '@/doc/diagram/slots-and-contexts/diagnostic-and-palette-feedback-doc';
import { SlotsAndContextsEditorPartProjectionDoc } from '@/doc/diagram/slots-and-contexts/editor-part-projection-doc';
import { SlotsAndContextsInjectionScopesDoc } from '@/doc/diagram/slots-and-contexts/injection-scopes-doc';
import { SlotsAndContextsNodeDefinitionsDoc } from '@/doc/diagram/slots-and-contexts/node-definitions-doc';
import { SlotsAndContextsOverlayEnvelopesDoc } from '@/doc/diagram/slots-and-contexts/overlay-envelopes-doc';
import { SlotsAndContextsPortsDefinitionsDoc } from '@/doc/diagram/slots-and-contexts/ports-definitions-doc';
import { SlotsAndContextsUsageDoc } from '@/doc/diagram/slots-and-contexts/usage-doc';

/**
 * Page "Slots and contexts" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/slots-and-contexts/`.
 */
export const SLOTS_AND_CONTEXTS_PAGE = {
    id: 'slots-and-contexts',
    label: 'Slots and contexts',
    group: 'reference',
    description: 'Root, node and part injection, template envelopes and editor part projection.',
    children: [
        { id: 'slots-and-contexts-usage', label: 'Usage', component: SlotsAndContextsUsageDoc },
        { id: 'slots-and-contexts-injection-scopes', label: 'Injection scopes', component: SlotsAndContextsInjectionScopesDoc },
        { id: 'slots-and-contexts-node-definitions', label: 'Node definitions', component: SlotsAndContextsNodeDefinitionsDoc },
        { id: 'slots-and-contexts-ports-definitions', label: 'Ports definitions', component: SlotsAndContextsPortsDefinitionsDoc },
        { id: 'slots-and-contexts-overlay-envelopes', label: 'Overlay template envelopes', component: SlotsAndContextsOverlayEnvelopesDoc },
        { id: 'slots-and-contexts-diagnostic-and-palette-feedback', label: 'Diagnostic and palette feedback', component: SlotsAndContextsDiagnosticAndPaletteFeedbackDoc },
        { id: 'slots-and-contexts-editor-part-projection', label: 'Editor part projection', component: SlotsAndContextsEditorPartProjectionDoc }
    ] as { id: string; label: string; component: unknown }[]
};
