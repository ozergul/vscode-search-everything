# Search Everything

WebStorm-style universal search for VS Code using native TreeViews.

## Features

- **Native VS Code UI** - Uses TreeView, no custom webview
- **4 Collapsible Sections** - All Results / Files / Folders / Symbols
- **Fuzzy Matching** - Type `extts` to find `extension.ts`
- **Quick Search** - Click search icon or use keyboard shortcut

## Usage

1. Click the **Search Everything** icon in the activity bar
2. Click the **search icon** (🔍) in the view title bar
3. Type your search query in the input box
4. Results appear in collapsible sections

### Sections

| Section | Description |
|---------|-------------|
| All Results | Combined files, folders, and symbols |
| Files | Only file matches |
| Folders | Only folder matches |
| Symbols | Functions, classes, variables, etc. |

### Commands

| Command | Description |
|---------|-------------|
| `Search Everything` | Open search input |
| `Clear Search` | Clear all results |
| `Refresh` | Refresh search cache |

### Keyboard Shortcuts

- `Cmd+Shift+F` (Mac) / `Ctrl+Shift+F` (Windows) - Open search when sidebar focused

## Requirements

- VS Code 1.108.1 or higher
- For symbol search: A language server must be active

## Release Notes

### 0.0.1

Initial release:
- Native TreeView UI
- File, folder, and symbol search
- Fuzzy matching
- Collapsible sections for each type
