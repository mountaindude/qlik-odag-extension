import { createWriteStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import archiver from 'archiver';
import { pathExists } from './file-helpers.mjs';

const DIST_DIR = join('dist', 'OdagExtension');

async function main() {
    const pkg = JSON.parse(await readFile('package.json', 'utf-8'));
    const version = process.env.RELEASE_VERSION || pkg.version;
    const prerelease = process.env.PRERELEASE_SUFFIX || '';
    const zipName = `${pkg.name}-v${version}${prerelease}.zip`;

    if (!(await pathExists(DIST_DIR))) {
        throw new Error('Build output is missing. Run npm run build and npm run post-build first.');
    }

    const output = createWriteStream(zipName);
    const archive = archiver('zip', {
        zlib: { level: 9 },
    });

    output.on('close', () => {
        console.log(`${archive.pointer()} total bytes`);
        console.log(`Successfully created ${zipName}`);
    });

    archive.on('warning', (error) => {
        if (error.code === 'ENOENT') {
            console.warn(error);
            return;
        }
        throw error;
    });

    archive.on('error', (error) => {
        throw error;
    });

    archive.pipe(output);
    archive.directory(DIST_DIR, 'OdagExtension');
    await archive.finalize();
}

main().catch((error) => {
    console.error('Zip failed:', error);
    process.exitCode = 1;
});