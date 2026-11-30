import { runDiagramLayoutWorker } from '@openng/optimus-ui/diagram';
import type { DiagramLayoutWorkerRequest } from '@openng/optimus-ui/types/diagram';

self.onmessage = (event: MessageEvent<DiagramLayoutWorkerRequest>) => {
    runDiagramLayoutWorker(event.data, (message) => self.postMessage(message));
};
