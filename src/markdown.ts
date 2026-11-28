import * as vscode from 'vscode';

/**
 * The only commands hover markdown is allowed to invoke. Using an allow-list
 * (instead of `isTrusted = true`) means a crafted class name in an untrusted
 * workspace can never smuggle in a link to an arbitrary VS Code command.
 */
export const HOVER_COMMANDS = [
    'classSpy.openFile',
    'classSpy.editStyle',
    'classSpy.createClassDefinition',
];

export function createHoverMarkdown(): vscode.MarkdownString {
    const md = new vscode.MarkdownString();
    md.isTrusted = { enabledCommands: HOVER_COMMANDS };
    md.supportHtml = false;
    return md;
}

/**
 * Render text as an inline code span that cannot be broken out of,
 * whatever backticks or markdown it contains.
 */
export function inlineCode(text: string): string {
    const clean = text.replace(/[\r\n]+/g, ' ');
    let longest = 0;
    for (const run of clean.match(/`+/g) ?? []) {
        longest = Math.max(longest, run.length);
    }
    const fence = '`'.repeat(longest + 1);
    const pad = clean.startsWith('`') || clean.endsWith('`') ? ' ' : '';
    return `${fence}${pad}${clean}${pad}${fence}`;
}

/** Escape text so it renders literally in markdown (used for file names). */
export function escapeMarkdown(text: string): string {
    return text.replace(/([\\`*_{}[\]()#+\-.!|<>~])/g, '\\$1');
}

export function commandLink(label: string, command: string, args: unknown[]): string {
    return `[${label}](command:${command}?${encodeURIComponent(JSON.stringify(args))})`;
}
