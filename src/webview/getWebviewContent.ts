import * as vscode from 'vscode';

export function getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri): string {
    const nonce = getNonce();
    const codiconsUri = webview.asWebviewUri(
        vscode.Uri.joinPath(extensionUri, 'node_modules', '@vscode/codicons', 'dist', 'codicon.css')
    );

    return /*html*/`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; font-src ${webview.cspSource}; img-src ${webview.cspSource};">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="${codiconsUri}" rel="stylesheet" />
    <style>
        /* Reset - match VS Code exactly */
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        html, body {
            height: 100%;
            overflow: hidden;
        }

        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            font-weight: var(--vscode-font-weight);
            color: var(--vscode-foreground);
            background-color: var(--vscode-sideBar-background);
        }

        /* Container */
        .container {
            display: flex;
            flex-direction: column;
            height: 100%;
        }

        /* Search header - matches VS Code search view */
        .search-header {
            padding: 0 8px;
            flex-shrink: 0;
        }

        /* Search widget - exact VS Code search input styling */
        .search-widget {
            display: flex;
            flex-direction: column;
            padding: 4px 0;
        }

        .search-row {
            display: flex;
            align-items: center;
            position: relative;
            margin-bottom: 4px;
        }

        .search-row:last-child {
            margin-bottom: 0;
        }

        /* Monaco input box styling */
        .monaco-inputbox {
            flex: 1;
            position: relative;
            display: flex;
            align-items: center;
            background-color: var(--vscode-input-background);
            border: 1px solid var(--vscode-input-border, transparent);
            border-radius: 2px;
        }

        .monaco-inputbox:focus-within {
            border-color: var(--vscode-focusBorder);
        }

        .monaco-inputbox input {
            flex: 1;
            border: none;
            background: transparent;
            color: var(--vscode-input-foreground);
            font-family: inherit;
            font-size: inherit;
            padding: 3px 4px;
            outline: none;
            min-width: 0;
        }

        .monaco-inputbox input::placeholder {
            color: var(--vscode-input-placeholderForeground);
        }

        /* History button */
        .history-button {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 22px;
            height: 22px;
            cursor: pointer;
            border-radius: 3px;
            flex-shrink: 0;
        }

        .history-button:hover {
            background-color: var(--vscode-toolbar-hoverBackground);
        }

        .history-button .codicon {
            font-size: 14px;
            color: var(--vscode-icon-foreground);
        }

        /* History dropdown */
        .history-dropdown {
            display: none;
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            z-index: 100;
            background-color: var(--vscode-dropdown-background);
            border: 1px solid var(--vscode-dropdown-border);
            border-radius: 3px;
            max-height: 200px;
            overflow-y: auto;
            margin-top: 2px;
        }

        .history-dropdown.visible {
            display: block;
        }

        .history-item {
            display: flex;
            align-items: center;
            padding: 4px 8px;
            cursor: pointer;
            font-size: 13px;
        }

        .history-item:hover,
        .history-item.focused {
            background-color: var(--vscode-list-hoverBackground);
        }

        .history-item .codicon {
            margin-right: 6px;
            font-size: 14px;
            opacity: 0.7;
        }

        .history-item-text {
            flex: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .history-item-remove {
            opacity: 0;
            padding: 2px;
            border-radius: 3px;
        }

        .history-item:hover .history-item-remove {
            opacity: 0.7;
        }

        .history-item-remove:hover {
            opacity: 1;
            background-color: var(--vscode-toolbar-hoverBackground);
        }

        .history-empty {
            padding: 8px;
            text-align: center;
            color: var(--vscode-descriptionForeground);
            font-style: italic;
        }

        /* Tab list - matches VS Code panel tabs */
        .tabs-container {
            display: flex;
            border-bottom: 1px solid var(--vscode-panelSection-border);
            padding: 0 8px;
            flex-shrink: 0;
        }

        .tab {
            display: flex;
            align-items: center;
            padding: 4px 12px;
            cursor: pointer;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0;
            color: var(--vscode-panelTitle-inactiveForeground);
            border-bottom: 1px solid transparent;
            margin-bottom: -1px;
            user-select: none;
        }

        .tab:hover {
            color: var(--vscode-panelTitle-activeForeground);
        }

        .tab.active {
            color: var(--vscode-panelTitle-activeForeground);
            border-bottom-color: var(--vscode-panelTitle-activeBorder);
        }

        .tab:focus {
            outline: 1px solid var(--vscode-focusBorder);
            outline-offset: -1px;
        }

        .tab-count {
            margin-left: 4px;
            padding: 0 4px;
            font-size: 9px;
            min-width: 18px;
            text-align: center;
            border-radius: 8px;
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
        }

        /* Results list - matches VS Code list */
        .results-container {
            flex: 1;
            overflow-y: auto;
            overflow-x: hidden;
        }

        /* List row - exact VS Code list styling */
        .list-row {
            display: flex;
            align-items: center;
            height: 22px;
            padding: 0 12px 0 8px;
            cursor: pointer;
            outline: none;
        }

        .list-row:hover {
            background-color: var(--vscode-list-hoverBackground);
        }

        .list-row:focus,
        .list-row.focused {
            background-color: var(--vscode-list-focusBackground);
            outline: 1px solid var(--vscode-list-focusOutline, transparent);
            outline-offset: -1px;
        }

        .list-row.selected {
            background-color: var(--vscode-list-activeSelectionBackground);
            color: var(--vscode-list-activeSelectionForeground);
        }

        .list-row.selected .description {
            color: var(--vscode-list-activeSelectionForeground);
        }

        /* Group header */
        .list-row.group-header {
            font-weight: 500;
        }

        .list-row.group-header .expand-icon {
            width: 16px;
            height: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 4px;
            flex-shrink: 0;
        }

        .list-row.group-header .expand-icon .codicon {
            font-size: 12px;
            transition: transform 0.1s;
        }

        .list-row.group-header.collapsed .expand-icon .codicon {
            transform: rotate(-90deg);
        }

        .list-row.group-child {
            padding-left: 28px;
        }

        .list-row.group-child.hidden {
            display: none;
        }

        .child-count {
            margin-left: 6px;
            font-size: 11px;
            opacity: 0.7;
        }

        /* File icon */
        .file-icon {
            flex-shrink: 0;
            width: 16px;
            height: 16px;
            margin-right: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .file-icon .codicon {
            font-size: 16px;
        }

        .file-icon img {
            width: 16px;
            height: 16px;
            object-fit: contain;
        }

        /* Label container */
        .label-container {
            flex: 1;
            display: flex;
            align-items: center;
            min-width: 0;
            overflow: hidden;
        }

        .label {
            flex-shrink: 0;
            white-space: nowrap;
        }

        .description {
            margin-left: 6px;
            font-size: 0.9em;
            opacity: 0.8;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex: 1;
            min-width: 0;
            color: var(--vscode-descriptionForeground);
        }

        /* Match highlight */
        .highlight {
            background-color: var(--vscode-editor-findMatchHighlightBackground);
            border-radius: 2px;
        }

        /* Empty state message */
        .message-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 20px;
            color: var(--vscode-descriptionForeground);
            font-size: 13px;
        }

        .message-container .codicon {
            font-size: 24px;
            margin-bottom: 8px;
            opacity: 0.5;
        }

        /* Badge for type */
        .type-badge {
            flex-shrink: 0;
            margin-left: 8px;
            padding: 0 4px;
            font-size: 10px;
            border-radius: 2px;
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
        }

        /* Pinned indicator */
        .pin-icon {
            margin-left: 4px;
            font-size: 12px;
            color: var(--vscode-notificationsWarningIcon-foreground);
        }

        /* Context menu */
        .context-menu {
            position: fixed;
            z-index: 1000;
            background-color: var(--vscode-menu-background);
            border: 1px solid var(--vscode-menu-border);
            border-radius: 5px;
            padding: 4px 0;
            min-width: 160px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        }

        .context-menu-item {
            display: flex;
            align-items: center;
            padding: 4px 12px;
            cursor: pointer;
            font-size: 13px;
            color: var(--vscode-menu-foreground);
        }

        .context-menu-item:hover {
            background-color: var(--vscode-menu-selectionBackground);
            color: var(--vscode-menu-selectionForeground);
        }

        .context-menu-item .codicon {
            margin-right: 8px;
            font-size: 14px;
        }

        .context-menu-separator {
            height: 1px;
            margin: 4px 0;
            background-color: var(--vscode-menu-separatorBackground);
        }

        /* Pinned section */
        .pinned-section {
            border-bottom: 1px solid var(--vscode-panelSection-border);
            padding-bottom: 4px;
            margin-bottom: 4px;
        }

        .section-header {
            padding: 4px 8px;
            font-size: 11px;
            text-transform: uppercase;
            color: var(--vscode-descriptionForeground);
            font-weight: 500;
        }

        /* Scrollbar styling */
        ::-webkit-scrollbar {
            width: 10px;
            height: 10px;
        }

        ::-webkit-scrollbar-track {
            background: transparent;
        }

        ::-webkit-scrollbar-thumb {
            background: var(--vscode-scrollbarSlider-background);
            border-radius: 0;
        }

        ::-webkit-scrollbar-thumb:hover {
            background: var(--vscode-scrollbarSlider-hoverBackground);
        }

        ::-webkit-scrollbar-thumb:active {
            background: var(--vscode-scrollbarSlider-activeBackground);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="search-header">
            <div class="search-widget">
                <div class="search-row" style="position: relative;">
                    <div class="history-button" id="historyButton" title="Search History" tabindex="0" role="button" aria-haspopup="listbox" aria-expanded="false">
                        <i class="codicon codicon-history"></i>
                    </div>
                    <div class="monaco-inputbox">
                        <input type="text" id="searchInput" placeholder="Search" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="Search files, folders and symbols" />
                    </div>
                    <div class="history-dropdown" id="historyDropdown" role="listbox" aria-label="Search history"></div>
                </div>
            </div>
        </div>

        <div class="tabs-container" role="tablist" aria-label="Search categories">
            <div class="tab active" data-tab="all" role="tab" tabindex="0" aria-selected="true" aria-controls="results">All<span class="tab-count" id="countAll">0</span></div>
            <div class="tab" data-tab="files" role="tab" tabindex="-1" aria-selected="false" aria-controls="results">Files<span class="tab-count" id="countFiles">0</span></div>
            <div class="tab" data-tab="folders" role="tab" tabindex="-1" aria-selected="false" aria-controls="results">Folders<span class="tab-count" id="countFolders">0</span></div>
            <div class="tab" data-tab="symbols" role="tab" tabindex="-1" aria-selected="false" aria-controls="results">Symbols<span class="tab-count" id="countSymbols">0</span></div>
            <div class="tab" data-tab="recent" role="tab" tabindex="-1" aria-selected="false" aria-controls="results">Recent<span class="tab-count" id="countRecent">0</span></div>
        </div>

        <div class="results-container" id="results" role="listbox" aria-label="Search results">
            <div class="message-container">
                <i class="codicon codicon-search"></i>
                <span>Search files, folders and symbols</span>
            </div>
        </div>
    </div>

    <!-- Context Menu -->
    <div class="context-menu" id="contextMenu" style="display: none;">
        <div class="context-menu-item" data-action="open"><i class="codicon codicon-go-to-file"></i>Open</div>
        <div class="context-menu-item" data-action="openToSide"><i class="codicon codicon-split-horizontal"></i>Open to Side</div>
        <div class="context-menu-separator"></div>
        <div class="context-menu-item" data-action="pin"><i class="codicon codicon-pin"></i>Pin</div>
        <div class="context-menu-separator"></div>
        <div class="context-menu-item" data-action="copyPath"><i class="codicon codicon-copy"></i>Copy Path</div>
        <div class="context-menu-item" data-action="copyRelativePath"><i class="codicon codicon-file-symlink-file"></i>Copy Relative Path</div>
        <div class="context-menu-separator"></div>
        <div class="context-menu-item" data-action="revealInExplorer"><i class="codicon codicon-folder-opened"></i>Reveal in Explorer</div>
    </div>

    <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();

        // Elements
        const searchInput = document.getElementById('searchInput');
        const resultsContainer = document.getElementById('results');
        const tabs = document.querySelectorAll('.tab');
        const historyButton = document.getElementById('historyButton');
        const historyDropdown = document.getElementById('historyDropdown');

        // State
        let currentTab = 'all';
        let focusedIndex = -1;
        let results = [];
        let allResults = { all: [], files: [], folders: [], symbols: [], recent: [] };
        let pinnedFiles = [];
        let searchHistory = [];
        let historyFocusIndex = -1;
        const MAX_HISTORY = 50;
        const collapsedGroups = new Set();

        // Context menu
        const contextMenu = document.getElementById('contextMenu');
        let contextMenuTarget = null;

        // Restore state
        const state = vscode.getState() || {};
        if (state.query) searchInput.value = state.query;
        if (state.tab) {
            currentTab = state.tab;
            tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === currentTab));
        }
        if (state.history) {
            searchHistory = state.history;
        }

        // History functions
        function addToHistory(query) {
            if (!query || !query.trim()) return;
            query = query.trim();

            // Remove if already exists
            const existingIndex = searchHistory.indexOf(query);
            if (existingIndex !== -1) {
                searchHistory.splice(existingIndex, 1);
            }

            // Add to front
            searchHistory.unshift(query);

            // Limit to MAX_HISTORY
            if (searchHistory.length > MAX_HISTORY) {
                searchHistory = searchHistory.slice(0, MAX_HISTORY);
            }

            saveState();
        }

        function removeFromHistory(index) {
            searchHistory.splice(index, 1);
            saveState();
            renderHistory();
        }

        function renderHistory() {
            if (searchHistory.length === 0) {
                historyDropdown.innerHTML = '<div class="history-empty">No search history</div>';
                return;
            }

            historyDropdown.innerHTML = searchHistory.map((item, i) => {
                const focused = i === historyFocusIndex ? ' focused' : '';
                return '<div class="history-item' + focused + '" data-index="' + i + '" role="option" tabindex="-1">' +
                    '<i class="codicon codicon-history" aria-hidden="true"></i>' +
                    '<span class="history-item-text">' + escapeHtml(item) + '</span>' +
                    '<span class="history-item-remove" title="Remove" data-remove="' + i + '">' +
                        '<i class="codicon codicon-close"></i>' +
                    '</span>' +
                '</div>';
            }).join('');

            // Add click handlers
            historyDropdown.querySelectorAll('.history-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    if (e.target.closest('.history-item-remove')) {
                        e.stopPropagation();
                        removeFromHistory(parseInt(item.dataset.index));
                        return;
                    }
                    const query = searchHistory[parseInt(item.dataset.index)];
                    searchInput.value = query;
                    hideHistory();
                    vscode.postMessage({ command: 'search', query });
                    saveState();
                });
            });
        }

        function showHistory() {
            historyFocusIndex = -1;
            renderHistory();
            historyDropdown.classList.add('visible');
            historyButton.setAttribute('aria-expanded', 'true');
        }

        function hideHistory() {
            historyDropdown.classList.remove('visible');
            historyButton.setAttribute('aria-expanded', 'false');
            historyFocusIndex = -1;
        }

        function isHistoryVisible() {
            return historyDropdown.classList.contains('visible');
        }

        // History button click
        historyButton.addEventListener('click', () => {
            if (isHistoryVisible()) {
                hideHistory();
            } else {
                showHistory();
            }
        });

        // History button keyboard
        historyButton.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (isHistoryVisible()) {
                    hideHistory();
                } else {
                    showHistory();
                }
            } else if (e.key === 'Escape') {
                hideHistory();
            }
        });

        // History dropdown keyboard navigation
        historyDropdown.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                historyFocusIndex = Math.min(historyFocusIndex + 1, searchHistory.length - 1);
                renderHistory();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                historyFocusIndex = Math.max(historyFocusIndex - 1, 0);
                renderHistory();
            } else if (e.key === 'Enter' && historyFocusIndex >= 0) {
                e.preventDefault();
                const query = searchHistory[historyFocusIndex];
                searchInput.value = query;
                hideHistory();
                vscode.postMessage({ command: 'search', query });
                saveState();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                hideHistory();
                searchInput.focus();
            }
        });

        // Close history when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-row')) {
                hideHistory();
            }
        });

        // Tab switching
        const tabOrder = ['all', 'files', 'folders', 'symbols', 'recent'];

        function switchTab(tabName) {
            tabs.forEach(t => {
                const isActive = t.dataset.tab === tabName;
                t.classList.toggle('active', isActive);
                t.setAttribute('aria-selected', isActive);
                t.setAttribute('tabindex', isActive ? '0' : '-1');
            });
            currentTab = tabName;
            focusedIndex = (allResults[currentTab]?.length > 0) ? 0 : -1;
            saveState();
            renderResults();
        }

        tabs.forEach(tab => {
            tab.addEventListener('click', () => switchTab(tab.dataset.tab));

            // Keyboard navigation for tabs
            tab.addEventListener('keydown', (e) => {
                const currentIndex = tabOrder.indexOf(tab.dataset.tab);
                let newIndex = currentIndex;

                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    newIndex = (currentIndex + 1) % tabOrder.length;
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    newIndex = (currentIndex - 1 + tabOrder.length) % tabOrder.length;
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    newIndex = 0;
                } else if (e.key === 'End') {
                    e.preventDefault();
                    newIndex = tabOrder.length - 1;
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    switchTab(tab.dataset.tab);
                    return;
                }

                if (newIndex !== currentIndex) {
                    const newTab = document.querySelector('[data-tab="' + tabOrder[newIndex] + '"]');
                    if (newTab) {
                        switchTab(tabOrder[newIndex]);
                        newTab.focus();
                    }
                }
            });
        });

        // Search input
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                saveState();
                vscode.postMessage({ command: 'search', query: searchInput.value });
            }, 150);
        });

        // Keyboard navigation for results
        searchInput.addEventListener('keydown', (e) => {
            const pageSize = 10;

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    focusResult(focusedIndex + 1);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    focusResult(focusedIndex - 1);
                    break;
                case 'Enter':
                    if (focusedIndex >= 0) {
                        e.preventDefault();
                        addToHistory(searchInput.value);
                        vscode.postMessage({ command: 'open', resultIndex: focusedIndex, tab: currentTab });
                    }
                    break;
                case 'Home':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        focusResult(0);
                    }
                    break;
                case 'End':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        focusResult(results.length - 1);
                    }
                    break;
                case 'PageDown':
                    e.preventDefault();
                    focusResult(focusedIndex + pageSize);
                    break;
                case 'PageUp':
                    e.preventDefault();
                    focusResult(focusedIndex - pageSize);
                    break;
                case 'Escape':
                    e.preventDefault();
                    searchInput.value = '';
                    saveState();
                    vscode.postMessage({ command: 'search', query: '' });
                    break;
            }
        });

        function saveState() {
            vscode.setState({
                query: searchInput.value,
                tab: currentTab,
                history: searchHistory
            });
        }

        function focusResult(index) {
            if (results.length === 0) return;
            focusedIndex = Math.max(0, Math.min(index, results.length - 1));
            renderResults();

            const focused = resultsContainer.querySelector('.list-row.focused');
            if (focused) focused.scrollIntoView({ block: 'nearest' });

            // Preview
            vscode.postMessage({ command: 'preview', resultIndex: focusedIndex, tab: currentTab });
        }

        function focusRowElement(index) {
            const row = document.getElementById('result-' + Math.max(0, Math.min(index, results.length - 1)));
            if (row) row.focus();
        }

        function getIconHtml(result) {
            // If we have a theme icon URI, use an img tag
            if (result.iconUri) {
                return '<img src="' + result.iconUri + '" alt="" />';
            }

            // Fallback to codicons
            let iconClass = 'codicon-file';
            if (result.type === 'folder') {
                iconClass = 'codicon-folder';
            } else if (result.type === 'symbol') {
                const map = {
                    'symbol-class': 'codicon-symbol-class',
                    'symbol-method': 'codicon-symbol-method',
                    'symbol-function': 'codicon-symbol-method',
                    'symbol-variable': 'codicon-symbol-variable',
                    'symbol-interface': 'codicon-symbol-interface',
                    'symbol-enum': 'codicon-symbol-enum',
                    'symbol-property': 'codicon-symbol-property',
                    'symbol-field': 'codicon-symbol-field',
                    'symbol-constant': 'codicon-symbol-constant',
                    'symbol-namespace': 'codicon-symbol-namespace'
                };
                iconClass = map[result.iconPath] || 'codicon-symbol-misc';
            }
            return '<i class="codicon ' + iconClass + '"></i>';
        }

        function escapeHtml(s) {
            return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        }

        function highlightMatches(text, indices) {
            if (!indices?.length) return escapeHtml(text);
            let result = '';
            let last = 0;
            for (const i of indices) {
                result += escapeHtml(text.slice(last, i));
                result += '<span class="highlight">' + escapeHtml(text[i]) + '</span>';
                last = i + 1;
            }
            return result + escapeHtml(text.slice(last));
        }

        function renderResults() {
            results = allResults[currentTab] || [];

            if (results.length === 0) {
                if (searchInput.value) {
                    resultsContainer.innerHTML = '<div class="message-container"><i class="codicon codicon-search"></i><span>No results found</span></div>';
                } else {
                    resultsContainer.innerHTML = '<div class="message-container"><i class="codicon codicon-search"></i><span>Search files, folders and symbols</span></div>';
                }
                return;
            }

            // Track which file groups are collapsed
            let currentFileUri = null;

            resultsContainer.innerHTML = results.map((r, i) => {
                const iconHtml = getIconHtml(r);
                const focused = i === focusedIndex ? ' focused' : '';
                const selected = i === focusedIndex ? 'true' : 'false';

                // Check if this is a group header
                if (r.isGroupHeader) {
                    currentFileUri = r.fileUri;
                    const collapsed = collapsedGroups.has(r.fileUri);
                    const ariaLabel = r.label + ' with ' + r.childCount + ' symbols';
                    return '<div class="list-row group-header' + focused + (collapsed ? ' collapsed' : '') + '" id="result-' + i + '" data-index="' + i + '" data-file-uri="' + escapeHtml(r.fileUri || '') + '" role="option" tabindex="-1" aria-selected="' + selected + '" aria-label="' + escapeHtml(ariaLabel) + '" aria-expanded="' + (!collapsed) + '">' +
                        '<div class="expand-icon" aria-hidden="true"><i class="codicon codicon-chevron-down"></i></div>' +
                        '<div class="file-icon" aria-hidden="true">' + iconHtml + '</div>' +
                        '<div class="label-container">' +
                            '<span class="label">' + escapeHtml(r.label) + '</span>' +
                            '<span class="description">' + escapeHtml(r.description || '') + '</span>' +
                        '</div>' +
                        '<span class="child-count">' + r.childCount + '</span>' +
                    '</div>';
                }

                // Check if this is a child of a collapsed group
                const isChild = currentFileUri && r.fileUri === currentFileUri;
                const isHidden = isChild && collapsedGroups.has(currentFileUri);

                // Reset currentFileUri if this result is from a different file
                if (r.fileUri !== currentFileUri) {
                    currentFileUri = null;
                }

                const label = highlightMatches(r.label, r.matchIndices);
                const typeBadge = currentTab === 'all' ? '<span class="type-badge">' + r.type + '</span>' : '';
                const pinIcon = r.isPinned ? '<i class="codicon codicon-pinned pin-icon" title="Pinned"></i>' : '';
                const ariaLabel = r.label + (r.description ? ', ' + r.description : '') + (currentTab === 'all' ? ', ' + r.type : '') + (r.isPinned ? ', pinned' : '');
                const childClass = isChild ? ' group-child' : '';
                const hiddenClass = isHidden ? ' hidden' : '';

                return '<div class="list-row' + focused + childClass + hiddenClass + '" id="result-' + i + '" data-index="' + i + '" data-file-uri="' + escapeHtml(r.fileUri || '') + '" role="option" tabindex="-1" aria-selected="' + selected + '" aria-label="' + escapeHtml(ariaLabel) + '">' +
                    '<div class="file-icon" aria-hidden="true">' + iconHtml + '</div>' +
                    '<div class="label-container">' +
                        '<span class="label">' + label + '</span>' +
                        pinIcon +
                        '<span class="description">' + escapeHtml(r.description || '') + '</span>' +
                    '</div>' +
                    typeBadge +
                '</div>';
            }).join('');

            // Update aria-activedescendant on results container
            if (focusedIndex >= 0) {
                resultsContainer.setAttribute('aria-activedescendant', 'result-' + focusedIndex);
            } else {
                resultsContainer.removeAttribute('aria-activedescendant');
            }

            // Click, right-click, and keyboard handlers for list rows
            resultsContainer.querySelectorAll('.list-row').forEach(row => {
                const idx = parseInt(row.dataset.index);
                const result = results[idx];

                // Right-click context menu
                row.addEventListener('contextmenu', (e) => {
                    if (result && result.type !== 'folder') {
                        showContextMenu(e, result, idx);
                    }
                });

                row.addEventListener('click', (e) => {
                    focusedIndex = idx;

                    // Handle group header toggle
                    if (row.classList.contains('group-header')) {
                        const fileUri = row.dataset.fileUri;
                        if (collapsedGroups.has(fileUri)) {
                            collapsedGroups.delete(fileUri);
                        } else {
                            collapsedGroups.add(fileUri);
                        }
                        renderResults();
                        return;
                    }

                    addToHistory(searchInput.value);
                    renderResults();
                    vscode.postMessage({ command: 'open', resultIndex: idx, tab: currentTab });
                });

                row.addEventListener('keydown', (e) => {
                    const idx = parseInt(row.dataset.index);
                    const pageSize = 10;

                    switch (e.key) {
                        case 'ArrowDown':
                            e.preventDefault();
                            focusResult(idx + 1);
                            focusRowElement(idx + 1);
                            break;
                        case 'ArrowUp':
                            e.preventDefault();
                            if (idx === 0) {
                                searchInput.focus();
                            } else {
                                focusResult(idx - 1);
                                focusRowElement(idx - 1);
                            }
                            break;
                        case 'Enter':
                        case ' ':
                            e.preventDefault();
                            // Handle group header toggle
                            if (row.classList.contains('group-header')) {
                                const fileUri = row.dataset.fileUri;
                                if (collapsedGroups.has(fileUri)) {
                                    collapsedGroups.delete(fileUri);
                                } else {
                                    collapsedGroups.add(fileUri);
                                }
                                renderResults();
                                return;
                            }
                            addToHistory(searchInput.value);
                            vscode.postMessage({ command: 'open', resultIndex: idx, tab: currentTab });
                            break;
                        case 'Home':
                            e.preventDefault();
                            focusResult(0);
                            focusRowElement(0);
                            break;
                        case 'End':
                            e.preventDefault();
                            focusResult(results.length - 1);
                            focusRowElement(results.length - 1);
                            break;
                        case 'PageDown':
                            e.preventDefault();
                            focusResult(idx + pageSize);
                            focusRowElement(Math.min(idx + pageSize, results.length - 1));
                            break;
                        case 'PageUp':
                            e.preventDefault();
                            focusResult(idx - pageSize);
                            focusRowElement(Math.max(idx - pageSize, 0));
                            break;
                        case 'Escape':
                            e.preventDefault();
                            searchInput.focus();
                            break;
                    }
                });
            });
        }

        function updateCounts() {
            document.getElementById('countAll').textContent = allResults.all.length;
            document.getElementById('countFiles').textContent = allResults.files.length;
            document.getElementById('countFolders').textContent = allResults.folders.length;
            document.getElementById('countSymbols').textContent = allResults.symbols.length;
            document.getElementById('countRecent').textContent = allResults.recent?.length || 0;
        }

        // Context menu functions
        function showContextMenu(e, result, index) {
            e.preventDefault();
            contextMenuTarget = { result, index };

            // Update pin text based on current state
            const pinItem = contextMenu.querySelector('[data-action="pin"]');
            if (result.isPinned) {
                pinItem.innerHTML = '<i class="codicon codicon-pinned"></i>Unpin';
                pinItem.dataset.action = 'unpin';
            } else {
                pinItem.innerHTML = '<i class="codicon codicon-pin"></i>Pin';
                pinItem.dataset.action = 'pin';
            }

            // Position and show menu
            contextMenu.style.left = e.clientX + 'px';
            contextMenu.style.top = e.clientY + 'px';
            contextMenu.style.display = 'block';

            // Adjust if off screen
            const rect = contextMenu.getBoundingClientRect();
            if (rect.right > window.innerWidth) {
                contextMenu.style.left = (window.innerWidth - rect.width - 5) + 'px';
            }
            if (rect.bottom > window.innerHeight) {
                contextMenu.style.top = (window.innerHeight - rect.height - 5) + 'px';
            }
        }

        function hideContextMenu() {
            contextMenu.style.display = 'none';
            contextMenuTarget = null;
        }

        // Context menu event handlers
        document.addEventListener('click', hideContextMenu);
        document.addEventListener('contextmenu', (e) => {
            if (!e.target.closest('.list-row')) {
                hideContextMenu();
            }
        });

        contextMenu.addEventListener('click', (e) => {
            const item = e.target.closest('.context-menu-item');
            if (!item || !contextMenuTarget) return;

            const action = item.dataset.action;
            const { result, index } = contextMenuTarget;

            switch (action) {
                case 'open':
                    vscode.postMessage({ command: 'open', resultIndex: index, tab: currentTab });
                    break;
                case 'openToSide':
                    vscode.postMessage({ command: 'openToSide', resultIndex: index, tab: currentTab });
                    break;
                case 'pin':
                    vscode.postMessage({ command: 'pin', fileUri: result.fileUri });
                    break;
                case 'unpin':
                    vscode.postMessage({ command: 'unpin', fileUri: result.fileUri });
                    break;
                case 'copyPath':
                    vscode.postMessage({ command: 'copyPath', fileUri: result.fileUri, relative: false });
                    break;
                case 'copyRelativePath':
                    vscode.postMessage({ command: 'copyPath', fileUri: result.fileUri, relative: true });
                    break;
                case 'revealInExplorer':
                    vscode.postMessage({ command: 'revealInExplorer', fileUri: result.fileUri });
                    break;
            }

            hideContextMenu();
        });

        // Messages from extension
        window.addEventListener('message', e => {
            const msg = e.data;
            switch (msg.command) {
                case 'results':
                    allResults = { ...allResults, ...msg.results };
                    focusedIndex = allResults[currentTab]?.length > 0 ? 0 : -1;
                    updateCounts();
                    renderResults();
                    break;
                case 'recent':
                    allResults.recent = msg.results || [];
                    updateCounts();
                    if (currentTab === 'recent') {
                        renderResults();
                    }
                    break;
                case 'pinned':
                    pinnedFiles = msg.results || [];
                    // Update pinned status in current results
                    updateCounts();
                    renderResults();
                    break;
            }
        });

        // Focus search input
        searchInput.focus();

        // Request recent files
        vscode.postMessage({ command: 'getRecent' });

        // Trigger search if we have a saved query
        if (searchInput.value) {
            vscode.postMessage({ command: 'search', query: searchInput.value });
        }
    </script>
</body>
</html>`;
}

function getNonce() {
    let text = '';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return text;
}
