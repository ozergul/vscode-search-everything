export interface ParsedQuery {
    searchTerm: string;
    extensions: string[];      // .ts, .js etc.
    folderScope: string | null; // src/, lib/ etc.
    isContentSearch: boolean;   // #term for grep
    lineNumber: number | null;  // file:123
}

export function parseQuery(query: string): ParsedQuery {
    let searchTerm = query.trim();
    const extensions: string[] = [];
    let folderScope: string | null = null;
    let isContentSearch = false;
    let lineNumber: number | null = null;

    // Content search: #searchterm
    if (searchTerm.startsWith('#')) {
        isContentSearch = true;
        searchTerm = searchTerm.slice(1);
    }

    // Line number: filename:123
    const lineMatch = searchTerm.match(/:(\d+)$/);
    if (lineMatch) {
        lineNumber = parseInt(lineMatch[1], 10);
        searchTerm = searchTerm.slice(0, -lineMatch[0].length);
    }

    // Extension filter: .ts or ext:ts
    const extMatch = searchTerm.match(/(?:^|\s)(?:ext:|\.)([\w,]+)(?:\s|$)/);
    if (extMatch) {
        const exts = extMatch[1].split(',').map(e => e.startsWith('.') ? e : '.' + e);
        extensions.push(...exts);
        searchTerm = searchTerm.replace(extMatch[0], ' ').trim();
    }

    // Folder scope: src/ or folder:src
    const folderMatch = searchTerm.match(/(?:^|\s)(?:folder:|)([\w\-\.]+)\/(?:\s|$)/);
    if (folderMatch) {
        folderScope = folderMatch[1];
        searchTerm = searchTerm.replace(folderMatch[0], ' ').trim();
    }

    return {
        searchTerm,
        extensions,
        folderScope,
        isContentSearch,
        lineNumber
    };
}
