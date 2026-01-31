import { SearchResult, SearchTab } from '../types';
import { FileSearcher } from './FileSearcher';
import { FolderSearcher } from './FolderSearcher';
import { SymbolSearcher } from './SymbolSearcher';
import { ContentSearcher } from './ContentSearcher';
import { parseQuery, ParsedQuery } from '../utils/queryParser';

export class SearchEngine {
    private fileSearcher: FileSearcher;
    private folderSearcher: FolderSearcher;
    private symbolSearcher: SymbolSearcher;
    private contentSearcher: ContentSearcher;

    constructor() {
        this.fileSearcher = new FileSearcher();
        this.folderSearcher = new FolderSearcher();
        this.symbolSearcher = new SymbolSearcher();
        this.contentSearcher = new ContentSearcher();
    }

    async search(query: string, tab: SearchTab): Promise<SearchResult[]> {
        const parsed = parseQuery(query);

        // Content search mode (grep)
        if (parsed.isContentSearch) {
            return this.contentSearcher.search(parsed.searchTerm, parsed.extensions, parsed.folderScope);
        }

        switch (tab) {
            case 'files':
                return this.fileSearcher.search(parsed.searchTerm, parsed.extensions, parsed.folderScope);
            case 'folders':
                return this.folderSearcher.search(parsed.searchTerm, parsed.folderScope);
            case 'symbols':
                return this.symbolSearcher.search(parsed.searchTerm);
            case 'all':
            default:
                return this.searchAll(parsed);
        }
    }

    private async searchAll(parsed: ParsedQuery): Promise<SearchResult[]> {
        const [files, folders, symbols] = await Promise.all([
            this.fileSearcher.search(parsed.searchTerm, parsed.extensions, parsed.folderScope),
            this.folderSearcher.search(parsed.searchTerm, parsed.folderScope),
            this.symbolSearcher.search(parsed.searchTerm)
        ]);

        // Combine and sort by score
        const combined = [...files, ...folders, ...symbols];
        return combined.sort((a, b) => b.score - a.score).slice(0, 100);
    }

    invalidateCache(): void {
        this.fileSearcher.invalidateCache();
        this.folderSearcher.invalidateCache();
    }
}
