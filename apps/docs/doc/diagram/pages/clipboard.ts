import { ClipboardApprovalDoc } from '@/doc/diagram/clipboard/approval-doc';
import { ClipboardDanglingDoc } from '@/doc/diagram/clipboard/dangling-doc';
import { ClipboardDestinationsDoc } from '@/doc/diagram/clipboard/destinations-doc';
import { ClipboardStateDoc } from '@/doc/diagram/clipboard/state-doc';
import { ClipboardTransportDoc } from '@/doc/diagram/clipboard/transport-doc';
import { ClipboardUsageDoc } from '@/doc/diagram/clipboard/usage-doc';

/**
 * Page "Clipboard" of the Diagram docs (data). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/clipboard/`.
 */
export const CLIPBOARD_PAGE = {
    id: 'clipboard',
    label: 'Clipboard',
    group: 'data',
    description: 'Copy diagram fragments, paste with new identities and keep native input, transport and host approval ownership explicit.',
    children: [
        { id: 'clipboard-usage', label: 'Usage', component: ClipboardUsageDoc },
        { id: 'clipboard-transport', label: 'Use native events or the toolbar transport', component: ClipboardTransportDoc },
        { id: 'clipboard-destinations', label: 'Paste on the same page or into another container/page', component: ClipboardDestinationsDoc },
        { id: 'clipboard-dangling', label: 'Handle dangling endpoints and graph closure', component: ClipboardDanglingDoc },
        { id: 'clipboard-approval', label: 'Separate paste approval from host acceptance', component: ClipboardApprovalDoc },
        { id: 'clipboard-state', label: 'Read state and diagnose input', component: ClipboardStateDoc }
    ] as { id: string; label: string; component: unknown }[]
};
