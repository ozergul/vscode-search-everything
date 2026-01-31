import * as vscode from 'vscode';

export type SearchTab = 'all' | 'files' | 'folders' | 'symbols' | 'recent';

export type ResultType = 'file' | 'folder' | 'symbol' | 'content-file' | 'content-match' | 'recent';

export interface SearchResult {
    type: ResultType;
    label: string;
    description?: string;
    uri: vscode.Uri;
    range?: vscode.Range;
    iconPath?: string;
    score: number;
    matchIndices: number[];
    isGroupHeader?: boolean;
    childCount?: number;
}

export interface SearchMessage {
    command: 'search' | 'select' | 'preview' | 'tabChange';
    query?: string;
    tab?: SearchTab;
    resultIndex?: number;
}

export interface SearchResponse {
    command: 'results' | 'loading' | 'error';
    results?: SearchResult[];
    activeTab?: SearchTab;
    error?: string;
}

export interface FuzzyMatchResult {
    score: number;
    matchIndices: number[];
}
