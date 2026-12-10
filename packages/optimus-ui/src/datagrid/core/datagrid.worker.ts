/**
 * The module worker of `dataGridWorker()`: the compute code of `worker-core.ts` on the worker's own scope. An application that hosts the
 * worker itself (a strict content security policy) builds this file as a worker, serves it, and passes its URL as `workerUrl`:
 *
 * ```ts
 * dataGridWorker({ workerUrl: new URL('./datagrid.worker', import.meta.url).href });
 * ```
 */
import { workerEntry, type DataGridComputeScope } from './worker-core';

workerEntry(self as unknown as DataGridComputeScope);
