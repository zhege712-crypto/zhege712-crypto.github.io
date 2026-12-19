// The lens is the exhibit. Keep the site's paper surface, with only orbit,
// explosion and reset controls; no autoplay or specification panel.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function createLensViewer({ host, url, signal, onProgress, onError }) {
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '三维镜头：拖动旋转、滚轮或双指缩放，方向键旋转，加减键缩放');
  host.prepend(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .001, 20);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enablePan = false;
  controls.rotateSpeed = .65;
  controls.zoomSpeed = .7;
  // Anchor to a file: Vite rewrites directory URLs and can drop their slash.
  const decoderURL = new URL('./draco/draco_decoder.wasm', import.meta.url);
  const draco = new DRACOLoader().setDecoderPath(new URL('.', decoderURL).href).setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  let environment, mixer, model, action, disposed = false, raf = 0, tween = null;
  let expansion = 0, viewRadius = 0, zoom = 1;
  const viewCenter = new THREE.Vector3();
  const bounds = new THREE.Box3();
  const sphere = new THREE.Sphere();
  const direction = new THREE.Vector3(.75, .58, 1).normalize();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function disposeObject(object) {
    const geometries = new Set(), materials = new Set();
    object.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material || [])) materials.add(material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', visibility);
    signal.removeEventListener('abort', dispose);
    controls.dispose();
    canvas.removeEventListener('keydown', keyboard);
    canvas.removeEventListener('webglcontextlost', contextLost);
    if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(model); }
    if (model) disposeObject(model);
    environment?.dispose();
    draco.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  function draw() {
    if (!disposed && model && !document.hidden) renderer.render(scene, camera);
  }
  function resize() {
    if (disposed) return;
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (model) { model.rotation.z = width < 640 ? -.9 : 0; frame(false); }
  }
  // Fit mesh bounds in the current camera plane, preserving orbit and zoom.
  // A single sphere wastes most of a portrait viewport on this long object.
  function frame(reset) {
    model.updateMatrixWorld(true);
    bounds.setFromObject(model).getBoundingSphere(sphere);
    if (reset) {
      zoom = 1;
      camera.position.copy(controls.target).add(direction);
    }
    const offset = camera.position.clone().sub(controls.target).normalize();
    const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
    viewCenter.copy(sphere.center);
    controls.target.copy(viewCenter);
    camera.position.copy(viewCenter).add(offset);
    camera.lookAt(viewCenter);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const point = new THREE.Vector3();
    let distance = 0;
    model.traverse(mesh => {
      if (!mesh.isMesh) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox;
      for (let corner = 0; corner < 8; corner++) {
        point.set(corner & 1 ? box.max.x : box.min.x,
          corner & 2 ? box.max.y : box.min.y, corner & 4 ? box.max.z : box.min.z);
        point.applyMatrix4(mesh.matrixWorld).sub(viewCenter);
        const depth = point.dot(offset);
        distance = Math.max(distance, depth + Math.abs(point.dot(right)) / Math.tan(horizontal),
          depth + Math.abs(point.dot(up)) / Math.tan(vertical));
      }
    });
    viewRadius = distance * 1.12;
    camera.position.copy(viewCenter).addScaledVector(offset, viewRadius * zoom);
    controls.minDistance = Math.max(sphere.radius * .25, .02);
    controls.maxDistance = viewRadius * 3;
    controls.update();
    draw();
  }
  function apply(value) {
    expansion = THREE.MathUtils.clamp(value, 0, 1);
    // Blender frames 1..125: remove covers, reveal circuitry, separate internals.
    // The remainder of the clip is its hold/return and is not part of the slider.
    action.time = expansion * (124 / 30);
    mixer.update(0);
    frame(false);
  }
  function step(now) {
    raf = 0;
    if (disposed || !tween || document.hidden) return;
    const t = Math.min((now - tween.start) / tween.duration, 1);
    const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    apply(tween.from + (tween.to - tween.from) * eased);
    if (t < 1) raf = requestAnimationFrame(step);
    else tween = null;
  }
  function visibility() {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (tween) { tween.start = performance.now(); tween.from = expansion; raf = requestAnimationFrame(step); }
    else draw();
  }
  function contextLost(event) {
    event.preventDefault();
    dispose();
    onError?.(new Error('WebGL context lost'));
  }
  function keyboard(event) {
    const angle = .12;
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (event.key === 'ArrowLeft') spherical.theta -= angle;
    else if (event.key === 'ArrowRight') spherical.theta += angle;
    else if (event.key === 'ArrowUp') spherical.phi -= angle;
    else if (event.key === 'ArrowDown') spherical.phi += angle;
    else if (event.key === '+' || event.key === '=') spherical.radius *= .85;
    else if (event.key === '-') spherical.radius *= 1.15;
    else return;
    event.preventDefault();
    spherical.makeSafe();
    spherical.radius = THREE.MathUtils.clamp(spherical.radius, controls.minDistance, controls.maxDistance);
    camera.position.setFromSpherical(spherical).add(controls.target);
    controls.update();
  }
  controls.addEventListener('change', () => {
    if (viewRadius) zoom = camera.position.distanceTo(controls.target) / viewRadius;
    draw();
  });
  controls.addEventListener('end', () => { if (model && !disposed) frame(false); });
  canvas.addEventListener('keydown', keyboard);
  canvas.addEventListener('webglcontextlost', contextLost);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  document.addEventListener('visibilitychange', visibility);
  signal.addEventListener('abort', dispose, { once: true });
  resize();
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Model HTTP ' + response.status);
    const total = Number(response.headers.get('content-length'));
    const reader = response.body?.getReader();
    let buffer;
    if (reader) {
      const chunks = []; let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); received += value.byteLength;
        onProgress?.(total > 0 ? Math.min(received / total, 1) : null);
      }
      const bytes = new Uint8Array(received); let offset = 0;
      chunks.forEach(chunk => { bytes.set(chunk, offset); offset += chunk.length; });
      buffer = bytes.buffer;
    } else buffer = await response.arrayBuffer();
    if (disposed) throw new DOMException('Aborted', 'AbortError');
    const gltf = await loader.parseAsync(buffer, new URL('.', url).href);
    if (disposed) { disposeObject(gltf.scene); throw new DOMException('Aborted', 'AbortError'); }
    model = gltf.scene;
    // The long optical axis sits diagonally on a portrait screen.
    model.rotation.z = host.clientWidth < 640 ? -.9 : 0;
    scene.add(model);
    if (!gltf.animations.length) throw new Error('Missing lens animation');
    mixer = new THREE.AnimationMixer(model);
    action = mixer.clipAction(gltf.animations[0]);
    action.play(); action.paused = true;
    mixer.update(0);
    const room = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    environment = pmrem.fromScene(room, .04);
    room.dispose(); pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.1;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x85817b, .8));
    const key = new THREE.DirectionalLight(0xfff5e8, 2);
    key.position.set(1, 2, 3); scene.add(key);
    const rim = new THREE.DirectionalLight(0xd7e4ff, 1.5);
    rim.position.set(-1, 1, -2); scene.add(rim);
    frame(true);
    renderer.compile(scene, camera);
    draw();
    return {
      setExpansion(value, animate = false) {
        if (disposed) return;
        cancelAnimationFrame(raf); tween = null;
        if (!animate || reducedMotion.matches) apply(value);
        else {
          tween = { from: expansion, to: value, start: performance.now(), duration: 2400 * Math.abs(value - expansion) + 200 };
          raf = requestAnimationFrame(step);
        }
      },
      reset() { if (!disposed) frame(true); },
      dispose
    };
  } catch (error) { dispose(); throw error; }
}
