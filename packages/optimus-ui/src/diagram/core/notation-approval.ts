/**
 * Writes of a graph that belong to a notation (paste, palette insertion) go through the connection lane of the session: policy, approval and
 * controlled-store acknowledgement apply to them like to any other connection edit. Without an installed notation module the store is written directly.
 *
 * @module diagram/core/notation-approval
 */
import type { DiagramSession, DiagramStore, DiagramTransaction, DiagramTransactionResult } from '@openng/optimus-ui/types/diagram';

export function transactThroughApproval(store: DiagramStore, session: () => DiagramSession | undefined): (transaction: DiagramTransaction) => DiagramTransactionResult {
    return (transaction) => {
        const module = store.notationModules?.[0];
        const live = session();

        if (!module || !live) return store.transact(transaction);

        const state = live.connections.execute({ kind: 'notation', moduleId: module.id, commands: transaction.commands as never });

        if (state.result) return state.result;

        const pending = state.status === 'pending-approval' || state.status === 'pending-store';

        return { status: pending ? 'pending' : 'rejected', transactionId: transaction.id, revision: store.revision, diagnostics: state.diagnostics };
    };
}
