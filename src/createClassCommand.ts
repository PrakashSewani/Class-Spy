import * as vscode from 'vscode';
import { CssIndexer } from './cssIndexer';
import { findImportedStylesheets } from './importResolver';

export async function createClassDefinition(
    indexer: CssIndexer,
    className: string,
    documentUriStr?: string,
    targetUriStr?: string,
    /** Full selector for the rule; defaults to `.className`. */
    selector?: string
): Promise<void> {
    let targetUri: vscode.Uri | undefined;

    if (targetUriStr) {
        targetUri = vscode.Uri.parse(targetUriStr);
    } else if (documentUriStr) {
        const documentUri = vscode.Uri.parse(documentUriStr);
        let document: vscode.TextDocument;
        try {
            document = await vscode.workspace.openTextDocument(documentUri);
        } catch {
            vscode.window.showErrorMessage(`Could not open source file for ${documentUriStr}.`);
            return;
        }

        const imports = findImportedStylesheets(document);
        if (imports.length === 0) {
            vscode.window.showInformationMessage('No imported stylesheet was found for this file.');
            return;
        }

        if (imports.length === 1) {
            targetUri = imports[0].uri;
        } else {
            const pick = await vscode.window.showQuickPick(
                imports.map((i): vscode.QuickPickItem & { uri: vscode.Uri } => ({
                    label: i.displayPath,
                    uri: i.uri
                })),
                { placeHolder: 'Select stylesheet to add the definition' }
            );
            if (!pick) return;
            targetUri = pick.uri;
        }
    } else {
        vscode.window.showErrorMessage('Could not determine where to create the class definition.');
        return;
    }

    if (!targetUri) return;

    let document: vscode.TextDocument;
    try {
        document = await vscode.workspace.openTextDocument(targetUri);
    } catch {
        vscode.window.showErrorMessage(`Could not open ${vscode.workspace.asRelativePath(targetUri)}.`);
        return;
    }

    const editor = await vscode.workspace.openTextDocument(targetUri).then(doc =>
        vscode.window.showTextDocument(doc, {
            viewColumn: vscode.ViewColumn.Beside,
            preview: false
        })
    );

    const originalText = document.getText();
    const lastLine = document.lineAt(document.lineCount - 1);
    const insertPosition = new vscode.Position(
        document.lineCount - 1,
        lastLine.text.length
    );

    const prefix = originalText.length === 0
        ? ''
        : originalText.endsWith('\n')
            ? '\n'
            : '\n\n';
    const newRule = `${selector ?? `.${className}`} {\n    \n}`;
    const insertText = `${prefix}${newRule}\n`;

    await editor.edit(editBuilder => {
        editBuilder.insert(insertPosition, insertText);
    });

    const newDocument = editor.document;
    const insideLine = newDocument.lineCount - 3; // line inside the new rule block
    const cursorPosition = new vscode.Position(insideLine, 4);
    editor.selection = new vscode.Selection(cursorPosition, cursorPosition);
    editor.revealRange(new vscode.Range(cursorPosition, cursorPosition));

    indexer.indexText(targetUri, newDocument.getText());
}
