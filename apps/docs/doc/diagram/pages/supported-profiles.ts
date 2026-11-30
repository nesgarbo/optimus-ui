import { SupportedProfilesBpmnXmlDoc } from '@/doc/diagram/supported-profiles/bpmn-xml-doc';
import { SupportedProfilesDescriptiveNotationDoc } from '@/doc/diagram/supported-profiles/descriptive-notation-doc';
import { SupportedProfilesOutputDoc } from '@/doc/diagram/supported-profiles/output-doc';
import { SupportedProfilesPortableModelDoc } from '@/doc/diagram/supported-profiles/portable-model-doc';

/**
 * Page "Supported profiles" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/supported-profiles/`.
 */
export const SUPPORTED_PROFILES_PAGE = {
    id: 'supported-profiles',
    label: 'Supported profiles',
    group: 'reference',
    description: 'Portable content, notation, exchange and output boundaries for supported Diagram profiles.',
    children: [
        { id: 'supported-profiles-portable-model', label: 'Portable model and symbols', component: SupportedProfilesPortableModelDoc },
        { id: 'supported-profiles-descriptive-notation', label: 'Descriptive notation', component: SupportedProfilesDescriptiveNotationDoc },
        { id: 'supported-profiles-bpmn-xml', label: 'BPMN XML exchange', component: SupportedProfilesBpmnXmlDoc },
        { id: 'supported-profiles-output', label: 'SVG, raster and print', component: SupportedProfilesOutputDoc }
    ] as { id: string; label: string; component: unknown }[]
};
