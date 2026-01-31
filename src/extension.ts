import * as vscode from 'vscode';
import { SearchViewProvider } from './providers/SearchViewProvider';

interface ContextMenuArgs {
    webviewSection: string;
    fileUri: string;
    resultIndex: number;
    tab: string;
    isPinned: boolean;
}

export function activate(context: vscode.ExtensionContext) {
    const provider = new SearchViewProvider(context.extensionUri, context);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(SearchViewProvider.viewType, provider)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('searchEverything.focus', () => {
            vscode.commands.executeCommand('searchEverything.searchView.focus');
        })
    );

    // Context menu commands
    context.subscriptions.push(
        vscode.commands.registerCommand('searchEverything.openFile', (args: ContextMenuArgs) => {
            if (args?.fileUri) {
                provider.openFile(args.resultIndex, args.tab);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('searchEverything.openToSide', (args: ContextMenuArgs) => {
            if (args?.fileUri) {
                provider.openToSide(args.resultIndex, args.tab);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('searchEverything.copyPath', (args: ContextMenuArgs) => {
            if (args?.fileUri) {
                provider.copyPath(args.fileUri, false);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('searchEverything.copyRelativePath', (args: ContextMenuArgs) => {
            if (args?.fileUri) {
                provider.copyPath(args.fileUri, true);
            }
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('searchEverything.revealInExplorer', (args: ContextMenuArgs) => {
            if (args?.fileUri) {
                provider.revealInExplorer(args.fileUri);
            }
        })
    );
}

export function deactivate() {}
