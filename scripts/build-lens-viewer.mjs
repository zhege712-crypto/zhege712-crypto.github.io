// Commit the generated bundle and local decoders: GitHub Pages needs no build.
import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('assets/draco', { recursive: true });
await build({
  entryPoints: ['scripts/lens-viewer.mjs'], outfile: 'assets/lens-viewer.js',
  bundle: true, minify: true, format: 'esm', target: 'es2020', legalComments: 'linked'
});
for (const name of ['draco_decoder.js', 'draco_wasm_wrapper.js', 'draco_decoder.wasm']) {
  await copyFile('node_modules/three/examples/jsm/libs/draco/gltf/' + name, 'assets/draco/' + name);
}
await copyFile('node_modules/three/LICENSE', 'assets/THREE-LICENSE.txt');
