import { access, readdir } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Check whether a file system path exists.
 *
 * @param {string} targetPath - Path to test.
 * @returns {Promise<boolean>} True when the path exists.
 */
export async function pathExists(targetPath) {
    try {
        await access(targetPath);
        return true;
    } catch {
        return false;
    }
}

/**
 * Recursively collect absolute file paths under a directory.
 *
 * @param {string} rootDir - Directory to walk.
 * @returns {Promise<string[]>} Absolute file paths.
 */
export async function listFilesRecursive(rootDir) {
    const entries = await readdir(rootDir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const entryPath = join(rootDir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await listFilesRecursive(entryPath)));
        } else {
            files.push(entryPath);
        }
    }

    return files;
}