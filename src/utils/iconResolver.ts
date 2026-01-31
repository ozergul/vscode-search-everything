import * as vscode from 'vscode';
import * as path from 'path';

interface IconDefinition {
    iconPath?: string;
    fontCharacter?: string;
    fontColor?: string;
}

interface IconThemeDocument {
    iconDefinitions?: Record<string, IconDefinition>;
    file?: string;
    folder?: string;
    folderExpanded?: string;
    folderNames?: Record<string, string>;
    folderNamesExpanded?: Record<string, string>;
    fileExtensions?: Record<string, string>;
    fileNames?: Record<string, string>;
    languageIds?: Record<string, string>;
    light?: {
        fileExtensions?: Record<string, string>;
        fileNames?: Record<string, string>;
        folderNames?: Record<string, string>;
    };
    highContrast?: {
        fileExtensions?: Record<string, string>;
        fileNames?: Record<string, string>;
    };
}

export class IconResolver {
    private themePath: string | null = null;
    private definitions: Map<string, string> = new Map();
    private fileExtensions: Map<string, string> = new Map();
    private fileNames: Map<string, string> = new Map();
    private folderNames: Map<string, string> = new Map();
    private defaultFileIcon: string | null = null;
    private defaultFolderIcon: string | null = null;
    private initialized = false;

    async initialize(): Promise<void> {
        this.definitions.clear();
        this.fileExtensions.clear();
        this.fileNames.clear();
        this.folderNames.clear();
        this.defaultFileIcon = null;
        this.defaultFolderIcon = null;
        this.themePath = null;
        this.initialized = false;

        const iconThemeId = vscode.workspace.getConfiguration('workbench').get<string>('iconTheme');
        if (!iconThemeId) {
            console.log('No icon theme configured');
            return;
        }

        console.log('Looking for icon theme:', iconThemeId);

        // Search all extensions for this icon theme
        for (const ext of vscode.extensions.all) {
            const iconThemes = ext.packageJSON?.contributes?.iconThemes as Array<{ id: string; path: string }> | undefined;
            if (!iconThemes) continue;

            for (const theme of iconThemes) {
                if (theme.id === iconThemeId) {
                    const themePath = path.join(ext.extensionPath, theme.path);
                    console.log('Found icon theme at:', themePath);
                    await this.loadTheme(themePath);
                    return;
                }
            }
        }

        console.log('Icon theme not found:', iconThemeId);
    }

    private async loadTheme(themePath: string): Promise<void> {
        try {
            const uri = vscode.Uri.file(themePath);
            const content = await vscode.workspace.fs.readFile(uri);
            const json: IconThemeDocument = JSON.parse(content.toString());

            this.themePath = path.dirname(themePath);
            console.log('Theme base path:', this.themePath);

            // Load icon definitions
            if (json.iconDefinitions) {
                for (const [key, def] of Object.entries(json.iconDefinitions)) {
                    if (def.iconPath) {
                        const iconPath = path.isAbsolute(def.iconPath)
                            ? def.iconPath
                            : path.join(this.themePath, def.iconPath);
                        this.definitions.set(key, iconPath);
                    }
                }
                console.log('Loaded', this.definitions.size, 'icon definitions');
            }

            // Default icons
            if (json.file && this.definitions.has(json.file)) {
                this.defaultFileIcon = this.definitions.get(json.file)!;
            } else if (json.file) {
                // Some themes use the key directly as a reference
                const possiblePath = path.join(this.themePath, json.file + '.svg');
                this.defaultFileIcon = possiblePath;
            }

            if (json.folder && this.definitions.has(json.folder)) {
                this.defaultFolderIcon = this.definitions.get(json.folder)!;
            }

            // File extensions
            if (json.fileExtensions) {
                for (const [ext, key] of Object.entries(json.fileExtensions)) {
                    const iconPath = this.definitions.get(key);
                    if (iconPath) {
                        this.fileExtensions.set(ext.toLowerCase(), iconPath);
                    }
                }
            }

            // File names
            if (json.fileNames) {
                for (const [name, key] of Object.entries(json.fileNames)) {
                    const iconPath = this.definitions.get(key);
                    if (iconPath) {
                        this.fileNames.set(name.toLowerCase(), iconPath);
                    }
                }
            }

            // Folder names
            if (json.folderNames) {
                for (const [name, key] of Object.entries(json.folderNames)) {
                    const iconPath = this.definitions.get(key);
                    if (iconPath) {
                        this.folderNames.set(name.toLowerCase(), iconPath);
                    }
                }
            }

            this.initialized = true;
            console.log('Icon theme loaded successfully');
            console.log('- File extensions:', this.fileExtensions.size);
            console.log('- File names:', this.fileNames.size);
            console.log('- Folder names:', this.folderNames.size);
            console.log('- Default file icon:', this.defaultFileIcon ? 'yes' : 'no');
            console.log('- Default folder icon:', this.defaultFolderIcon ? 'yes' : 'no');

        } catch (error) {
            console.error('Failed to load icon theme:', error);
        }
    }

    getFileIconPath(fileName: string): string | null {
        if (!this.initialized) return null;

        const lower = fileName.toLowerCase();

        // 1. Check exact file name
        if (this.fileNames.has(lower)) {
            return this.fileNames.get(lower)!;
        }

        // 2. Check extensions (from most specific to least)
        const parts = lower.split('.');
        for (let i = 1; i < parts.length; i++) {
            const ext = parts.slice(i).join('.');
            if (this.fileExtensions.has(ext)) {
                return this.fileExtensions.get(ext)!;
            }
        }

        // 3. Check single extension
        const lastDot = lower.lastIndexOf('.');
        if (lastDot > 0) {
            const ext = lower.substring(lastDot + 1);
            if (this.fileExtensions.has(ext)) {
                return this.fileExtensions.get(ext)!;
            }
        }

        // 4. Default file icon
        return this.defaultFileIcon;
    }

    getFolderIconPath(folderName: string): string | null {
        if (!this.initialized) return null;

        const lower = folderName.toLowerCase();

        // Check folder name
        if (this.folderNames.has(lower)) {
            return this.folderNames.get(lower)!;
        }

        // Default folder icon
        return this.defaultFolderIcon;
    }

    getWebviewUri(webview: vscode.Webview, iconPath: string): vscode.Uri {
        return webview.asWebviewUri(vscode.Uri.file(iconPath));
    }

    isInitialized(): boolean {
        return this.initialized;
    }
}
