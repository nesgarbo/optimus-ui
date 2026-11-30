import { DomainNotationChooseAModelDoc } from '@/doc/diagram/domain-notation/choose-a-model-doc';
import { DomainNotationInstallTheModuleDoc } from '@/doc/diagram/domain-notation/install-the-module-doc';
import { DomainNotationOwnershipDoc } from '@/doc/diagram/domain-notation/ownership-doc';
import { DomainNotationRecoverUnsupportedEnvelopesDoc } from '@/doc/diagram/domain-notation/recover-unsupported-envelopes-doc';

/**
 * Page "Domain Notation" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/domain-notation/`.
 */
export const DOMAIN_NOTATION_PAGE = {
    id: 'domain-notation',
    label: 'Domain Notation',
    group: 'notations',
    description: 'Choose a semantic model and install its authoring module alongside the generic Diagram canvas.',
    children: [
        { id: 'domain-notation-choose-a-model', label: 'Choose a model', component: DomainNotationChooseAModelDoc },
        { id: 'domain-notation-install-the-module', label: 'Install the module when creating the store', component: DomainNotationInstallTheModuleDoc },
        { id: 'domain-notation-ownership', label: 'Keep model, draft and status ownership clear', component: DomainNotationOwnershipDoc },
        { id: 'domain-notation-recover-unsupported-envelopes', label: 'Recover unsupported envelopes', component: DomainNotationRecoverUnsupportedEnvelopesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
