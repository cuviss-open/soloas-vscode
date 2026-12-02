import * as fs from 'fs';
import * as path from 'path';

// Each workspace folder is an engine-selected script root.
export function scriptRoots(workspaces: string[]): string[] {
    return [...new Set(workspaces.map(root => path.resolve(root)))];
}

// A single project Script folder cannot represent other engine-selected roots.
export function isSingleProjectScript(workspaces: string[]): boolean {
    if (workspaces.length !== 1 || path.basename(workspaces[0]).toLowerCase() !== 'script') return false;
    try {
        return fs.readdirSync(path.dirname(workspaces[0])).some(name => name.toLowerCase().endsWith('.uproject'));
    } catch { return false; }
}

export function moduleNameForFile(roots: string[], file: string): string {
    for (const root of roots.slice().sort((a, b) => b.length - a.length)) {
        const relative = path.relative(root, file);
        if (relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative))
            return relative.replace(/\.as$/i, '').split(path.sep).join('.');
    }
    return '';
}
