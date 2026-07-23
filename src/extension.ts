import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { CssHoverProvider } from './hoverProvider';
import { CssUsageHoverProvider } from './cssUsageHoverProvider';
import { CreateClassCodeActionProvider } from './createClassCodeActionProvider';
import { createClassDefinition } from './createClassCommand';
import { CssDefinitionProvider } from './definitionProvider';

export function activate(context: vscode.ExtensionContext) {
    const outputChannel = vscode.window.createOutputChannel('Class Spy');
    context.subscriptions.push(outputChannel);

    const indexer = new CssIndexer();
    indexer.setLogger(outputChannel);
    const hoverProvider = new CssHoverProvider(indexer);

    const selector: vscode.DocumentSelector = [
        { scheme: 'file', language: 'html' },
        { scheme: 'file', language: 'javascript' },
        { scheme: 'file', language: 'typescript' },
        { scheme: 'file', language: 'javascriptreact' },
        { scheme: 'file', language: 'typescriptreact' },
        { scheme: 'file', language: 'vue' },
        { scheme: 'file', language: 'svelte' },
        { scheme: 'file', language: 'astro' },
        { scheme: 'file', language: 'angular' },
        { scheme: 'untitled', language: 'html' },
        { scheme: 'untitled', language: 'javascript' },
        { scheme: 'untitled', language: 'typescript' },
        { scheme: 'untitled', language: 'javascriptreact' },
        { scheme: 'untitled', language: 'typescriptreact' },
        { scheme: 'untitled', language: 'vue' },
        { scheme: 'untitled', language: 'svelte' },
        { scheme: 'untitled', language: 'astro' },
        { scheme: 'untitled', language: 'angular' },
    ];

    context.subscriptions.push(
        vscode.languages.registerHoverProvider(selector, hoverProvider)
    );

    const codeActionProvider = new CreateClassCodeActionProvider(indexer);
    context.subscriptions.push(
        vscode.languages.registerCodeActionsProvider(selector, codeActionProvider)
    );

    const definitionProvider = new CssDefinitionProvider(indexer);
    context.subscriptions.push(
        vscode.languages.registerDefinitionProvider(selector, definitionProvider)
    );

    const cssSelector: vscode.DocumentSelector = [
        { scheme: 'file', language: 'css' },
        { scheme: 'file', language: 'scss' },
        { scheme: 'file', language: 'sass' },
        { scheme: 'file', language: 'less' },
        { scheme: 'untitled', language: 'css' },
        { scheme: 'untitled', language: 'scss' },
        { scheme: 'untitled', language: 'sass' },
        { scheme: 'untitled', language: 'less' },
    ];
    const cssUsageProvider = new CssUsageHoverProvider(indexer);
    context.subscriptions.push(
        vscode.languages.registerHoverProvider(cssSelector, cssUsageProvider)
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('classSpy.openFile', (uri: string, line: number) => {
            const docUri = vscode.Uri.parse(uri);
            vscode.window.showTextDocument(docUri, {
                selection: new vscode.Range(new vscode.Position(line, 0), new vscode.Position(line, 0)),
                viewColumn: vscode.ViewColumn.Beside,
                preview: false
            }).then(editor => {
                const pos = new vscode.Position(line, 0);
                editor.revealRange(
                    new vscode.Range(pos, pos),
                    vscode.TextEditorRevealType.InCenterIfOutsideViewport
                );
            });
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('classSpy.editStyle', async (
            uri: string,
            startLine: number,
            startChar: number,
            endLine: number,
            endChar: number
        ) => {
            const docUri = vscode.Uri.parse(uri);

            const editor = await vscode.window.showTextDocument(docUri, {
                viewColumn: vscode.ViewColumn.Beside,
                preview: false
            });

            const targetRange = new vscode.Range(
                new vscode.Position(startLine, startChar),
                new vscode.Position(endLine, endChar)
            );

            editor.selection = new vscode.Selection(targetRange.start, targetRange.end);

            editor.revealRange(
                targetRange,
                vscode.TextEditorRevealType.InCenterIfOutsideViewport
            );
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('classSpy.refreshIndex', () => {
            indexer.refresh();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('classSpy.createClassDefinition', (
            className: string,
            documentUriStr?: string,
            targetUriStr?: string
        ) => {
            createClassDefinition(indexer, className, documentUriStr, targetUriStr);
        })
    );

    indexer.activate(context);
}

export function deactivate() {}
