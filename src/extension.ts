import * as vscode from 'vscode';
import { SearchViewProvider } from './providers/SearchViewProvider';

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
}

export function deactivate() {}
