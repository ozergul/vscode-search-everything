import * as vscode from 'vscode';
import * as path from 'path';
import { SearchResult } from '../types';
import { fuzzyMatch } from '../utils/fuzzyMatch';

export class FolderSearcher {
    private cachedFolders: vscode.Uri[] = [];
    private lastCacheTime: number = 0;
    private readonly CACHE_TTL = 10000; // 10 seconds

    async search(query: string, folderScope: string | null = null): Promise<SearchResult[]> {
        if (!query.trim()) {
            return [];
        }

        const folders = await this.getFolders();
        const results: SearchResult[] = [];

        for (const folderUri of folders) {
            const folderName = folderUri.path.split('/').pop() || '';
            const relativePath = vscode.workspace.asRelativePath(folderUri);

            // Apply folder scope filter
            if (folderScope && !relativePath.includes(folderScope + '/') && !relativePath.startsWith(folderScope)) {
                continue;
            }

            const match = fuzzyMatch(query, folderName);

            if (match) {
                results.push({
                    type: 'folder',
                    label: folderName,
                    description: relativePath,
                    uri: folderUri,
                    score: match.score,
                    matchIndices: match.matchIndices,
                    iconPath: 'folder'
                });
            }
        }

        return results.sort((a, b) => b.score - a.score).slice(0, 50);
    }

    private async getFolders(): Promise<vscode.Uri[]> {
        const now = Date.now();
        if (this.cachedFolders.length > 0 && now - this.lastCacheTime < this.CACHE_TTL) {
            return this.cachedFolders;
        }

        const folders: vscode.Uri[] = [];
        const workspaceFolders = vscode.workspace.workspaceFolders;

        if (!workspaceFolders) {
            return [];
        }

        // Find all directories by looking for files and extracting unique directories
        const excludePattern = '{**/node_modules/**,**/.git/**}';
        const files = await vscode.workspace.findFiles('**/*', excludePattern, 5000);

        const seenDirs = new Set<string>();
        for (const file of files) {
            let dir = path.dirname(file.fsPath);

            // Add all parent directories up to workspace root
            while (dir && !seenDirs.has(dir)) {
                const isInWorkspace = workspaceFolders.some(wf =>
                    dir.startsWith(wf.uri.fsPath)
                );

                if (!isInWorkspace) {
                    break;
                }

                seenDirs.add(dir);
                folders.push(vscode.Uri.file(dir));
                dir = path.dirname(dir);
            }
        }

        this.cachedFolders = folders;
        this.lastCacheTime = now;

        return this.cachedFolders;
    }

    invalidateCache(): void {
        this.cachedFolders = [];
        this.lastCacheTime = 0;
    }
}
