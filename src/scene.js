// The 3D gym kit: one dumbbell that becomes a loaded barbell, a kettlebell and a plate.
// Everything is generated in code, so there are no model files to load.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 2.4);
const smooth = t => t * t * (3 - 2 * t);

function environment(renderer) {
  const room = new THREE.Scene();
  const box = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.background = new THREE.Color(0x0b0a09);
  box('#fff1d6', 9, 7, 2.2, 0, 7, 2);        // overhead tube light
  box('#ffab2e', 9, 1.4, 7, -7, 1, 2);       // tiger-gold strip
  box('#2fb8bd', 5, 1.2, 7, 7, 0, -2);       // teal strip, from the emblem
  box('#ffe9c8', 5, 5, 3, -3, 3, 8);
  box('#ffffff', 3, 2, 4, 6, 1, 6);
  box('#ff7a18', 2, 8, 1, 0, -6, 1);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return tex;
}

function knurlTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#777'; g.fillRect(0, 0, 64, 64);
  g.lineWidth = 5;
  for (const [style, dir] of [['#fff', 1], ['#111', -1]]) {
    g.strokeStyle = style;
    for (let i = -64; i <= 128; i += 16) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64 * dir, 64); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function letteringTexture(weight) {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const arc = (text, radius, size, centre, flip) => {
    g.font = `900 ${size}px Anybody, Impact, sans-serif`;
    const widths = [...text].map(ch => g.measureText(ch).width + size * 0.08);
    const total = widths.reduce((a, b) => a + b, 0) / radius;
    let a = centre - (flip ? -1 : 1) * total / 2;
    [...text].forEach((ch, i) => {
      const step = widths[i] / radius;
      a += (flip ? -1 : 1) * step / 2;
      g.save();
      g.translate(S / 2 + Math.cos(a) * radius, S / 2 + Math.sin(a) * radius);
      g.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2));
      g.fillText(ch, 0, 0);
      g.restore();
      a += (flip ? -1 : 1) * step / 2;
    });
  };
  arc('SG FITNESS', 365, 150, -Math.PI / 2, false);
  arc(weight, 365, 150, Math.PI / 2, true);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

