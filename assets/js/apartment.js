import * as THREE from "../vendor/three.module.min.js";
import { clamp, mix, smooth, timelineAt } from "./timeline.js";

export function createApartment(canvas) {
  const mobile = () => window.innerWidth <= 700;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, mobile() ? 1.5 : 2),
  );
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.04, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb1a58a, 2.45));
  const sun = new THREE.DirectionalLight(0xfff2db, 3.5);
  sun.position.set(-3, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile() ? 1024 : 2048, mobile() ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 8,
    bottom: -8,
    near: 0.5,
    far: 25,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0003;
  sun.shadow.radius = 3;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xe7edf4, 1.15);
  fill.position.set(5, 5, -5);
  scene.add(fill);
  const apartment = new THREE.Group();
  scene.add(apartment);
  const material = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const mats = {
    white: material("#eeeae0"),
    wall: material("#e1ddce"),
    sage: material("#8b9276"),
    wood: material("#93704b"),
    darkWood: material("#684a32"),
    metal: material("#333c30", { metalness: 0.4, roughness: 0.45 }),
    cream: material("#dcd3bd"),
    linen: material("#eae1cc"),
    cushion: material("#b5b7a0"),
    olive: material("#65744b"),
    terra: material("#b67551"),
    leaves: material("#586d39"),
    darkLeaves: material("#394c2c"),
    glass: material("#c9d8d0", {
      transparent: true,
      opacity: 0.25,
      roughness: 0.15,
    }),
  };
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const cylinderGeometries = new Map();
  function box(parent, x, y, z, w, h, d, mat = mats.white) {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function ellipsoid(parent, x, y, z, w, h, d, mat) {
    const mesh = new THREE.Mesh(sphere, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function cylinder(parent, x, y, z, radius, height, mat, topRatio = 1) {
    const key = `${topRatio}`;
    if (!cylinderGeometries.has(key))
      cylinderGeometries.set(
        key,
        new THREE.CylinderGeometry(topRatio, 1, 1, 24),
      );
    const mesh = new THREE.Mesh(cylinderGeometries.get(key), mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(radius, height, radius);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const roundedGeometries = new Map();
  function rounded(parent, x, y, z, w, h, d, radius, mat) {
    const key = [w, h, d, radius].join(",");
    if (!roundedGeometries.has(key)) {
      const r = Math.min(radius, w / 3, h / 3, d / 3);
      const shape = new THREE.Shape();
      const a = w / 2 - r,
        b = h / 2 - r;
      shape.moveTo(-a, -b);
      shape.lineTo(a, -b);
      shape.lineTo(a, b);
      shape.lineTo(-a, b);
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: d - 2 * r,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: r,
        bevelThickness: r,
        curveSegments: 2,
      });
      geometry.translate(0, 0, -(d - 2 * r) / 2);
      roundedGeometries.set(key, geometry);
    }
    const mesh = new THREE.Mesh(roundedGeometries.get(key), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const result = new THREE.Group();
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  }
  // Deterministic procedural textures: no external images, requests, or randomness between page loads.
  let seed = 73;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function texture(draw, size = 512) {
    const surface = document.createElement("canvas");
    surface.width = surface.height = size;
    draw(surface.getContext("2d"), size);
    const result = new THREE.CanvasTexture(surface);
    result.colorSpace = THREE.SRGBColorSpace;
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return result;
  }
  const woodTexture = texture((ctx, size) => {
    ctx.fillStyle = "#cfb78e";
    ctx.fillRect(0, 0, size, size);
    for (let column = 0; column < 8; column++) {
      ctx.fillStyle = `rgba(${random() > 0.5 ? "255,246,209" : "100,67,33"},${0.04 + random() * 0.12})`;
      ctx.fillRect(column * 64, 0, 63, size);
      ctx.fillStyle = "#80694945";
      ctx.fillRect(column * 64, 0, 1, size);
      const offset = (column % 3) * 165;
      for (let y = offset; y < size; y += 250)
        ctx.fillRect(column * 64, y, 64, 1);
      for (let i = 0; i < 60; i++) {
        ctx.strokeStyle = `rgba(101,70,33,${random() * 0.12})`;
        ctx.lineWidth = 0.5;
        const x = column * 64 + random() * 64;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(
          x + random() * 4,
          170,
          x - random() * 6,
          330,
          x + random() * 3,
          512,
        );
        ctx.stroke();
      }
    }
  });
  woodTexture.repeat.set(1.7, 1.7);
  const fabricTexture = texture((ctx, size) => {
    ctx.fillStyle = "#e7e0d0";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 6500; i++) {
      ctx.fillStyle = `rgba(110,97,74,${random() * 0.16})`;
      ctx.fillRect(random() * size, random() * size, 1, 3);
    }
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = "#ffffff24";
      ctx.fillRect(0, y, size, 1);
    }
  }, 256);
  const floorMat = material("#f7eddb", { map: woodTexture });
  const livingFloorMat = floorMat.clone();
  const carpetMat = material("#f7f4e9", { map: fabricTexture });
  const couchMat = material("#c3c6ad", { map: fabricTexture });
  const bedroomFabric = material("#f4e9d5", { map: fabricTexture });
  const accentWallMat = material("#dedbd0");
  const shadowTexture = texture((ctx, size) => {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      5,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, "rgba(32,35,23,0.3)");
    grad.addColorStop(0.45, "rgba(32,35,23,0.14)");
    grad.addColorStop(1, "rgba(32,35,23,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }, 128);
  function contactShadow(parent, x, z, w, d, opacity = 0.5) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.026, z);
    parent.add(mesh);
    return mesh;
  }
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.ShadowMaterial({ color: 0x686b51, opacity: 0.13 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.22;
  ground.receiveShadow = true;
  scene.add(ground);
  contactShadow(apartment, 0, 0, 13, 10, 0.37).position.y = -0.19;
  const rooms = {
    living: group(apartment, -2.2, 0, 0),
    bedroom: group(apartment, 1.7, 0, -1.225),
    office: group(apartment, 1.7, 0, 1.575),
  };
  const wallGroups = [];
  function wall(
    parent,
    x,
    z,
    width,
    rotation = 0,
    window = false,
    mat = mats.wall,
    normal = [0, 1],
  ) {
    const g = group(parent, x, 0, z);
    g.rotation.y = rotation;
    const ownMat = mat.clone();

    if (window) {
      box(g, 0, 0.45, 0, width, 0.9, 0.13, ownMat);
      box(g, 0, 2.36, 0, width, 0.32, 0.13, ownMat);
      box(g, -width / 2 + 0.3, 1.52, 0, 0.6, 1.25, 0.13, ownMat);
      box(g, width / 2 - 0.3, 1.52, 0, 0.6, 1.25, 0.13, ownMat);
      box(g, 0, 1.55, 0.01, width - 0.65, 1.25, 0.035, mats.glass);
      for (const side of [-1, 1])
        box(
          g,
          side * (width / 2 - 0.46),
          1.55,
          0.025,
          0.045,
          1.35,
          0.08,
          mats.white,
        );
      box(g, 0, 1.55, 0.025, 0.045, 1.35, 0.08, mats.white);
      box(g, 0, 0.91, 0.015, width - 0.65, 0.045, 0.2, mats.white);
      box(g, 0, 2.2, 0.015, width - 0.65, 0.045, 0.1, mats.white);
      // Folded linen curtains at the window edges.
      for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
          cylinder(
            g,
            side * (width / 2 - 0.55) + i * 0.045,
            0.98,
            0.14,
            0.04,
            1.9,
            mats.linen,
          );
        }
    } else box(g, 0, 1.26, 0, width, 2.52, 0.14, ownMat);
    box(g, 0, 0.06, 0.086, width, 0.12, 0.035, mats.white);
    wallGroups.push({
      group: g,
      normal: new THREE.Vector3(normal[0], 0, normal[1]),
      materials: [...new Set(g.children.map((c) => c.material))].map((m) => {
        // Each wall has its own material so hiding one wall cannot hide furniture.
        return m;
      }),
    });
    // Fade the complete wall, including windows and skirting, as a single cutaway surface.
    g.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.userData.baseOpacity = o.material.opacity;
      }
    });
    return g;
  }
  box(rooms.living, 0, -0.105, 0, 4.4, 0.2, 5.6, mats.cream);
  box(rooms.living, 0, 0.005, 0, 4.38, 0.025, 5.58, material("#d8d5c8"));
  livingFloorMat.transparent = true;
  box(rooms.living, 0, 0.02, 0, 4.38, 0.003, 5.58, livingFloorMat);
  box(rooms.bedroom, 0, -0.105, 0, 3.4, 0.2, 3.15, mats.cream);
  box(rooms.bedroom, 0, 0.005, 0, 3.38, 0.025, 3.13, floorMat);
  box(rooms.office, 0, -0.105, 0, 3.4, 0.2, 2.45, mats.cream);
  box(rooms.office, 0, 0.005, 0, 3.38, 0.025, 2.43, floorMat);
  wall(rooms.living, 0, -2.8, 4.4, 0, false, accentWallMat, [0, -1]);
  wall(rooms.living, -2.2, 0, 5.6, Math.PI / 2, true, mats.wall, [-1, 0]);
  wall(rooms.living, 0, 2.8, 4.4, 0, true, mats.wall, [0, 1]);
  wall(rooms.bedroom, 0, -1.575, 3.4, 0, false, mats.wall, [0, -1]);
  wall(rooms.bedroom, 1.7, 0, 3.15, Math.PI / 2, true, mats.wall, [1, 0]);
  wall(rooms.office, 1.7, 0, 2.45, Math.PI / 2, true, mats.wall, [1, 0]);
  wall(rooms.office, 0, 1.225, 3.4, 0, false, mats.wall, [0, 1]);
  // Interior partition with a door opening. The opening remains passable in the walking view.
  const partition = group(apartment, 0, 0, 0);
  const partitionA = wall(
    partition,
    0,
    -2.25,
    1.1,
    Math.PI / 2,
    false,
    mats.white,
    [1, 0],
  );
  const partitionB = wall(
    partition,
    0,
    1.45,
    2.7,
    Math.PI / 2,
    false,
    mats.white,
    [1, 0],
  );
  const doorLintel = box(partition, 0, 2.3, -0.9, 0.14, 0.4, 2, mats.white);
  const bedroomPartition = wall(
    rooms.bedroom,
    0,
    1.575,
    3.4,
    0,
    false,
    mats.white,
    [0, 1],
  );

  // Living room: layered textiles, low oak furniture, art, plants and a modular sofa.
  rounded(rooms.living, -0.25, 0.035, 0.35, 3.2, 0.035, 3.4, 0.09, carpetMat);
  for (let i = 0; i < 9; i++)
    box(
      rooms.living,
      -0.25,
      0.056,
      -1.1 + i * 0.37,
      2.94,
      0.002,
      0.012,
      mats.cream,
    );
  const sofa = group(rooms.living, -0.1, 0, -1.69);
  contactShadow(rooms.living, -0.1, -1.55, 3.6, 2, 0.7);
  rounded(sofa, 0, 0.28, 0, 2.85, 0.39, 0.98, 0.12, couchMat);
  rounded(sofa, 0, 0.66, -0.38, 2.86, 0.7, 0.27, 0.1, couchMat);
  for (const x of [-1.33, 1.33])
    rounded(sofa, x, 0.5, 0.03, 0.24, 0.5, 1.05, 0.08, couchMat);
  for (const x of [-0.83, 0, 0.83])
    rounded(sofa, x, 0.5, 0.13, 0.8, 0.18, 0.78, 0.075, couchMat);
  for (const x of [-1.05, 1.05])
    for (const z of [-0.3, 0.35])
      cylinder(sofa, x, 0.075, z, 0.035, 0.15, mats.wood);
  const pillow = rounded(
    sofa,
    -0.85,
    0.83,
    -0.21,
    0.5,
    0.45,
    0.16,
    0.08,
    mats.linen,
  );
  pillow.rotation.z = 0.14;
  pillow.rotation.x = -0.12;
  const pillow2 = rounded(
    sofa,
    0.93,
    0.77,
    -0.14,
    0.42,
    0.4,
    0.19,
    0.08,
    mats.olive,
  );
  pillow2.rotation.z = -0.19;
  const blanket = rounded(
    sofa,
    0.52,
    0.605,
    0.25,
    0.4,
    0.055,
    0.79,
    0.025,
    mats.cream,
  );
  blanket.rotation.y = 0.15;
  const table = group(rooms.living, -0.15, 0, 0.42);
  contactShadow(rooms.living, -0.15, 0.42, 2.1, 1.8, 0.6);
  cylinder(table, 0, 0.48, 0, 0.75, 0.095, mats.wood);
  cylinder(table, 0, 0.255, 0, 0.39, 0.45, mats.darkWood);
  box(table, -0.1, 0.54, 0.1, 0.45, 0.035, 0.29, mats.linen).rotation.y = 0.2;
  box(table, -0.08, 0.57, 0.09, 0.4, 0.025, 0.26, mats.olive).rotation.y = 0.12;
  cylinder(table, 0.28, 0.64, -0.15, 0.1, 0.24, mats.white, 0.85);
  cylinder(table, 0.28, 0.766, -0.15, 0.075, 0.02, mats.darkWood);
  cylinder(table, -0.34, 0.6, -0.2, 0.115, 0.1, mats.terra, 0.9);
  const chair = group(rooms.living, 1.22, 0, 1.6);
  chair.rotation.y = -0.7;
  contactShadow(chair, 0, 0, 1.6, 1.6, 0.65);
  rounded(chair, 0, 0.4, 0, 0.85, 0.25, 0.8, 0.13, mats.terra);
  rounded(chair, 0, 0.74, -0.32, 0.91, 0.68, 0.23, 0.1, mats.terra);
  for (const x of [-0.34, 0.34])
    for (const z of [-0.28, 0.28])
      cylinder(chair, x, 0.17, z, 0.035, 0.34, mats.darkWood);
  for (const x of [-0.43, 0.43])
    rounded(chair, x, 0.61, 0, 0.12, 0.24, 0.7, 0.05, mats.terra);
  // The whole chair is introduced by the furniture chapter, including its contact shadow.
  const art = group(rooms.living, -0.3, 1.65, -2.704);
  box(art, 0, 0, 0, 1.3, 0.98, 0.05, mats.wood);
  box(art, 0, 0, 0.034, 1.22, 0.9, 0.01, mats.linen);
  const artGreen = box(art, -0.22, -0.08, 0.044, 0.4, 0.55, 0.004, mats.olive);
  artGreen.rotation.z = -0.2;
  const artCircle = ellipsoid(
    art,
    0.19,
    0.11,
    0.05,
    0.25,
    0.26,
    0.004,
    mats.terra,
  );
  box(art, 0.35, -0.28, 0.05, 0.4, 0.07, 0.003, mats.cream);
  // A slender floor lamp.
  cylinder(rooms.living, -1.72, 0.05, -1.93, 0.21, 0.055, mats.metal);
  cylinder(rooms.living, -1.72, 0.87, -1.93, 0.024, 1.7, mats.metal);
  cylinder(rooms.living, -1.72, 1.73, -1.93, 0.3, 0.32, mats.linen, 0.68);
  function plant(parent, x, z, height = 1) {
    const g = group(parent, x, 0, z);
    cylinder(g, 0, 0.21, 0, 0.21, 0.42, mats.cream, 0.83);
    cylinder(g, 0, 0.42, 0, 0.175, 0.02, mats.darkWood);
    cylinder(g, 0, height * 0.6, 0, 0.018, height * 0.75, mats.darkWood);
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4,
        y = 0.5 + (i % 4) * height * 0.17;
      const leaf = ellipsoid(
        g,
        Math.cos(angle) * 0.2,
        y,
        Math.sin(angle) * 0.2,
        0.12,
        0.3,
        0.065,
        i % 3 ? mats.leaves : mats.darkLeaves,
      );
      leaf.rotation.set(Math.sin(angle) * 0.7, angle, Math.cos(angle) * 0.8);
    }
    contactShadow(parent, x, z, 1, 1, 0.35);
    return g;
  }
  plant(rooms.living, -1.6, 1.97, 1.15);
  // Bedroom.
  rounded(rooms.bedroom, 0, 0.045, 0.1, 2.2, 0.03, 2.65, 0.035, carpetMat);
  rounded(rooms.bedroom, 0, 0.2, -0.1, 1.76, 0.33, 2.25, 0.065, mats.wood);
  rounded(rooms.bedroom, 0, 0.43, -0.1, 1.7, 0.28, 2.19, 0.12, bedroomFabric);
  rounded(rooms.bedroom, 0, 0.72, -1.2, 1.88, 1.1, 0.13, 0.05, mats.cream);
  rounded(rooms.bedroom, 0, 0.6, 0.2, 1.74, 0.17, 1.57, 0.08, bedroomFabric);
  for (const x of [-0.43, 0.43])
    rounded(rooms.bedroom, x, 0.65, -0.87, 0.65, 0.17, 0.43, 0.08, mats.linen);
  rounded(rooms.bedroom, 0, 0.7, 0.65, 1.75, 0.045, 0.53, 0.025, mats.olive);
  for (const x of [-1.17, 1.17]) {
    cylinder(rooms.bedroom, x, 0.36, -0.97, 0.22, 0.07, mats.wood);
    cylinder(rooms.bedroom, x, 0.19, -0.97, 0.12, 0.33, mats.darkWood);
    cylinder(rooms.bedroom, x, 0.55, -0.97, 0.08, 0.3, mats.white);
    ellipsoid(rooms.bedroom, x, 0.73, -0.97, 0.16, 0.12, 0.16, mats.linen);
  }
  contactShadow(rooms.bedroom, 0, -0.1, 2.1, 2.65, 0.5);
  // Studio/dining nook.
  const desk = group(rooms.office, 0.2, 0, 0.45);
  rounded(desk, 0, 0.77, 0, 1.9, 0.09, 0.69, 0.035, mats.wood);
  for (const x of [-0.78, 0.78])
    for (const z of [-0.22, 0.22])
      box(desk, x, 0.38, z, 0.06, 0.76, 0.06, mats.darkWood);
  box(desk, 0.2, 1.12, 0.08, 0.7, 0.44, 0.025, mats.metal);
  box(desk, 0.2, 1.12, 0.059, 0.65, 0.39, 0.008, material("#a8b4a1"));
  box(desk, 0.2, 0.85, 0.08, 0.08, 0.13, 0.07, mats.metal);
  box(desk, 0.2, 0.825, 0, 0.28, 0.02, 0.17, mats.metal);
  box(desk, 0.16, 0.827, -0.22, 0.52, 0.017, 0.18, mats.white);
  cylinder(desk, -0.63, 0.94, 0.08, 0.09, 0.26, mats.terra, 0.75);
  const stool = group(rooms.office, 0.2, 0, -0.3);
  rounded(stool, 0, 0.47, 0, 0.6, 0.12, 0.6, 0.08, mats.olive);
  rounded(stool, 0, 0.72, -0.25, 0.62, 0.5, 0.12, 0.045, mats.olive);
  for (const x of [-0.23, 0.23])
    for (const z of [-0.23, 0.23])
      cylinder(stool, x, 0.23, z, 0.025, 0.46, mats.wood);
  plant(rooms.office, 1.23, 0.71, 0.66);
  const cabinet = group(rooms.office, -1.25, 0, 0.35);
  box(cabinet, 0, 0.51, 0, 0.56, 0.95, 1.5, mats.cream);
  for (const z of [-0.4, 0.35])
    box(cabinet, -0.01, 0.52, z, 0.59, 0.018, 0.025, mats.wood);
  for (const z of [-0.38, 0.3])
    cylinder(cabinet, 0, 1.04, z, 0.09, 0.12, z < 0 ? mats.terra : mats.olive);
  // Door joining indicators glow only during assembly, then disappear.
  const joinMaterial = new THREE.MeshBasicMaterial({
    color: 0x859777,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const joins = new THREE.Group();
  apartment.add(joins);
  for (const z of [-0.8, 0.1]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.012, 8, 40),
      joinMaterial,
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0.015, 0.85, z);
    joins.add(ring);
  }
  const ceilingMaterial = new THREE.MeshBasicMaterial({
    color: 0xeae9df,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 5.6),
    ceilingMaterial,
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(-0.5, 2.56, 0);
  apartment.add(ceiling);
  const sky = new THREE.Color("#dce3d7");
  const palettes = [
    ["#929f81", "#f0dfbd"],
    ["#b57b62", "#967450"],
    ["#d1c5ad", "#ffefce"],
  ];
  let size = { width: 0, height: 0 };
  function resize() {
    // CSS animates the scene's framing. Keep its GPU drawing buffer stable during
    // that animation; repeatedly reallocating it is expensive on software GPUs.
    const bufferWidth = window.innerWidth;
    const bufferHeight = Math.min(
      canvas.closest(".story-sticky").clientHeight,
      window.innerHeight,
    );
    if (bufferWidth !== size.width || bufferHeight !== size.height) {
      size = { width: bufferWidth, height: bufferHeight };
      renderer.setSize(bufferWidth, bufferHeight, false);
    }
    const { width, height } = canvas.getBoundingClientRect();
    // Projection still follows the visible CSS rectangle, so the fixed buffer
    // is displayed with the correct proportions in every chapter.
    camera.aspect = width / height;
  }
  const target = new THREE.Vector3(),
    position = new THREE.Vector3();
  function render(progress = 0, palette = 0, staticMode = false) {
    resize();
    const state = timelineAt(progress);
    const walk = staticMode ? 0 : state.walk;
    const dist =
      state.distance * (mobile() ? mix(1.52, 1.34, state.framing) : 1);
    target.set(...state.target);
    position.set(
      target.x + Math.sin(state.yaw) * Math.cos(state.elevation) * dist,
      target.y + Math.sin(state.elevation) * dist,
      target.z + Math.cos(state.yaw) * Math.cos(state.elevation) * dist,
    );
    // The dolly enters through the open front, then settles at human eye height in the same model.
    const walkPosition = new THREE.Vector3(-1.05, 1.6, 2.0);
    const walkTarget = new THREE.Vector3(-2.48, 1.35, -2.35);
    position.lerp(walkPosition, walk);
    target.lerp(walkTarget, walk);
    camera.position.copy(position);
    camera.fov = mix(state.fov, 68, walk);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    const added = staticMode ? 1 : state.furniture;
    chair.visible = added > 0.001;
    chair.position.y = (1 - added) * 2.5;
    chair.scale.setScalar(Math.max(0.001, added));
    rooms.bedroom.position.x = 1.7 + state.separation * 2;
    rooms.bedroom.position.z = -1.225 - state.separation * 0.8;
    rooms.office.position.x = 1.7 + state.separation * 2.2;
    rooms.office.position.z = 1.575 + state.separation * 1.1;
    const finish = staticMode ? 1 : state.finish;
    const colors = palettes[clamp(palette, 0, 2)];
    const wallColor = new THREE.Color("#dedbd0").lerp(
      new THREE.Color(colors[0]),
      finish,
    );
    // The feature wall's visible mesh owns a clone for independent camera cutaways.
    wallGroups[0].group.children[0].material.color.copy(wallColor);
    livingFloorMat.color
      .set("#f7eddb")
      .lerp(new THREE.Color(colors[1]), finish);
    livingFloorMat.opacity = finish;
    joinMaterial.opacity = state.separation * 0.8;
    partition.position.y = -state.separation * 0.35;
    for (const wall of [partitionA, partitionB, bedroomPartition])
      wall.scale.y = mix(0.16, 1, walk);
    doorLintel.visible = walk > 0.5;
    ceilingMaterial.opacity = smooth(0.75, 1, walk);
    ceiling.visible = walk > 0.75;
    for (const entry of wallGroups) {
      const direction = new THREE.Vector3()
        .subVectors(camera.position, target)
        .normalize();
      const facing = entry.normal.dot(direction);
      const cutaway = 1 - smooth(-0.05, 0.25, facing);
      const opacity = mix(cutaway, 1, walk);
      entry.group.visible = opacity > 0.015;
      entry.group.traverse((o) => {
        if (o.isMesh) {
          o.material.opacity = o.userData.baseOpacity * opacity;
          o.material.depthWrite = opacity > 0.95;
          o.castShadow = opacity > 0.7;
        }
      });
    }
    art.visible =
      wallGroups[0].group.visible &&
      wallGroups[0].group.children[0].material.opacity > 0.5;
    // Walls remain tall in the walk; an open roof lets the same lighting carry through the transition.
    scene.background =
      walk > 0.02
        ? sky.clone().lerp(new THREE.Color("#eeeee4"), 1 - walk)
        : null;
    renderer.render(scene, camera);
    return {
      chapter: state.chapter,
      walk: state.walk,
      calls: renderer.info.render.calls,
    };
  }
  function dispose() {
    const geometries = new Set(),
      materials = new Set(),
      textures = new Set();
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      for (const m of o.material
        ? Array.isArray(o.material)
          ? o.material
          : [o.material]
        : []) {
        materials.add(m);
        for (const value of Object.values(m))
          if (value?.isTexture) textures.add(value);
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    renderer.dispose();
  }
  return { render, resize, dispose };
}
