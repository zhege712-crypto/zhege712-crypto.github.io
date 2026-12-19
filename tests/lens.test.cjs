const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

test('the web lens retains all synchronized assemblies and its local fallback assets', () => {
  const lenses = JSON.parse(fs.readFileSync(path.join(root, 'lenses.json'), 'utf8'));
  const lens = lenses.find(lens => lens.id === 'ef70200f28l');
  assert.ok(lens);
  for (const key of ['photo', 'model', 'preview']) {
    assert.doesNotMatch(lens[key], /^(?:https?:|\/|\.\.)/);
    assert.ok(fs.statSync(path.join(root, lens[key])).size > 0);
  }
  const bytes = fs.readFileSync(path.join(root, lens.model));
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.ok(bytes.length < 3 * 1024 * 1024, 'web GLB stays below 3 MiB');
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  assert.equal(gltf.animations.length, 1);
  assert.equal(gltf.animations[0].channels.length, 33);
  assert.equal(new Set(gltf.animations[0].channels.map(channel => channel.target.node)).size, 33);
  assert.equal(gltf.meshes.length, 33);
  assert.ok(gltf.extensionsRequired.includes('KHR_draco_mesh_compression'));
  for (const file of ['draco_decoder.js', 'draco_wasm_wrapper.js', 'draco_decoder.wasm']) {
    assert.ok(fs.statSync(path.join(root, 'assets/draco', file)).size > 0);
  }
});
