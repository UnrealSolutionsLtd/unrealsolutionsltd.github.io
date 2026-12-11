// Unreal-style 3D viewport for the RVR landing page (Three.js).
// Shows camera actors, frustums, a Scene Capture render target and live picture-in-picture recordings.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const host = document.querySelector('#capture-graph .cg-3d');
const pipLayer = document.querySelector('#capture-graph .cg-pips');
if (host && pipLayer) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) { host.classList.add('cg-nogl'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const ACTORS = 1; // layer for editor-only things (camera actors, frustums, gizmo, monitor)

  // ---------- sky + fog ----------
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 256;
  const sg = skyCanvas.getContext('2d');
  const grad = sg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3e5f8c'); grad.addColorStop(0.55, '#9db6cf'); grad.addColorStop(1, '#d9e1e8');
  sg.fillStyle = grad; sg.fillRect(0, 0, 4, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0xb9c7d4, 28, 70);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xdfe8f5, 0x4a4a4a, 1.1);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0005;
  [hemi, sun].forEach(l => { l.layers.enableAll(); scene.add(l); });

  // ---------- Unreal "WorldGridMaterial"-like texture ----------
  function gridTexture(base, line, major, rep) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = line; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
    }
    g.strokeStyle = major; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  const floorMat = new THREE.MeshStandardMaterial({ map: gridTexture('#7d7f83', '#6c6e72', '#5c5e62', 14), roughness: 0.9 });
  const blockMat = new THREE.MeshStandardMaterial({ map: gridTexture('#c9cbcf', '#b4b6ba', '#9fa1a5', 1), roughness: 0.85 });

  const maskable = [];
  function add(mesh, mask) {
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.mask = new THREE.Color(mask);
    maskable.push(mesh); scene.add(mesh); return mesh;
  }

  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat), 0x1e1e44);
  floor.rotation.x = -Math.PI / 2; floor.castShadow = false;

  // blockout level, like the Unreal templates
  function block(w, h, d, x, y, z, mask, ry = 0) {
    const m = blockMat.clone(); m.map = blockMat.map.clone(); m.map.repeat.set(Math.max(1, w / 2), Math.max(1, h / 2)); m.map.needsUpdate = true;
    const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), mask);
    b.position.set(x, y + h / 2, z); b.rotation.y = ry; return b;
  }
  block(10, 3, 1, -2, 0, -8, 0xffb020);
  block(1, 3, 8, -9, 0, -3.5, 0xffb020);
  block(3, 1.2, 3, -6, 0, 2, 0xb03bff);
  block(2, 2.4, 2, 6.5, 0, -4, 0xb03bff);
  const ramp = add(new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 3), blockMat), 0xffd23b);
  ramp.position.set(6.5, 0.9, 1.5); ramp.rotation.z = 0.35;

  const cube = add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshStandardMaterial({ color: 0xe8772e, roughness: 0.45 })), 0xff3b3b);
  cube.position.set(-1.3, 0.8, -1.1); cube.rotation.y = 0.5;
  const orb = add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 32), new THREE.MeshStandardMaterial({ color: 0x22c3c9, roughness: 0.15, metalness: 0.2 })), 0x36e06a);
  orb.position.set(1.4, 0.9, -0.3);

  // ---------- mannequin ----------
  const manMat = new THREE.MeshStandardMaterial({ color: 0xd6d7da, roughness: 0.42, metalness: 0.05 });
  const man = new THREE.Group();
  const part = (geo, x, y, z) => { const m = add(new THREE.Mesh(geo, manMat), 0x3b7bff); scene.remove(m); m.position.set(x, y, z); man.add(m); return m; };
  part(new THREE.CapsuleGeometry(0.27, 0.55, 6, 16), 0, 1.25, 0);
  part(new THREE.SphereGeometry(0.2, 24, 16), 0, 1.86, 0);
  const legL = new THREE.Group(), legR = new THREE.Group(), armL = new THREE.Group(), armR = new THREE.Group();
  [[legL, -0.13, 0.85], [legR, 0.13, 0.85], [armL, -0.36, 1.55], [armR, 0.36, 1.55]].forEach(([gp, x, y]) => { gp.position.set(x, y, 0); man.add(gp); });
  [legL, legR].forEach(gp => { const m = part(new THREE.CapsuleGeometry(0.1, 0.55, 4, 10), 0, -0.4, 0); man.remove(m); gp.add(m); });
  [armL, armR].forEach(gp => { const m = part(new THREE.CapsuleGeometry(0.075, 0.45, 4, 10), 0, -0.3, 0); man.remove(m); gp.add(m); });
  scene.add(man);

  // ---------- editor-only helpers ----------
  function onActors(o) { o.traverse(c => c.layers.set(ACTORS)); return o; }

  const camBodyMat = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.5, metalness: 0.4 });
  const capBodyMat = new THREE.MeshStandardMaterial({ color: 0x6b4fb3, roughness: 0.5, metalness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.4, metalness: 0.6 });
  // Classic Unreal CameraActor look: box body, lens, two film reels.
  function cameraActor(bodyMat) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.55), bodyMat); g.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.22, 20), darkMat);
    lens.rotation.x = Math.PI / 2; lens.position.z = -0.38; g.add(lens);
    [0.14, -0.16].forEach(z => {
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 24), darkMat);
      reel.rotation.z = Math.PI / 2; reel.position.set(0, 0.3, z); g.add(reel);
    });
    const tally = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2d2d }));
    tally.position.set(0.12, 0.17, -0.22); g.add(tally); g.userData.tally = tally;
    return onActors(g);
  }
  function frustumLines(fov, aspect, far, color) {
    const hh = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * far, hw = hh * aspect;
    const c = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => new THREE.Vector3(x, y, -far));
    const o = new THREE.Vector3();
    const pts = [o, c[0], o, c[1], o, c[2], o, c[3], c[0], c[1], c[1], c[2], c[2], c[3], c[3], c[0]];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return onActors(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })));
  }
  function gizmo() {
    const g = new THREE.Group();
    [[0xe23b3b, new THREE.Vector3(1, 0, 0)], [0x5fd35f, new THREE.Vector3(0, 0, -1)], [0x3b82f6, new THREE.Vector3(0, 1, 0)]].forEach(([col, dir]) => {
      const a = new THREE.ArrowHelper(dir, new THREE.Vector3(), 0.9, col, 0.22, 0.12);
      a.line.material.depthTest = false; a.cone.material.depthTest = false; a.renderOrder = 10;
      g.add(a);
    });
    return onActors(g);
  }

  // ---------- RVR cameras ----------
  function rvrCam(fov, aspect, bodyMat = camBodyMat) {
    const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 80);
    const actor = cameraActor(bodyMat);
    const fr = frustumLines(fov, aspect, 2.6, 0xffb020);
    actor.add(fr);
    actor.visible = false;
    scene.add(actor);
    return { cam, actor, fr };
  }
  const C = {
    follow: rvrCam(62, 16 / 9),
    cine: rvrCam(38, 16 / 9),
    capture: rvrCam(55, 16 / 9, capBodyMat),
    crane: rvrCam(32, 2.39),
    phone: rvrCam(58, 9 / 16),
    s0: rvrCam(50, 16 / 9), s1: rvrCam(50, 16 / 9), s2: rvrCam(50, 16 / 9), s3: rvrCam(50, 16 / 9)
  };
  // phone body instead of a camera actor
  const phoneMesh = new THREE.Group();
  const ph = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.82, 0.05), new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.3, metalness: 0.7 }));
  phoneMesh.add(ph);
  const lensP = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), darkMat); lensP.rotation.x = Math.PI / 2; lensP.position.set(-0.12, 0.3, -0.04); phoneMesh.add(lensP);
  onActors(phoneMesh);
  C.phone.actor.children.slice().forEach(ch => { if (ch !== C.phone.fr) C.phone.actor.remove(ch); });
  C.phone.actor.add(phoneMesh);

  const gz = gizmo(); scene.add(gz);

  // dolly track for the capture-artist tab
  const rail = new THREE.Group();
  [-0.35, 0.35].forEach(dz => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(14, 0.06, 0.08), darkMat); r.position.set(0, 0.04, 7 + dz); rail.add(r);
  });
  for (let x = -7; x <= 7; x += 1) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1), new THREE.MeshStandardMaterial({ color: 0x5b4636 })); s.position.set(x, 0.02, 7); rail.add(s); }
  onActors(rail); rail.visible = false; scene.add(rail);

  // render target monitor for the training tab (this is what a SceneCapture2D + render target looks like)
  const rt = new THREE.WebGLRenderTarget(640, 360, { colorSpace: THREE.SRGBColorSpace });
  const monitor = new THREE.Group();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.36), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false }));
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(4.45, 2.6, 0.12), darkMat); bezel.position.z = -0.07;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 12), darkMat); pole.position.y = -1.9;
  monitor.add(screen, bezel, pole);
  monitor.position.set(-5.6, 3.1, -6.4); monitor.rotation.y = 0.55;
  onActors(monitor); monitor.visible = false; scene.add(monitor);

  // ---------- render channel materials ----------
  const depthMat = new THREE.ShaderMaterial({
    vertexShader: 'varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vZ; void main(){ float d = clamp(vZ / 22.0, 0.0, 1.0); gl_FragColor = vec4(vec3(pow(d, 0.7)), 1.0); }'
  });
  const normalMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vN; void main(){ gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, 1.0); }'
  });
  const maskMats = new Map();
  const BLACK = new THREE.Color(0x000000), WHITE = new THREE.Color(0xffffff);

  function renderChannel(cam, mode) {
    if (mode === 'depth') { scene.overrideMaterial = depthMat; scene.background = WHITE; scene.fog = null; }
    else if (mode === 'normal') { scene.overrideMaterial = normalMat; scene.background = BLACK; scene.fog = null; }
    else if (mode === 'mask') {
      scene.background = BLACK; scene.fog = null;
      maskable.forEach(m => {
        m.userData.orig = m.material;
        const key = m.userData.mask.getHex();
        if (!maskMats.has(key)) maskMats.set(key, new THREE.MeshBasicMaterial({ color: m.userData.mask }));
        m.material = maskMats.get(key);
      });
    }
    renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = skyTex; scene.fog = fog;
    if (mode === 'mask') maskable.forEach(m => { m.material = m.userData.orig; });
  }
  const fog = scene.fog;

  // ---------- tab configs ----------
  const CONF = {
    gameplay: { recs: [{ c: 'follow', name: 'PlayerCameraManager', res: '1920x1080 · 60 fps', ov: 'hud' }] },
    capture: { recs: [{ c: 'cine', name: 'CineCameraActor', res: '3840x2160 · 60 fps locked', ov: 'thirds' }], rail: true },
    training: { recs: [{ c: 'capture', name: 'SceneCapture2D → RT_Instructor', res: '1920x1080 · 30 fps', ov: 'monitor' }], monitor: true },
    simulation: { recs: [
      { c: 's0', name: 'Lit', res: 'Default', mode: 'lit' }, { c: 's1', name: 'Scene Depth', res: 'SceneDepth', mode: 'depth' },
      { c: 's2', name: 'World Normal', res: 'WorldNormal', mode: 'normal' }, { c: 's3', name: 'Object Mask', res: 'ObjectMask', mode: 'mask' }] },
    ar: { recs: [{ c: 'phone', name: 'AR camera (device)', res: '1080x1920 · 30 fps', ov: 'phone' }] },
    previz: { recs: [{ c: 'crane', name: 'CineCameraActor · SH020', res: '35mm · f/2.8 · 2.39:1 · 24 fps' }] }
  };
  let conf = CONF.gameplay;

  // ---------- editor camera ----------
  const edCam = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 200);
  edCam.layers.enable(ACTORS);
  edCam.position.set(13, 8.5, 15);
  const controls = new OrbitControls(edCam, renderer.domElement);
  controls.target.set(0, 1, -0.5);
  controls.enableZoom = false; controls.enablePan = false;
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
  controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.42;
  renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; host.parentElement.classList.add('cg-touched'); });

  // ---------- picture-in-picture layout ----------
  let W = 0, H = 0, rects = [];
  function layout() {
    const r = host.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';
    edCam.aspect = W / H; edCam.updateProjectionMatrix();
    const m = 14, top = 66, small = W < 700;
    rects = [];
    if (conf.recs.length === 4) {
      const pw = Math.min(W * (small ? 0.62 : 0.44), 560), w = (pw - 8) / 2, h = w * 9 / 16;
      conf.recs.forEach((rc, i) => rects.push({ x: W - m - pw + (i % 2) * (w + 8), y: top + Math.floor(i / 2) * (h + 8), w, h, rc }));
    } else {
      const rc = conf.recs[0], cam = C[rc.c].cam, a = cam.aspect;
      let w, h;
      if (a < 1) { h = Math.min(H * 0.66, 380); w = h * a; }
      else { w = Math.min(W * (small ? 0.5 : 0.36), 480); h = w / a; }
      rects.push({ x: W - m - w, y: top, w, h, rc });
    }
    drawPipOverlays();
  }
  function drawPipOverlays() {
    pipLayer.innerHTML = rects.map(({ x, y, w, h, rc }) => {
      let extra = '';
      if (rc.ov === 'hud') extra = '<div class="pip-cross"></div><div class="pip-buf"><span>LAST 30 s IN MEMORY</span><i></i></div>';
      if (rc.ov === 'thirds') extra = '<div class="pip-thirds"></div><div class="pip-tag">4K LOCK</div>';
      if (rc.ov === 'letter') extra = '<div class="pip-lb pip-lb-t"></div><div class="pip-lb pip-lb-b"></div>';
      if (rc.ov === 'monitor') extra = '<div class="pip-tag">RT_Instructor</div>';
      if (rc.ov === 'phone') extra = '<div class="pip-phone"></div>';
      return '<div class="pip' + (rc.ov === 'phone' ? ' pip-p' : '') + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px">' +
        extra +
        '<div class="pip-label"><span class="pip-rec"></span>' + rc.name + '</div>' +
        '<div class="pip-res">' + rc.res + '</div></div>';
    }).join('');
  }

  function setTab(id) {
    conf = CONF[id] || CONF.gameplay;
    Object.values(C).forEach(o => { o.actor.visible = false; });
    conf.recs.forEach(rc => { C[rc.c].actor.visible = true; });
    rail.visible = !!conf.rail;
    monitor.visible = !!conf.monitor;
    layout();
  }

  // ---------- animation ----------
  const tmp = new THREE.Vector3(), look = new THREE.Vector3();
  function place(o, pos, target) { o.cam.position.copy(pos); o.cam.lookAt(target); o.actor.position.copy(o.cam.position); o.actor.quaternion.copy(o.cam.quaternion); }

  function animate(t) {
    // mannequin jogs a loop
    const a = t * 0.45, R = 3.6;
    man.position.set(Math.cos(a) * R, Math.abs(Math.sin(t * 7)) * 0.06, Math.sin(a) * R - 0.5);
    man.rotation.y = -a;
    const sw = Math.sin(t * 7) * 0.7;
    legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = -sw * 0.8; armR.rotation.x = sw * 0.8;
    const fwd = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const head = man.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    orb.position.y = 0.9 + Math.sin(t * 1.6) * 0.15;

    place(C.follow, man.position.clone().addScaledVector(fwd, -3.4).add(new THREE.Vector3(0, 2.1, 0)), head);
    place(C.cine, new THREE.Vector3(Math.sin(t * 0.22) * 6, 1.25, 7), head);
    place(C.capture, new THREE.Vector3(0.5, 12.5, 4.5), new THREE.Vector3(0, 0, -0.8));
    place(C.crane, new THREE.Vector3(Math.cos(t * 0.16) * 8, 2.6 + Math.sin(t * 0.35) * 1.6, Math.sin(t * 0.16) * 8), head);
    place(C.phone, new THREE.Vector3(2.4 + Math.sin(t * 0.9) * 0.08, 1.45 + Math.sin(t * 1.3) * 0.05, 3.6), new THREE.Vector3(-1.1, 0.8, -1.0));
    ['s0', 's1', 's2', 's3'].forEach((k, i) => {
      const ang = i * Math.PI / 2 + 0.6 + t * 0.06;
      place(C[k], new THREE.Vector3(Math.cos(ang) * 8.5, 2.4, Math.sin(ang) * 8.5 - 0.5), new THREE.Vector3(0, 0.8, -0.8));
    });

    // tally lights blink
    const on = Math.floor(t * 2) % 2 === 0;
    Object.values(C).forEach(o => { if (o.actor.userData.tally) o.actor.userData.tally.visible = on; });

    // gizmo on the first active camera
    const first = C[conf.recs[0].c];
    gz.position.copy(first.actor.position);
    gz.visible = true;
  }

  // ---------- loop ----------
  let visible = false, last = performance.now(), T = 0, raf = 0;
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    T += Math.min(0.05, (now - last) / 1000); last = now;
    animate(T);
    controls.update();

    if (conf.monitor) { renderer.setRenderTarget(rt); renderer.render(scene, C.capture.cam); renderer.setRenderTarget(null); }

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    renderer.render(scene, edCam);

    renderer.setScissorTest(true);
    if (!host.parentElement.classList.contains('cg-hide-frames')) rects.forEach(({ x, y, w, h, rc }) => {
      const yy = H - y - h;
      renderer.setViewport(x, yy, w, h); renderer.setScissor(x, yy, w, h);
      const cam = C[rc.c].cam;
      if (rc.mode && rc.mode !== 'lit') renderChannel(cam, rc.mode);
      else renderer.render(scene, cam);
    });
    renderer.setScissorTest(false);
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }, { rootMargin: '100px' }).observe(host);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { layout(); }).observe(host);
  window.addEventListener('cg:tab', e => setTab(e.detail.id));
  setTab(window.__cgTab || 'gameplay');
  animate(0);
}
