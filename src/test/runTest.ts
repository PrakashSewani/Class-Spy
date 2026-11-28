import * as fs from 'fs';
import * as path from 'path';
import { downloadAndUnzipVSCode, runTests } from '@vscode/test-electron';

/**
 * Newer macOS builds of VS Code no longer ship `Contents/MacOS/Electron`
 * (the binary was renamed), which @vscode/test-electron 2.x still expects.
 * Fall back to whatever executable is actually in that folder.
 */
function resolveExecutable(expected: string): string {
    if (fs.existsSync(expected) || process.platform !== 'darwin') {
        return expected;
    }
    const dir = path.dirname(expected);
    const candidates = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    const preferred = ['Code', 'Visual Studio Code', 'Code - Insiders'];
    const match = preferred.find(name => candidates.includes(name))
        ?? candidates.find(name => {
            try {
                return fs.statSync(path.join(dir, name)).isFile();
            } catch {
                return false;
            }
        });
    return match ? path.join(dir, match) : expected;
}

async function main() {
    try {
        const extensionDevelopmentPath = path.resolve(__dirname, '..', '..', '..');
        const extensionTestsPath = path.resolve(__dirname, './suite/index');
        const vscodeExecutablePath = resolveExecutable(await downloadAndUnzipVSCode());

        await runTests({
            vscodeExecutablePath,
            extensionDevelopmentPath,
            extensionTestsPath,
            launchArgs: ['--disable-extensions'],
        });
    } catch (err) {
        console.error('Failed to run tests', err);
        process.exit(1);
    }
}

main();