// Lathe profile with tight bevels so edges catch the light instead of smearing.
function lathe(points, segments = 96, bevel = 0.012) {
  const out = [];
  points.forEach((p, i) => {
    const v = new THREE.Vector2(...p);
    for (const q of [points[i - 1], points[i + 1]]) {
      if (!q) { out.push(v.clone()); continue; }
      const d = new THREE.Vector2(...q).sub(v);
      const b = Math.min(bevel, d.length() * 0.3);
      out.push(v.clone().add(d.normalize().multiplyScalar(b)));
    }
  });
  return new THREE.LatheGeometry(out, segments);
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.environment = environment(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 10;
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 10;

  const key = new THREE.DirectionalLight('#ffd9a0', 2.2); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight('#46d0d4', 1.6); rim.position.set(5, -1, -4); scene.add(rim);

  const knurl = knurlTexture();
  const rubber = new THREE.MeshStandardMaterial({ color: '#1b1a19', roughness: 0.48, metalness: 0.25 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d9d6d0', roughness: 0.18, metalness: 1 });
  const grip = new THREE.MeshStandardMaterial({ color: '#bdb8b0', roughness: 0.34, metalness: 1, bumpMap: knurl, bumpScale: 1.6 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f0a526', roughness: 0.26, metalness: 1 });

  function plate(R, T, weight) {
    const h = T / 2, g = new THREE.Group();
    const body = new THREE.Mesh(lathe([
      [0.05, -h], [0.24 * R, -h], [0.27 * R, -h * 0.62], [0.82 * R, -h * 0.62], [0.86 * R, -h], [0.97 * R, -h],
      [R, -h * 0.75], [R, h * 0.75], [0.97 * R, h], [0.86 * R, h], [0.82 * R, h * 0.62], [0.27 * R, h * 0.62],
      [0.24 * R, h], [0.05, h]
    ]), rubber);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const letters = new THREE.MeshStandardMaterial({
      color: '#ffb52e', roughness: 0.45, metalness: 0.35, emissive: '#f08a10', emissiveIntensity: 0.28, transparent: true, alphaMap: letteringTexture(weight), depthWrite: false
    });
    const hub = new THREE.CylinderGeometry(0.23 * R, 0.23 * R, 0.008, 48);
    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(new THREE.RingGeometry(0.28 * R, 0.81 * R, 96), letters);
      // Ring UVs span the outer radius, so the lettering sits inside the recess.
      face.rotation.y = side * Math.PI / 2;
      face.position.x = side * (h * 0.62 + 0.004);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.915 * R, 0.012 * R, 10, 120), gold);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = side * h;
      const cap = new THREE.Mesh(hub, chrome);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * h;
      g.add(face, ring, cap);
    }
    return g;
  }

  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 48);
  unitCyl.rotateZ(Math.PI / 2);

  /* ---- dumbbell / barbell ---- */
  const lift = new THREE.Group();
  const bar = new THREE.Mesh(unitCyl, grip);
  lift.add(bar);
  // Each head is a list of parts in the order they slide off: nut, then plates from the outside in.
  const heads = [-1, 1].map(side => {
    const g = new THREE.Group(), parts = [];
    [[0.74, 0.24, 0.62], [0.74, 0.24, 0.88], [0.6, 0.2, 1.12]].forEach(([R, T, x]) => {
      const p = plate(R, T, '20 KG'); p.position.x = side * x; g.add(p); parts.unshift({ o: p, x });
    });
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 6), gold);
    nut.rotation.z = Math.PI / 2; nut.position.x = side * 1.29; g.add(nut); parts.unshift({ o: nut, x: 1.29 });
    const collar = new THREE.Mesh(unitCyl, chrome);
    collar.scale.set(0.08, 0.2, 0.2); collar.position.x = side * 0.46; g.add(collar);
    lift.add(g);
    return { g, side, parts, collar };
  });
  const sleeves = [-1, 1].map(side => {
    const g = new THREE.Group();
    const sl = new THREE.Mesh(unitCyl, chrome); sl.scale.set(1.15, 0.095, 0.095); sl.position.x = 0.58 * side; g.add(sl);
    const st = new THREE.Mesh(unitCyl, chrome); st.scale.set(0.07, 0.17, 0.17); g.add(st);
    lift.add(g);
    return { g, side };
  });
  const spec = [[1, 0.24, '25 KG'], [1, 0.24, '25 KG'], [0.84, 0.2, '20 KG'], [0.62, 0.16, '10 KG']];
  let cursor = 1.66;
  const pairs = spec.map(([R, T, w]) => {
    const rest = cursor + T / 2; cursor += T + 0.012;
    return [-1, 1].map(side => { const g = plate(R, T, w); lift.add(g); return { g, side, rest }; });
  });

  function setBar(ext, load) {
    // First the bar grows out from inside the heads and carries them apart, then they slide off its ends.
    const grow = smooth(clamp(ext / 0.62)), off = clamp((ext - 0.4) / 0.6);
    const r = lerp(0.105, 0.062, grow);
    bar.scale.set(lerp(0.49, 1.62, grow) * 2, r, r);
    knurl.repeat.set(10, 26);
    heads.forEach(({ g, side, parts, collar }) => {
      g.position.x = side * grow * 1.16;
      const c = lerp(0.2, 0.165, grow); collar.scale.set(0.08, c, c);
      parts.forEach(({ o, x }, i) => {
        const t = clamp((off - i * 0.14) / 0.58), go = Math.pow(t, 2.1) * 7;
        o.visible = t < 1;
        o.position.x = side * (x + go);
        o.rotation.x = go * 0.9;
      });
    });
    sleeves.forEach(({ g, side }) => { g.position.x = side * lerp(0.47, 1.6, grow); g.scale.x = lerp(0.66, 1, grow); });
    pairs.forEach((pair, i) => {
      const t = clamp(load - i), e = easeOut(t);
      pair.forEach(({ g, side, rest }) => {
        g.visible = t > 0.001;
        g.position.x = side * (rest + (1 - e) * 6);
        g.rotation.x = (1 - e) * 7 + i * 0.5;
      });
    });
  }

  /* ---- kettlebell ---- */
  const bell = new THREE.Group();
  const curve = [];
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 2 + 0.42 + (i / 40) * (Math.PI - 0.78);
    curve.push(new THREE.Vector2(Math.cos(a) * 0.86, Math.sin(a) * 0.82));
  }
  curve.unshift(new THREE.Vector2(0.001, curve[0].y));
  bell.add(new THREE.Mesh(new THREE.LatheGeometry(curve, 96), rubber));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.862, 0.02, 12, 120), gold);
  band.rotation.x = Math.PI / 2; bell.add(band);
  const path = new THREE.CatmullRomCurve3([[-0.42, 0.55], [-0.6, 0.98], [-0.46, 1.36], [0, 1.46], [0.46, 1.36], [0.6, 0.98], [0.42, 0.55]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  bell.add(new THREE.Mesh(new THREE.TubeGeometry(path, 80, 0.125, 24), chrome));
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.5, 64), new THREE.MeshStandardMaterial({
    color: '#ffb52e', roughness: 0.45, metalness: 0.35, emissive: '#f08a10', emissiveIntensity: 0.28, transparent: true, alphaMap: letteringTexture('16 KG')
  }));
  // Bend a dense disc so the badge follows the curved body.
  const disc = new THREE.RingGeometry(0.02, 0.5, 64, 16);
  const dp = disc.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), y = dp.getY(i);
    dp.setZ(i, 0.86 * Math.sqrt(Math.max(0, 1 - (x / 0.86) ** 2 - (y / 0.82) ** 2)) + 0.008);
  }
  disc.computeVertexNormals();
  badge.geometry.dispose(); badge.geometry = disc;
  bell.add(badge);

  /* ---- single rolling plate ---- */
  const disk = plate(1, 0.24, '25 KG');

  /* ---- neon ring, after the sign at the gym's entrance ---- */
  const ring = new THREE.Group();
  const tube = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, toneMapped: false });
  const skin = new THREE.MeshBasicMaterial({ color: '#ff8a14', transparent: true, toneMapped: false });
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.011, 16, 200), tube));
  const outer = new THREE.Mesh(new THREE.TorusGeometry(1, 0.021, 16, 200), skin);
  outer.position.z = -0.02; ring.add(outer);
  const gc = document.createElement('canvas'); gc.width = gc.height = 512;
  const gx = gc.getContext('2d'), grad = gx.createRadialGradient(256, 256, 0, 256, 256, 256);
  // The glow plane is 3.2 wide, so the tube sits at 1 / 1.6 = 0.625 of the gradient.
  [[0, .10], [.35, .12], [.54, .22], [.605, .5], [.625, .8], [.645, .5], [.72, .2], [.85, .06], [1, 0]]
    .forEach(([at, a]) => grad.addColorStop(at, `rgba(255,122,16,${a})`));
  gx.fillStyle = grad; gx.fillRect(0, 0, 512, 512);
  const halo = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, toneMapped: false });
  halo.map.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), halo);
  glow.position.z = -0.6; glow.renderOrder = -1; ring.add(glow);
  const lamp = new THREE.PointLight('#ff8a1e', 0, 0, 1.2); scene.add(lamp);
  // The lamp stays in the scene for good: hiding a light makes three.js rebuild every material mid-scroll.

  const objects = { lift, bell, disk, ring };
  Object.values(objects).forEach(o => { o.rotation.order = 'ZYX'; scene.add(o); });

  let aspect = 1, fit = 1;
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 800 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    aspect = w / h; fit = clamp(aspect / 1.6, 0.42, 1);
    camera.aspect = aspect; camera.updateProjectionMatrix();
  }
  resize();

  // Poses use screen fractions: x = -1..1 left to right, y = -1..1 bottom to top.
  function place(obj, p) {
    obj.visible = p.s > 0.001 && Math.abs(p.y) < 2.6 && Math.abs(p.x) < 2.6;
    if (!obj.visible) return;
    obj.position.set(p.x * halfH * aspect, p.y * halfH, 0);
    obj.rotation.set(p.rx, p.ry, p.rz);
    obj.scale.setScalar(p.s * fit);
  }

  // Draw everything once, off to the side of time, so nothing has to load halfway through a scroll.
  function warm() {
    const was = [];
    scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    renderer.render(scene, camera);
    was.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; });
    renderer.clear();
  }
  warm();

  return {
    resize,
    render(poses) {
      place(lift, poses.lift); setBar(clamp(poses.lift.ext), poses.lift.load);
      place(bell, poses.bell); place(disk, poses.disk); place(ring, poses.ring);
      tube.opacity = skin.opacity = halo.opacity = poses.ring.o;
      lamp.position.set(ring.position.x, ring.position.y, 0.35 * ring.scale.z);
      lamp.intensity = ring.visible ? poses.ring.o * 22 : 0;
      renderer.render(scene, camera);
    }
  };
}
