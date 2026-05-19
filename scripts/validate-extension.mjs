import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { listFilesRecursive, pathExists } from './file-helpers.mjs';

const SOURCE_DIR = 'OdagExtension';
const DIST_DIR = join('dist', 'OdagExtension');
const REQUIRED_DIST_FILES = [
    join(DIST_DIR, 'odag-api-extension.js'),
    join(DIST_DIR, 'odag-api-extension.qext'),
    join(DIST_DIR, 'styles', 'odag-api-extension.css'),
];
const BUILD_TOKENS = ['__BUILD_TYPE__', '__PACKAGE_VERSION__', '__BUILD_DATE__'];

async function assertPath(targetPath, message) {
    if (!(await pathExists(targetPath))) {
        throw new Error(message);
    }
}

async function validatePackageVersion(pkgVersion) {
    const sourceQextPath = join(SOURCE_DIR, 'odag-api-extension.qext');
    const sourceQext = JSON.parse(await readFile(sourceQextPath, 'utf-8'));

    if (sourceQext.version !== pkgVersion) {
        throw new Error(
            `Source qext version ${sourceQext.version} does not match package.json version ${pkgVersion}`
        );
    }

    const sourceEntry = await readFile(join(SOURCE_DIR, 'odag-api-extension.js'), 'utf-8');
    const fallbackVersionMatch = sourceEntry.match(/fallbackVersion:\s*'([^']+)'/);

    if (!fallbackVersionMatch) {
        throw new Error('Could not find fallbackVersion in OdagExtension/odag-api-extension.js');
    }

    if (fallbackVersionMatch[1] !== pkgVersion) {
        throw new Error(
            `Source fallback version ${fallbackVersionMatch[1]} does not match package.json version ${pkgVersion}`
        );
    }
}

async function validateQext(pkgVersion) {
    const qextPath = join(DIST_DIR, 'odag-api-extension.qext');
    const qext = JSON.parse(await readFile(qextPath, 'utf-8'));

    if (qext.version !== pkgVersion) {
        throw new Error(`Built qext version ${qext.version} does not match package.json version ${pkgVersion}`);
    }

    if (qext.preview) {
        const previewPath = join(DIST_DIR, qext.preview);
        if (!(await pathExists(previewPath))) {
            throw new Error(`Built qext preview file is missing: ${previewPath}`);
        }
    }
}

async function validateStagedJavaScript() {
    const files = await listFilesRecursive(DIST_DIR);

    for (const filePath of files) {
        if (!filePath.endsWith('.js')) {
            continue;
        }

        const content = await readFile(filePath, 'utf-8');
        for (const token of BUILD_TOKENS) {
            if (content.includes(token)) {
                throw new Error(`Unreplaced build token ${token} found in ${filePath}. Run npm run post-build.`);
            }
        }
    }
}

async function main() {
    const pkg = JSON.parse(await readFile('package.json', 'utf-8'));

    await assertPath(DIST_DIR, 'Build output is missing. Run npm run build first.');

    for (const filePath of REQUIRED_DIST_FILES) {
        await assertPath(filePath, `Required build artifact is missing: ${filePath}`);
    }

    await validatePackageVersion(pkg.version);
    await validateQext(pkg.version);
    await validateStagedJavaScript();

    console.log(`Validation: OK for ${pkg.name}@${pkg.version}`);
}

main().catch((error) => {
    console.error('Validation failed:', error.message);
    process.exitCode = 1;
});