import fs from 'fs-extra';
import { globSync } from 'glob';
import path from 'path';
import { createPackageJson_For_NG_Packager, removeBuild, resolvePath } from '../../../scripts/build-helper.mjs';

removeBuild(import.meta.url);

const { INPUT_PATH } = resolvePath(import.meta.url);

createPackageJson_For_NG_Packager(path.resolve(resolvePath(import.meta.url).__dirname, '../package.json'), INPUT_PATH);

// The `@angular/build:library` builder reads its entry points from `exports`, one per `ng-package.json` folder.
const manifestPath = path.join(INPUT_PATH, 'package.json');
const manifest = fs.readJsonSync(manifestPath);
const entries = globSync('**/ng-package.json', { cwd: INPUT_PATH, posix: true, ignore: ['**/node_modules/**'] })
    .map((file) => path.posix.dirname(file))
    .sort();

manifest.exports = Object.fromEntries(
    entries.map((dir) => {
        const entryFile = fs.readJsonSync(path.join(INPUT_PATH, dir, 'ng-package.json')).lib?.entryFile ?? 'public_api.ts';
        return dir === '.' ? ['.', `./${entryFile}`] : [`./${dir}`, `./${dir}/${entryFile}`];
    })
);
fs.writeJsonSync(manifestPath, manifest, { spaces: 4 });
