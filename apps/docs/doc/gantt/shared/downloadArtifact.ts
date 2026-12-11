import type { GanttArtifact } from '@openng/optimus-ui/gantt';

export function downloadArtifact(artifact: GanttArtifact | null): void {
    if (!artifact) return;

    const url = URL.createObjectURL(new Blob([new Uint8Array(artifact.bytes)], { type: artifact.mediaType }));
    const link = document.createElement('a');

    link.href = url;
    link.download = artifact.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
