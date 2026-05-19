import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const SOURCE_DIR = 'OdagExtension';
const DIST_ROOT = 'dist';
const DIST_DIR = join(DIST_ROOT, 'OdagExtension');

async function main() {
    const buildType = process.env.BUILD_TYPE || 'development';

    await rm(DIST_ROOT, { recursive: true, force: true });
    await mkdir(DIST_ROOT, { recursive: true });
    await cp(SOURCE_DIR, DIST_DIR, {
        recursive: true,
        filter(sourcePath) {
            return !sourcePath.endsWith('.DS_Store');
        },
    });

    console.log(`Build: staged ${SOURCE_DIR} -> ${DIST_DIR} (${buildType})`);
}

main().catch((error) => {
    console.error('Build failed:', error);
    process.exitCode = 1;
});