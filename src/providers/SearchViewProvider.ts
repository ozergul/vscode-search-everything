import * as vscode from 'vscode';
import { SearchEngine } from '../search/SearchEngine';
import { SearchResult } from '../types';
import { getWebviewContent } from '../webview/getWebviewContent';
import { IconResolver } from '../utils/iconResolver';

interface SerializedResult {
    type: string;
    label: string;
    description?: string;
    score: number;
    matchIndices: number[];
    iconUri?: string;
    iconPath?: string;
    fileUri?: string;
    fileName?: string;
    isGroupHeader?: boolean;
    childCount?: number;
}

interface SearchResults {
    all: SerializedResult[];
    files: SerializedResult[];
    folders: SerializedResult[];
    symbols: SerializedResult[];
}

export class SearchViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'searchEverything.searchView';

    private view?: vscode.WebviewView;
    private searchEngine: SearchEngine;
    private iconResolver: IconResolver;
    private currentResults: SearchResults = { all: [], files: [], folders: [], symbols: [] };
    private rawResults: { all: SearchResult[]; files: SearchResult[]; folders: SearchResult[]; symbols: SearchResult[] } =
        { all: [], files: [], folders: [], symbols: [] };

    constructor(
        private readonly extensionUri: vscode.Uri
    ) {
        this.searchEngine = new SearchEngine();
        this.iconResolver = new IconResolver();
    }

    async resolveWebviewView(
        webviewView: vscode.WebviewView,
        _context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ): Promise<void> {
        this.view = webviewView;

        await this.iconResolver.initialize();

        const localResourceRoots: vscode.Uri[] = [this.extensionUri];
        for (const ext of vscode.extensions.all) {
            localResourceRoots.push(ext.extensionUri);
        }

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots
        };

        webviewView.webview.html = getWebviewContent(webviewView.webview, this.extensionUri);

        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'search':
                    await this.handleSearch(message.query);
                    break;
                case 'preview':
                    await this.handlePreview(message.resultIndex, message.tab);
                    break;
                case 'open':
                    await this.handleOpen(message.resultIndex, message.tab);
                    break;
                case 'copyPath':
                    await this.handleCopyPath(message.fileUri, message.relative);
                    break;
                case 'openToSide':
                    await this.handleOpenToSide(message.resultIndex, message.tab);
                    break;
                case 'revealInExplorer':
                    await this.handleRevealInExplorer(message.fileUri);
                    break;
            }
        });

        const watchers = [
            vscode.workspace.onDidCreateFiles(() => this.searchEngine.invalidateCache()),
            vscode.workspace.onDidDeleteFiles(() => this.searchEngine.invalidateCache()),
            vscode.workspace.onDidRenameFiles(() => this.searchEngine.invalidateCache()),
            vscode.workspace.onDidChangeConfiguration(e => {
                if (e.affectsConfiguration('workbench.iconTheme')) {
                    this.iconResolver.initialize();
                }
            })
        ];

        webviewView.onDidDispose(() => watchers.forEach(w => w.dispose()));

    }

    // Public methods for context menu commands
    public async openFile(index: number, tab: string): Promise<void> {
        await this.handleOpen(index, tab);
    }

    public async openToSide(index: number, tab: string): Promise<void> {
        const result = this.getRawResult(index, tab);
        if (!result || result.type === 'folder') return;

        try {
            const doc = await vscode.workspace.openTextDocument(result.uri);
            await vscode.window.showTextDocument(doc, {
                viewColumn: vscode.ViewColumn.Beside,
                preview: false,
                selection: result.range
            });
        } catch {
            vscode.window.showErrorMessage(`Could not open: ${result.label}`);
        }
    }

    public async copyPath(fileUri: string, relative: boolean): Promise<void> {
        try {
            const uri = vscode.Uri.parse(fileUri);
            const path = relative ? vscode.workspace.asRelativePath(uri) : uri.fsPath;
            await vscode.env.clipboard.writeText(path);
            vscode.window.showInformationMessage(`Copied: ${path}`);
        } catch {
            vscode.window.showErrorMessage('Failed to copy path');
        }
    }

    public async revealInExplorer(fileUri: string): Promise<void> {
        try {
            const uri = vscode.Uri.parse(fileUri);
            await vscode.commands.executeCommand('revealInExplorer', uri);
        } catch {
            // Ignore errors
        }
    }

    // Private handlers for webview messages
    private async handleCopyPath(fileUri: string, relative: boolean): Promise<void> {
        await this.copyPath(fileUri, relative);
    }

    private async handleOpenToSide(index: number, tab: string): Promise<void> {
        await this.openToSide(index, tab);
    }

    private async handleRevealInExplorer(fileUri: string): Promise<void> {
        await this.revealInExplorer(fileUri);
    }

    private async handleSearch(query: string): Promise<void> {
        if (!query?.trim()) {
            this.rawResults = { all: [], files: [], folders: [], symbols: [] };
            this.currentResults = { all: [], files: [], folders: [], symbols: [] };
            this.sendResults();
            return;
        }

        const [files, folders, symbols] = await Promise.all([
            this.searchEngine.search(query, 'files'),
            this.searchEngine.search(query, 'folders'),
            this.searchEngine.search(query, 'symbols')
        ]);

        const all = [...files, ...folders, ...symbols].sort((a, b) => b.score - a.score).slice(0, 100);

        this.rawResults = { all, files, folders, symbols };

        this.currentResults = {
            all: this.serializeResults(all),
            files: this.serializeResults(files),
            folders: this.serializeResults(folders),
            symbols: this.serializeResults(symbols)
        };

        this.sendResults();
    }

    private serializeResults(results: SearchResult[], groupMode: 'none' | 'file' | 'folder' = 'none'): SerializedResult[] {
        const serialized = results.map(r => {
            const result: SerializedResult = {
                type: r.type,
                label: r.label,
                description: r.description,
                score: r.score,
                matchIndices: r.matchIndices,
                iconPath: r.iconPath,
                fileUri: r.uri.toString(),
                fileName: r.uri.path.split('/').pop(),
                isGroupHeader: r.isGroupHeader,
                childCount: r.childCount
            };

            if (this.view && this.iconResolver.isInitialized()) {
                let iconPath: string | null = null;

                if (r.type === 'file' || r.type === 'content-file') {
                    iconPath = this.iconResolver.getFileIconPath(r.label);
                } else if (r.type === 'folder') {
                    iconPath = this.iconResolver.getFolderIconPath(r.label);
                }

                if (iconPath) {
                    result.iconUri = this.iconResolver.getWebviewUri(this.view.webview, iconPath).toString();
                }
            }

            return result;
        });

        if (groupMode === 'file') {
            return this.groupByFile(serialized);
        } else if (groupMode === 'folder') {
            return this.groupByFolder(serialized);
        }

        return serialized;
    }

    private groupByFile(results: SerializedResult[]): SerializedResult[] {
        const groups = new Map<string, SerializedResult[]>();

        for (const r of results) {
            const key = r.fileUri || '';
            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key)!.push(r);
        }

        const grouped: SerializedResult[] = [];
        for (const [fileUri, items] of groups) {
            if (items.length > 1) {
                const fileName = items[0].fileName || 'Unknown';
                const fileIconUri = this.view && this.iconResolver.isInitialized()
                    ? this.iconResolver.getFileIconPath(fileName)
                    : null;

                grouped.push({
                    type: 'file-header',
                    label: fileName,
                    description: items[0].description?.split(' • ')[1] || '',
                    score: Math.max(...items.map(i => i.score)),
                    matchIndices: [],
                    fileUri,
                    isGroupHeader: true,
                    childCount: items.length,
                    iconUri: fileIconUri && this.view
                        ? this.iconResolver.getWebviewUri(this.view.webview, fileIconUri).toString()
                        : undefined
                });

                for (const item of items) {
                    grouped.push(item);
                }
            } else {
                grouped.push(...items);
            }
        }

        return grouped;
    }

    private groupByFolder(results: SerializedResult[]): SerializedResult[] {
        const groups = new Map<string, SerializedResult[]>();

        for (const r of results) {
            // Extract parent folder from description (relative path)
            const relativePath = r.description || '';
            const parts = relativePath.split('/');
            parts.pop(); // Remove filename
            const folderPath = parts.join('/') || '.';

            if (!groups.has(folderPath)) {
                groups.set(folderPath, []);
            }
            groups.get(folderPath)!.push(r);
        }

        const grouped: SerializedResult[] = [];

        // Sort folders alphabetically
        const sortedFolders = Array.from(groups.keys()).sort();

        for (const folderPath of sortedFolders) {
            const items = groups.get(folderPath)!;
            const folderName = folderPath === '.' ? '(root)' : folderPath.split('/').pop() || folderPath;

            const folderIconUri = this.view && this.iconResolver.isInitialized()
                ? this.iconResolver.getFolderIconPath(folderName)
                : null;

            grouped.push({
                type: 'folder-header',
                label: folderName,
                description: folderPath === '.' ? '' : folderPath,
                score: Math.max(...items.map(i => i.score)),
                matchIndices: [],
                fileUri: folderPath,
                isGroupHeader: true,
                childCount: items.length,
                iconUri: folderIconUri && this.view
                    ? this.iconResolver.getWebviewUri(this.view.webview, folderIconUri).toString()
                    : undefined
            });

            // Sort files within folder by score
            items.sort((a, b) => b.score - a.score);
            for (const item of items) {
                grouped.push(item);
            }
        }

        return grouped;
    }

    private sendResults(): void {
        this.view?.webview.postMessage({
            command: 'results',
            results: this.currentResults
        });
    }

    private getRawResult(index: number, tab: string): SearchResult | undefined {
        const tabResults = this.rawResults[tab as keyof typeof this.rawResults];
        return tabResults?.[index];
    }

    private async handlePreview(index: number, tab: string = 'all'): Promise<void> {
        const result = this.getRawResult(index, tab);
        if (!result || result.type === 'folder') return;

        try {
            const doc = await vscode.workspace.openTextDocument(result.uri);
            await vscode.window.showTextDocument(doc, {
                preview: true,
                preserveFocus: true,
                selection: result.range
            });
        } catch {
            // Ignore preview errors
        }
    }

    private async handleOpen(index: number, tab: string = 'all'): Promise<void> {
        const result = this.getRawResult(index, tab);
        if (!result) return;

        if (result.type === 'folder') {
            await vscode.commands.executeCommand('revealInExplorer', result.uri);
            return;
        }

        try {
            const doc = await vscode.workspace.openTextDocument(result.uri);
            await vscode.window.showTextDocument(doc, {
                preview: false,
                preserveFocus: true,
                selection: result.range
            });
        } catch (error) {
            vscode.window.showErrorMessage(`Could not open: ${result.label}`);
        }
    }
}
