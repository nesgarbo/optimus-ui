import { EPOCH, YEAR, seededRandom } from './random';

export interface FileNode {
    id: number;
    parent: number | null;
    name: string;
    kind: 'folder' | 'file';
    size: number;
    modified: Date;
    lazy?: boolean;
}

const FOLDER_NAMES = ['src', 'docs', 'assets', 'tests', 'config', 'build', 'scripts', 'vendor'];
const FILE_EXTENSIONS = ['ts', 'json', 'md', 'css', 'html', 'png', 'svg', 'yml'];

export function createFileTree(count: number, depth = 4, seed = 11): FileNode[] {
    const random = seededRandom(seed);
    const nodes: FileNode[] = [];
    const open: Array<{ id: number; level: number }> = [];

    for (let id = 1; id <= count; id++) {
        const parent = open.length > 0 && id > 3 ? open[Math.floor(random() * open.length)] : null;
        const isFolder = id <= 3 || random() < 0.2;
        const level = parent ? parent.level + 1 : 1;

        nodes.push({
            id,
            parent: parent ? parent.id : null,
            name: isFolder ? `${FOLDER_NAMES[Math.floor(random() * FOLDER_NAMES.length)]}-${id}` : `file-${id}.${FILE_EXTENSIONS[Math.floor(random() * FILE_EXTENSIONS.length)]}`,
            kind: isFolder ? 'folder' : 'file',
            size: isFolder ? 0 : Math.floor(random() * 5000) + 1,
            modified: new Date(EPOCH + Math.floor(random() * YEAR))
        });

        if (isFolder && level < depth) open.push({ id, level });
    }

    return nodes;
}

export function nestFileTree(nodes: readonly FileNode[]): Array<FileNode & { children?: FileNode[] }> {
    const byId = new Map<number, FileNode & { children?: FileNode[] }>(nodes.map((node) => [node.id, { ...node }]));
    const roots: Array<FileNode & { children?: FileNode[] }> = [];

    for (const node of byId.values()) {
        const parent = node.parent === null ? undefined : byId.get(node.parent);

        if (parent) (parent.children ??= []).push(node);
        else roots.push(node);
    }

    return roots;
}

export function formatSize(kilobytes: number): string {
    return kilobytes < 1024 ? `${kilobytes} KB` : `${(kilobytes / 1024).toFixed(1)} MB`;
}
