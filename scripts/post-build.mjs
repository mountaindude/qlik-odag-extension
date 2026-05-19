import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { listFilesRecursive, pathExists } from './file-helpers.mjs';

const require = createRequire(import.meta.url);
const { buildDateString } = require('./build-date.cjs');

const DIST_DIR = join('dist', 'OdagExtension');

/**
 * Replace build tokens in all staged JavaScript files.
 *
 * @param {string[]} files - Files to process.
 * @param {Record<string, string>} replacements - Token/value map.
 * @returns {Promise<void>} Resolves when replacements are complete.
 */
async function replaceTokens(files, replacements) {
    for (const filePath of files) {
        if (!filePath.endsWith('.js')) {
            continue;
        }

        const content = await readFile(filePath, 'utf-8');
        let updated = content;

        for (const [token, value] of Object.entries(replacements)) {
            updated = updated.replace(new RegExp(token, 'g'), value);
        }

        if (updated !== content) {
            await writeFile(filePath, updated);
            console.log(`Post-build: replaced tokens in ${filePath}`);
        }
    }
}

async function main() {
    const pkg = JSON.parse(await readFile('package.json', 'utf-8'));
    const buildType = process.env.BUILD_TYPE || 'development';
    const buildDate = buildDateString();

    if (!(await pathExists(DIST_DIR))) {
        throw new Error('Build output is missing. Run npm run build first.');
    }

    const replacements = {
        __BUILD_TYPE__: buildType,
        __PACKAGE_VERSION__: pkg.version,
        __BUILD_DATE__: buildDate,
    };
    const files = await listFilesRecursive(DIST_DIR);

    console.log(
        `Post-build: using BUILD_TYPE=${buildType}, VERSION=${pkg.version}, BUILD_DATE=${buildDate}`
    );

    await replaceTokens(files, replacements);

    const qextPath = join(DIST_DIR, 'odag-api-extension.qext');
    const qext = JSON.parse(await readFile(qextPath, 'utf-8'));
    qext.version = pkg.version;
    await writeFile(qextPath, JSON.stringify(qext, null, 4) + '\n');
    console.log(`Post-build: synchronized ${qextPath}`);
}

main().catch((error) => {
    console.error('Post-build failed:', error);
    process.exitCode = 1;
});