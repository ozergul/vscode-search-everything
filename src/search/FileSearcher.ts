import * as vscode from 'vscode';
import { SearchResult } from '../types';
import { fuzzyMatch } from '../utils/fuzzyMatch';

export class FileSearcher {
    private cachedFiles: vscode.Uri[] = [];
    private lastCacheTime: number = 0;
    private readonly CACHE_TTL = 5000; // 5 seconds

    async search(query: string, extensions: string[] = [], folderScope: string | null = null): Promise<SearchResult[]> {
        if (!query.trim()) {
            return [];
        }

        const files = await this.getFiles();
        const results: SearchResult[] = [];

        for (const fileUri of files) {
            const fileName = fileUri.path.split('/').pop() || '';
            const relativePath = vscode.workspace.asRelativePath(fileUri);

            // Apply extension filter
            if (extensions.length > 0) {
                const fileExt = '.' + fileName.split('.').pop()?.toLowerCase();
                if (!extensions.some(ext => ext.toLowerCase() === fileExt)) {
                    continue;
                }
            }

            // Apply folder scope filter
            if (folderScope && !relativePath.includes(folderScope + '/') && !relativePath.startsWith(folderScope + '/')) {
                continue;
            }

            const match = fuzzyMatch(query, fileName);

            if (match) {
                results.push({
                    type: 'file',
                    label: fileName,
                    description: relativePath,
                    uri: fileUri,
                    score: match.score,
                    matchIndices: match.matchIndices,
                    iconPath: 'file'
                });
            }
        }

        return results.sort((a, b) => b.score - a.score).slice(0, 50);
    }

    private async getFiles(): Promise<vscode.Uri[]> {
        const now = Date.now();
        if (this.cachedFiles.length > 0 && now - this.lastCacheTime < this.CACHE_TTL) {
            return this.cachedFiles;
        }

        const excludePattern = '{**/node_modules/**,**/.git/**,**/dist/**,**/out/**,**/.DS_Store}';
        this.cachedFiles = await vscode.workspace.findFiles('**/*', excludePattern, 10000);
        this.lastCacheTime = now;

        return this.cachedFiles;
    }

    invalidateCache(): void {
        this.cachedFiles = [];
        this.lastCacheTime = 0;
    }
}
