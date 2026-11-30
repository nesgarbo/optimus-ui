import { BpmnXmlUsageDoc } from '@/doc/diagram/bpmn-xml/usage-doc';
import { BpmnXmlWriteAndRereadASmallModelDoc } from '@/doc/diagram/bpmn-xml/write-and-reread-a-small-model-doc';
import { BpmnXmlPreviewAcceptOrRejectAnImportDoc } from '@/doc/diagram/bpmn-xml/preview-accept-or-reject-an-import-doc';
import { BpmnXmlUseTheCopiedImportPanelDoc } from '@/doc/diagram/bpmn-xml/use-the-copied-import-panel-doc';
import { BpmnXmlWriterOptionsDoc } from '@/doc/diagram/bpmn-xml/writer-options-doc';
import { BpmnXmlReaderOptionsAndLimitsDoc } from '@/doc/diagram/bpmn-xml/reader-options-and-limits-doc';
import { BpmnXmlNamespacesAndIdsDoc } from '@/doc/diagram/bpmn-xml/namespaces-and-ids-doc';
import { BpmnXmlSupportedInterchangeAndDiagnosticsDoc } from '@/doc/diagram/bpmn-xml/supported-interchange-and-diagnostics-doc';
import { BpmnXmlInteroperabilityCorpusDoc } from '@/doc/diagram/bpmn-xml/interoperability-corpus-doc';

/**
 * Page "BPMN XML" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-xml/`.
 */
export const BPMN_XML_PAGE = {
    id: 'bpmn-xml',
    label: 'BPMN XML',
    group: 'notations',
    description: 'Write a supported BPMN model, inspect a detached XML candidate, and accept an undoable import.',
    children: [
        { id: 'bpmn-xml-usage', label: 'Usage', component: BpmnXmlUsageDoc },
        { id: 'bpmn-xml-write-and-reread-a-small-model', label: 'Write and reread a small model', component: BpmnXmlWriteAndRereadASmallModelDoc },
        { id: 'bpmn-xml-preview-accept-or-reject-an-import', label: 'Preview, accept or reject an import', component: BpmnXmlPreviewAcceptOrRejectAnImportDoc },
        { id: 'bpmn-xml-use-the-copied-import-panel', label: 'Use the import panel', component: BpmnXmlUseTheCopiedImportPanelDoc },
        { id: 'bpmn-xml-writer-options', label: 'Writer options', component: BpmnXmlWriterOptionsDoc },
        { id: 'bpmn-xml-reader-options-and-limits', label: 'Reader options and limits', component: BpmnXmlReaderOptionsAndLimitsDoc },
        { id: 'bpmn-xml-namespaces-and-ids', label: 'Namespaces and IDs', component: BpmnXmlNamespacesAndIdsDoc },
        { id: 'bpmn-xml-supported-interchange-and-diagnostics', label: 'Supported interchange and diagnostics', component: BpmnXmlSupportedInterchangeAndDiagnosticsDoc },
        { id: 'bpmn-xml-interoperability-corpus', label: 'Interoperability corpus', component: BpmnXmlInteroperabilityCorpusDoc }
    ] as { id: string; label: string; component: unknown }[]
};
