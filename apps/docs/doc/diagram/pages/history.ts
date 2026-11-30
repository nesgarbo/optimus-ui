import { HistoryLimitDoc } from '@/doc/diagram/history/limit-doc';
import { HistoryNavigationDoc } from '@/doc/diagram/history/navigation-doc';
import { HistoryReplayDoc } from '@/doc/diagram/history/replay-doc';
import { HistoryUiCompositionDoc } from '@/doc/diagram/history/ui-composition-doc';
import { HistoryUndoDoc } from '@/doc/diagram/history/undo-doc';
import { HistoryUsageDoc } from '@/doc/diagram/history/usage-doc';

/**
 * Page "History" of the Diagram docs (data). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/history/`.
 */
export const HISTORY_PAGE = {
    id: 'history',
    label: 'History',
    group: 'data',
    description: 'Keep one edit per Undo unit, replay under current permissions and separate model history from navigation.',
    children: [
        { id: 'history-usage', label: 'Usage', component: HistoryUsageDoc },
        { id: 'history-ui-composition', label: 'UI Composition', component: HistoryUiCompositionDoc },
        { id: 'history-undo', label: 'Make one gesture one Undo', component: HistoryUndoDoc },
        { id: 'history-limit', label: 'Understand the history limit and no-ops', component: HistoryLimitDoc },
        { id: 'history-replay', label: 'Replay with current permissions', component: HistoryReplayDoc },
        { id: 'history-navigation', label: 'Restore selection and keep navigation outside history', component: HistoryNavigationDoc }
    ] as { id: string; label: string; component: unknown }[]
};
