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
    recent: SerializedResult[];
}

export class SearchViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'searchEverything.searchView';

    private view?: vscode.WebviewView;
    private searchEngine: SearchEngine;
    private iconResolver: IconResolver;
    private currentResults: SearchResults = { all: [], files: [], folders: [], symbols: [], recent: [] };
    private rawResults: { all: SearchResult[]; files: SearchResult[]; folders: SearchResult[]; symbols: SearchResult[]; recent: SearchResult[] } =
        { all: [], files: [], folders: [], symbols: [], recent: [] };

    // Recent files tracking
    private recentFiles: vscode.Uri[] = [];
    private readonly MAX_RECENT = 20;

    // Pinned files
    private pinnedFiles: Set<string> = new Set();

    constructor(
        private readonly extensionUri: vscode.Uri,
        private readonly context: vscode.ExtensionContext
    ) {
        this.searchEngine = new SearchEngine();
        this.iconResolver = new IconResolver();

        // Load pinned files from storage
        this.pinnedFiles = new Set(context.globalState.get<string[]>('pinnedFiles', []));

        // Track opened files for recent list
        vscode.window.onDidChangeActiveTextEditor(editor => {
            if (editor?.document.uri.scheme === 'file') {
                this.addToRecent(editor.document.uri);
            }
        });
    }

    private addToRecent(uri: vscode.Uri): void {
        // Remove if already exists
        this.recentFiles = this.recentFiles.filter(f => f.toString() !== uri.toString());
        // Add to front
        this.recentFiles.unshift(uri);
        // Limit size
        if (this.recentFiles.length > this.MAX_RECENT) {
            this.recentFiles = this.recentFiles.slice(0, this.MAX_RECENT);
        }
        // Update webview if visible
        if (this.view) {
            this.sendRecentFiles();
        }
    }

    private sendRecentFiles(): void {
        const recent = this.recentFiles.map(uri => this.serializeUri(uri));
        this.view?.webview.postMessage({
            command: 'recent',
            results: recent
        });
    }

    private serializeUri(uri: vscode.Uri): SerializedResult {
        const fileName = uri.path.split('/').pop() || '';
        const result: SerializedResult = {
            type: 'file',
            label: fileName,
            description: vscode.workspace.asRelativePath(uri),
            score: 0,
            matchIndices: [],
            fileUri: uri.toString(),
            fileName,
            isPinned: this.pinnedFiles.has(uri.toString())
        };

        if (this.view && this.iconResolver.isInitialized()) {
            const iconPath = this.iconResolver.getFileIconPath(fileName);
            if (iconPath) {
                result.iconUri = this.iconResolver.getWebviewUri(this.view.webview, iconPath).toString();
            }
        }

        return result;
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
                case 'getRecent':
                    this.sendRecentFiles();
                    break;
                case 'pin':
                    await this.handlePin(message.fileUri);
                    break;
                case 'unpin':
                    await this.handleUnpin(message.fileUri);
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

        // Send initial recent files
        this.sendRecentFiles();

        // Send pinned files
        this.sendPinnedFiles();
    }

    private sendPinnedFiles(): void {
        const pinned = Array.from(this.pinnedFiles).map(uriStr => {
            try {
                return this.serializeUri(vscode.Uri.parse(uriStr));
            } catch {
                return null;
            }
        }).filter(Boolean);

        this.view?.webview.postMessage({
            command: 'pinned',
            results: pinned
        });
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

    public async pinFile(fileUri: string): Promise<void> {
        this.pinnedFiles.add(fileUri);
        await this.context.globalState.update('pinnedFiles', Array.from(this.pinnedFiles));
        this.sendPinnedFiles();
    }

    public async unpinFile(fileUri: string): Promise<void> {
        this.pinnedFiles.delete(fileUri);
        await this.context.globalState.update('pinnedFiles', Array.from(this.pinnedFiles));
        this.sendPinnedFiles();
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
    private async handlePin(fileUri: string): Promise<void> {
        await this.pinFile(fileUri);
    }

    private async handleUnpin(fileUri: string): Promise<void> {
        await this.unpinFile(fileUri);
    }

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
            this.rawResults = { all: [], files: [], folders: [], symbols: [], recent: [] };
            this.currentResults = { all: [], files: [], folders: [], symbols: [], recent: [] };
            this.sendResults();
            return;
        }

        const [files, folders, symbols] = await Promise.all([
            this.searchEngine.search(query, 'files'),
            this.searchEngine.search(query, 'folders'),
            this.searchEngine.search(query, 'symbols')
        ]);

        const all = [...files, ...folders, ...symbols].sort((a, b) => b.score - a.score).slice(0, 100);

        this.rawResults = { all, files, folders, symbols, recent: [] };

        // Add pinned status to serialized results
        const addPinnedStatus = (results: SerializedResult[]) => {
            return results.map(r => ({
                ...r,
                isPinned: r.fileUri ? this.pinnedFiles.has(r.fileUri) : false
            }));
        };

        this.currentResults = {
            all: addPinnedStatus(this.serializeResults(all)),
            files: addPinnedStatus(this.serializeResults(files)),
            folders: this.serializeResults(folders),
            symbols: this.serializeResults(symbols, true),
            recent: []
        };

        this.sendResults();
    }

    private serializeResults(results: SearchResult[], grouped = false): SerializedResult[] {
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

        if (grouped) {
            return this.groupByFile(serialized);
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

    private sendResults(): void {
        this.view?.webview.postMessage({
            command: 'results',
            results: this.currentResults
        });
    }

    private getRawResult(index: number, tab: string): SearchResult | undefined {
        if (tab === 'recent') {
            return this.recentFiles[index] ? {
                type: 'file',
                label: this.recentFiles[index].path.split('/').pop() || '',
                uri: this.recentFiles[index],
                score: 0,
                matchIndices: []
            } : undefined;
        }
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
