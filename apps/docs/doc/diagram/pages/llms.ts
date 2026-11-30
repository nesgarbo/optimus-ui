import { LlmsContextPacksDoc } from '@/doc/diagram/llms/context-packs-doc';
import { LlmsDemoSourceDoc } from '@/doc/diagram/llms/demo-source-doc';
import { LlmsDiagramCoverageDoc } from '@/doc/diagram/llms/diagram-coverage-doc';
import { LlmsGuardrailsDoc } from '@/doc/diagram/llms/guardrails-doc';
import { LlmsOutputChecklistDoc } from '@/doc/diagram/llms/output-checklist-doc';
import { LlmsOverviewDoc } from '@/doc/diagram/llms/overview-doc';
import { LlmsPromptingPatternDoc } from '@/doc/diagram/llms/prompting-pattern-doc';
import { LlmsUsageDoc } from '@/doc/diagram/llms/usage-doc';

/**
 * Page "LLMs" of the Diagram docs (getting-started). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/llms/`.
 */
export const LLMS_PAGE = {
    id: 'llms',
    label: 'LLMs',
    group: 'getting-started',
    description: 'Give AI assistants the Diagram guides, the API and the demo source they need for your task.',
    children: [
        { id: 'llms-overview', label: 'Overview', component: LlmsOverviewDoc },
        { id: 'llms-usage', label: 'Usage', component: LlmsUsageDoc },
        { id: 'llms-diagram-coverage', label: 'What is available for Diagram', component: LlmsDiagramCoverageDoc },
        { id: 'llms-context-packs', label: 'Context packs', component: LlmsContextPacksDoc },
        { id: 'llms-demo-source', label: 'Demo source', component: LlmsDemoSourceDoc },
        { id: 'llms-guardrails', label: 'Guardrails', component: LlmsGuardrailsDoc },
        { id: 'llms-prompting-pattern', label: 'Prompting pattern', component: LlmsPromptingPatternDoc },
        { id: 'llms-output-checklist', label: 'Output checklist', component: LlmsOutputChecklistDoc }
    ] as { id: string; label: string; component: unknown }[]
};
