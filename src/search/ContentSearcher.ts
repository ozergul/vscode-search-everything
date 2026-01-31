import * as vscode from 'vscode';
import { SearchResult } from '../types';

interface ContentMatch {
    uri: vscode.Uri;
    lineNumber: number;
    lineText: string;
    matchStart: number;
    matchEnd: number;
}

export class ContentSearcher {
    async search(query: string, extensions: string[] = [], folderScope: string | null = null): Promise<SearchResult[]> {
        if (!query.trim()) {
            return [];
        }

        const matches = await this.findMatches(query, extensions, folderScope);
        return this.groupMatchesByFile(matches, query);
    }

    private async findMatches(query: string, extensions: string[], folderScope: string | null): Promise<ContentMatch[]> {
        const matches: ContentMatch[] = [];

        // Build include pattern
        let includePattern = '**/*';
        if (extensions.length > 0) {
            if (extensions.length === 1) {
                includePattern = `**/*${extensions[0]}`;
            } else {
                includePattern = `**/*{${extensions.join(',')}}`;
            }
        }

        if (folderScope) {
            includePattern = `**/${folderScope}/${includePattern.slice(3)}`;
        }

        const excludePattern = '{**/node_modules/**,**/.git/**,**/dist/**,**/out/**}';

        // Find files
        const files = await vscode.workspace.findFiles(includePattern, excludePattern, 1000);

        // Search each file for content
        for (const fileUri of files) {
            try {
                const doc = await vscode.workspace.openTextDocument(fileUri);
                const text = doc.getText();
                const lines = text.split('\n');
                const lowerQuery = query.toLowerCase();

                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    const lowerLine = line.toLowerCase();
                    let searchIndex = 0;

                    while (true) {
                        const idx = lowerLine.indexOf(lowerQuery, searchIndex);
                        if (idx === -1) break;

                        matches.push({
                            uri: fileUri,
                            lineNumber: i + 1,
                            lineText: line.trim().slice(0, 100), // Limit preview length
                            matchStart: idx,
                            matchEnd: idx + query.length
                        });

                        searchIndex = idx + 1;

                        // Limit matches per file
                        if (matches.filter(m => m.uri.toString() === fileUri.toString()).length >= 20) {
                            break;
                        }
                    }
                }
            } catch {
                // Skip files that can't be read
            }

            // Limit total matches
            if (matches.length >= 500) break;
        }

        return matches;
    }

    private groupMatchesByFile(matches: ContentMatch[], query: string): SearchResult[] {
        const groups = new Map<string, ContentMatch[]>();

        for (const match of matches) {
            const key = match.uri.toString();
            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key)!.push(match);
        }

        const results: SearchResult[] = [];

        for (const [uriString, fileMatches] of groups) {
            const uri = vscode.Uri.parse(uriString);
            const fileName = uri.path.split('/').pop() || '';
            const relativePath = vscode.workspace.asRelativePath(uri);

            // Add file header
            results.push({
                type: 'content-file',
                label: fileName,
                description: `${relativePath} • ${fileMatches.length} match${fileMatches.length > 1 ? 'es' : ''}`,
                uri: uri,
                score: 100 + fileMatches.length, // Higher score for more matches
                matchIndices: [],
                iconPath: 'file',
                isGroupHeader: true,
                childCount: fileMatches.length
            });

            // Add individual matches
            for (const match of fileMatches.slice(0, 10)) { // Limit to 10 per file
                results.push({
                    type: 'content-match',
                    label: match.lineText,
                    description: `Line ${match.lineNumber}`,
                    uri: uri,
                    range: new vscode.Range(match.lineNumber - 1, match.matchStart, match.lineNumber - 1, match.matchEnd),
                    score: 100,
                    matchIndices: this.findMatchIndices(match.lineText.toLowerCase(), query.toLowerCase()),
                    iconPath: 'symbol-text'
                });
            }
        }

        return results;
    }

    private findMatchIndices(text: string, query: string): number[] {
        const indices: number[] = [];
        let idx = text.indexOf(query);
        if (idx !== -1) {
            for (let i = 0; i < query.length; i++) {
                indices.push(idx + i);
            }
        }
        return indices;
    }
}
