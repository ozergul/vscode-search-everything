import * as vscode from 'vscode';
import { SearchResult } from '../types';
import { fuzzyMatch } from '../utils/fuzzyMatch';

export class SymbolSearcher {
    async search(query: string): Promise<SearchResult[]> {
        if (!query.trim() || query.length < 2) {
            return []; // Require at least 2 chars for symbol search (expensive)
        }

        const symbols = await vscode.commands.executeCommand<vscode.SymbolInformation[]>(
            'vscode.executeWorkspaceSymbolProvider',
            query
        );

        if (!symbols || symbols.length === 0) {
            return [];
        }

        const results: SearchResult[] = [];

        for (const symbol of symbols) {
            const match = fuzzyMatch(query, symbol.name);

            if (match) {
                results.push({
                    type: 'symbol',
                    label: symbol.name,
                    description: `${this.getSymbolKindName(symbol.kind)} in ${vscode.workspace.asRelativePath(symbol.location.uri)}`,
                    uri: symbol.location.uri,
                    range: symbol.location.range,
                    score: match.score,
                    matchIndices: match.matchIndices,
                    iconPath: this.getSymbolIcon(symbol.kind)
                });
            }
        }

        return results.sort((a, b) => b.score - a.score).slice(0, 50);
    }

    private getSymbolKindName(kind: vscode.SymbolKind): string {
        const names: Record<number, string> = {
            [vscode.SymbolKind.File]: 'File',
            [vscode.SymbolKind.Module]: 'Module',
            [vscode.SymbolKind.Namespace]: 'Namespace',
            [vscode.SymbolKind.Package]: 'Package',
            [vscode.SymbolKind.Class]: 'Class',
            [vscode.SymbolKind.Method]: 'Method',
            [vscode.SymbolKind.Property]: 'Property',
            [vscode.SymbolKind.Field]: 'Field',
            [vscode.SymbolKind.Constructor]: 'Constructor',
            [vscode.SymbolKind.Enum]: 'Enum',
            [vscode.SymbolKind.Interface]: 'Interface',
            [vscode.SymbolKind.Function]: 'Function',
            [vscode.SymbolKind.Variable]: 'Variable',
            [vscode.SymbolKind.Constant]: 'Constant',
            [vscode.SymbolKind.String]: 'String',
            [vscode.SymbolKind.Number]: 'Number',
            [vscode.SymbolKind.Boolean]: 'Boolean',
            [vscode.SymbolKind.Array]: 'Array',
            [vscode.SymbolKind.Object]: 'Object',
            [vscode.SymbolKind.Key]: 'Key',
            [vscode.SymbolKind.Null]: 'Null',
            [vscode.SymbolKind.EnumMember]: 'EnumMember',
            [vscode.SymbolKind.Struct]: 'Struct',
            [vscode.SymbolKind.Event]: 'Event',
            [vscode.SymbolKind.Operator]: 'Operator',
            [vscode.SymbolKind.TypeParameter]: 'TypeParameter',
        };
        return names[kind] || 'Symbol';
    }

    private getSymbolIcon(kind: vscode.SymbolKind): string {
        const icons: Record<number, string> = {
            [vscode.SymbolKind.Class]: 'symbol-class',
            [vscode.SymbolKind.Method]: 'symbol-method',
            [vscode.SymbolKind.Function]: 'symbol-method',
            [vscode.SymbolKind.Variable]: 'symbol-variable',
            [vscode.SymbolKind.Interface]: 'symbol-interface',
            [vscode.SymbolKind.Enum]: 'symbol-enum',
            [vscode.SymbolKind.Property]: 'symbol-property',
            [vscode.SymbolKind.Field]: 'symbol-field',
            [vscode.SymbolKind.Constant]: 'symbol-constant',
            [vscode.SymbolKind.Constructor]: 'symbol-method',
            [vscode.SymbolKind.Module]: 'symbol-namespace',
            [vscode.SymbolKind.Namespace]: 'symbol-namespace',
        };
        return icons[kind] || 'symbol-misc';
    }
}
