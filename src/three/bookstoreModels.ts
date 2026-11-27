import * as THREE from 'three';
import type { ProceduralTextureSet } from './proceduralTextures';

export type SceneTargetId = 'overview' | 'book' | 'quill' | 'lantern' | 'parcel';

export interface BookstoreSceneAssets {
  interactables: THREE.Object3D[];
  candleLight: THREE.PointLight;
  flameMesh: THREE.Mesh;
  leavesMesh: THREE.InstancedMesh;
  floatingLeafIndices: number[];
  floatingLeafSeeds: Array<{ x: number; y: number; z: number; phase: number; speed: number }>;
  dispose: () => void;
}

function addContactShadow(
  parent: THREE.Object3D,
  shadowTexture: THREE.CanvasTexture,
  width: number,
  depth: number,
  x = 0,
  z = 0
) {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(geo, mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, 0.005, z);
  parent.add(plane);
}

function tagInteractiveGroup(group: THREE.Group, targetId: SceneTargetId) {
  group.userData.targetId = targetId;
  group.traverse((child) => {
    child.userData.targetId = targetId;
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
    }
  });
}

function createCurvedPageMesh(
  isLeft: boolean,
  material: THREE.Material,
  width = 0.88,
  height = 1.18
): THREE.Mesh {
  const segX = 16;
  const segY = 8;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Normalize u from spine (0) to outer edge (1)
    const u = isLeft ? (width / 2 - x) / width : (x + width / 2) / width;
    // Graceful open-book page arch
    const archZ = Math.sin(u * Math.PI) * 0.095 - u * 0.02;
    pos.setZ(i, archZ);
  }
  geo.computeVertexNormals();
  geo.computeTangents();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createOpenBookLecternGroup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hero-open-book';

  const darkOakMat = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.015,
    color: 0x6b452d,
    roughness: 0.58,
    metalness: 0.04,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a44a,
    metalness: 0.92,
    roughness: 0.2,
    anisotropy: 0.75,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    map: textures.leatherAlbedo,
    color: 0x5c2619,
    roughness: 0.68,
    metalness: 0.05,
  });

  const paperEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xe8dac0,
    roughness: 0.88,
    metalness: 0.0,
  });

  const leftPageMat = new THREE.MeshStandardMaterial({
    map: textures.leftPageAlbedo,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const rightPageMat = new THREE.MeshStandardMaterial({
    map: textures.rightPageAlbedo,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x8b1e1e,
    roughness: 0.52,
    metalness: 0.05,
  });

  // 1. Beveled wooden lectern base (bottom at y = 0)
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-0.78, -0.46);
  baseShape.lineTo(0.78, -0.46);
  baseShape.lineTo(0.78, 0.46);
  baseShape.lineTo(-0.78, 0.46);
  baseShape.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, darkOakMat);
  baseMesh.position.y = 0.015;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // 2. Lathe-turned lectern support pedestal
  const pillarPts = [
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.15, 0.05),
    new THREE.Vector2(0.08, 0.14),
    new THREE.Vector2(0.11, 0.22),
    new THREE.Vector2(0.075, 0.34),
    new THREE.Vector2(0.16, 0.4),
  ];
  const pillarGeo = new THREE.LatheGeometry(pillarPts, 24);
  const pillarMesh = new THREE.Mesh(pillarGeo, darkOakMat);
  pillarMesh.position.set(0, 0.07, -0.05);
  pillarMesh.castShadow = true;
  pillarMesh.receiveShadow = true;
  group.add(pillarMesh);

  // 3. Brass support collar
  const collarGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.035, 24);
  const collarMesh = new THREE.Mesh(collarGeo, brassMat);
  collarMesh.position.set(0, 0.29, -0.05);
  collarMesh.castShadow = true;
  group.add(collarMesh);

  // Tilted cradle assembly
  const cradleGroup = new THREE.Group();
  cradleGroup.position.set(0, 0.48, 0.02);
  cradleGroup.rotation.x = -0.48;
  group.add(cradleGroup);

  // 4. Lectern cradle board
  const boardShape = new THREE.Shape();
  boardShape.moveTo(-1.08, -0.72);
  boardShape.lineTo(1.08, -0.72);
  boardShape.lineTo(1.08, 0.72);
  boardShape.lineTo(-1.08, 0.72);
  boardShape.closePath();

  const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  const boardMesh = new THREE.Mesh(boardGeo, darkOakMat);
  boardMesh.position.z = -0.045;
  boardMesh.castShadow = true;
  boardMesh.receiveShadow = true;
  cradleGroup.add(boardMesh);

  // 5. Lectern front ledge lip
  const ledgeGeo = new THREE.BoxGeometry(2.14, 0.06, 0.14);
  const ledgeMesh = new THREE.Mesh(ledgeGeo, darkOakMat);
  ledgeMesh.position.set(0, -0.7, 0.06);
  ledgeMesh.castShadow = true;
  ledgeMesh.receiveShadow = true;
  cradleGroup.add(ledgeMesh);

  // 6. Leather open book cover boards (left & right)
  const coverGeo = new THREE.BoxGeometry(0.95, 1.26, 0.03);
  const leftCover = new THREE.Mesh(coverGeo, leatherMat);
  leftCover.position.set(-0.49, 0, 0.025);
  leftCover.rotation.y = 0.08;
  leftCover.castShadow = true;
  leftCover.receiveShadow = true;
  cradleGroup.add(leftCover);

  const rightCover = new THREE.Mesh(coverGeo, leatherMat);
  rightCover.position.set(0.49, 0, 0.025);
  rightCover.rotation.y = -0.08;
  rightCover.castShadow = true;
  rightCover.receiveShadow = true;
  cradleGroup.add(rightCover);

  // 7. Brass corner protectors on book covers
  const cornerGeo = new THREE.BoxGeometry(0.11, 0.11, 0.038);
  const cornerCoords: Array<[number, number]> = [
    [-0.91, 0.57],
    [-0.91, -0.57],
    [0.91, 0.57],
    [0.91, -0.57],
  ];
  for (const [cx, cy] of cornerCoords) {
    const corner = new THREE.Mesh(cornerGeo, brassMat);
    corner.position.set(cx, cy, 0.032);
    corner.rotation.y = cx < 0 ? 0.08 : -0.08;
    cradleGroup.add(corner);
  }

  // 8. Cream stacked page blocks under open leaves
  const pageBlockGeo = new THREE.BoxGeometry(0.88, 1.19, 0.075);
  const leftBlock = new THREE.Mesh(pageBlockGeo, paperEdgeMat);
  leftBlock.position.set(-0.46, 0, 0.075);
  leftBlock.rotation.y = 0.07;
  leftBlock.castShadow = true;
  leftBlock.receiveShadow = true;
  cradleGroup.add(leftBlock);

  const rightBlock = new THREE.Mesh(pageBlockGeo, paperEdgeMat);
  rightBlock.position.set(0.46, 0, 0.075);
  rightBlock.rotation.y = -0.07;
  rightBlock.castShadow = true;
  rightBlock.receiveShadow = true;
  cradleGroup.add(rightBlock);

  // 9. Curved calligraphic top pages (left & right)
  const leftTopPage = createCurvedPageMesh(true, leftPageMat);
  leftTopPage.position.set(-0.455, 0, 0.118);
  leftTopPage.rotation.y = 0.07;
  cradleGroup.add(leftTopPage);

  const rightTopPage = createCurvedPageMesh(false, rightPageMat);
  rightTopPage.position.set(0.455, 0, 0.118);
  rightTopPage.rotation.y = -0.07;
  cradleGroup.add(rightTopPage);

  // 10. Silk bookmark ribbon draping over the bottom edge
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.55, 0.12),
    new THREE.Vector3(0.06, 0.05, 0.15),
    new THREE.Vector3(0.14, -0.58, 0.14),
    new THREE.Vector3(0.18, -0.78, 0.17),
    new THREE.Vector3(0.24, -0.92, 0.08),
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 24, 0.018, 8, false);
  ribbonGeo.scale(1.6, 1, 0.35);
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.castShadow = true;
  cradleGroup.add(ribbonMesh);

  addContactShadow(group, textures.contactShadow, 2.2, 1.45, 0, 0);
  tagInteractiveGroup(group, 'book');
  return group;
}

function createStackedBooksCluster(textures: ProceduralTextureSet): THREE.Group {
  const stack = new THREE.Group();
  stack.name = 'stacked-volumes';

  const colors = [0x3b2314, 0x2a3c2b, 0x6b221a];
  const sizes: Array<[number, number, number, number]> = [
    [1.05, 0.16, 1.38, 0.06],
    [0.96, 0.14, 1.28, -0.14],
    [0.86, 0.12, 1.16, 0.18],
  ];

  const pageMat = new THREE.MeshStandardMaterial({
    color: 0xeadcc0,
    roughness: 0.88,
    metalness: 0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd0a144,
    metalness: 0.88,
    roughness: 0.24,
  });

  let currentY = 0;
  sizes.forEach(([w, h, d, rotY], idx) => {
    const book = new THREE.Group();
    const coverMat = new THREE.MeshStandardMaterial({
      map: textures.leatherAlbedo,
      color: colors[idx],
      roughness: 0.65,
      metalness: 0.06,
    });

    const bottomBoard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), coverMat);
    bottomBoard.position.y = 0.01;
    bottomBoard.castShadow = true;
    bottomBoard.receiveShadow = true;

    const topBoard = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), coverMat);
    topBoard.position.y = h - 0.01;
    topBoard.castShadow = true;
    topBoard.receiveShadow = true;

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.035, h, d), coverMat);
    spine.position.set(-w / 2 + 0.017, h / 2, 0);
    spine.castShadow = true;

    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.05, h - 0.04, d - 0.05),
      pageMat
    );
    pages.position.set(0.015, h / 2, 0);
    pages.receiveShadow = true;

    // Gold spine ribs
    for (const rz of [-d * 0.3, 0, d * 0.3]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.042, h * 0.72, 0.025), goldMat);
      rib.position.set(-w / 2 + 0.016, h / 2, rz);
      book.add(rib);
    }

    book.add(bottomBoard, topBoard, spine, pages);
    book.position.y = currentY;
    book.rotation.y = rotY;
    stack.add(book);

    currentY += h;
  });

  addContactShadow(stack, textures.contactShadow, 1.5, 1.8, 0, 0);
  tagInteractiveGroup(stack, 'book');
  return stack;
}

function createQuillAndInkwellGroup(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hero-quill-inkwell';

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6efe8,
    metalness: 0.0,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.9,
    transparent: true,
    opacity: isSoftwareGl ? 0.42 : 1,
    ior: 1.54,
    thickness: 0.6,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const inkMat = new THREE.MeshPhysicalMaterial({
    color: 0x151013,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 0.9,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a44a,
    metalness: 0.94,
    roughness: 0.18,
    anisotropy: 0.8,
  });

  const featherMat = new THREE.MeshStandardMaterial({
    map: textures.featherAlbedo,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // 1. Lathe-turned octagonal glass inkwell body (y = 0 grounded)
  const bottlePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0.25, 0.22),
    new THREE.Vector2(0.14, 0.31),
    new THREE.Vector2(0.13, 0.39),
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePts, 8);
  const bottleMesh = new THREE.Mesh(bottleGeo, glassMat);
  bottleMesh.renderOrder = 2;
  bottleMesh.castShadow = true;
  group.add(bottleMesh);

  // 2. Dark glossy ink core inside bottle
  const inkPts = [
    new THREE.Vector2(0, 0.03),
    new THREE.Vector2(0.19, 0.03),
    new THREE.Vector2(0.2, 0.18),
    new THREE.Vector2(0, 0.18),
  ];
  const inkMesh = new THREE.Mesh(new THREE.LatheGeometry(inkPts, 16), inkMat);
  group.add(inkMesh);

  // 3. Brass neck collar
  const collarPts = [
    new THREE.Vector2(0.125, 0.34),
    new THREE.Vector2(0.155, 0.35),
    new THREE.Vector2(0.155, 0.42),
    new THREE.Vector2(0.115, 0.43),
  ];
  const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarPts, 24), brassMat);
  collarMesh.castShadow = true;
  group.add(collarMesh);

  // 4. Open hinged brass cap tilted back
  const capMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.035, 24), brassMat);
  capMesh.position.set(-0.17, 0.49, 0);
  capMesh.rotation.z = 1.15;
  capMesh.castShadow = true;
  group.add(capMesh);

  // 5. Quill assembly resting in inkwell (angled gracefully)
  const quillAssembly = new THREE.Group();
  quillAssembly.position.set(0.02, 0.2, 0);
  quillAssembly.rotation.set(0.18, 0.22, -0.34);
  group.add(quillAssembly);

  // Brass nib cone
  const nibGeo = new THREE.ConeGeometry(0.024, 0.14, 12);
  nibGeo.rotateX(Math.PI);
  const nibMesh = new THREE.Mesh(nibGeo, brassMat);
  nibMesh.position.y = -0.05;
  quillAssembly.add(nibMesh);

  // Brass nib ferrule ring
  const ferruleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.022, 0.06, 16),
    brassMat
  );
  ferruleMesh.position.y = 0.04;
  quillAssembly.add(ferruleMesh);

  // Curved quill rachis shaft
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, 0),
    new THREE.Vector3(0.02, 0.38, 0.01),
    new THREE.Vector3(0.07, 0.72, -0.01),
    new THREE.Vector3(0.14, 1.05, -0.03),
  ]);
  const shaftGeo = new THREE.TubeGeometry(shaftCurve, 24, 0.012, 8, false);
  const shaftMesh = new THREE.Mesh(
    shaftGeo,
    new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.55 })
  );
  shaftMesh.castShadow = true;
  quillAssembly.add(shaftMesh);

  // 6. Sculpted feather vane
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0, 0.28);
  vaneShape.bezierCurveTo(-0.13, 0.45, -0.15, 0.76, 0.08, 1.06);
  vaneShape.bezierCurveTo(0.22, 0.88, 0.18, 0.5, 0.03, 0.28);
  vaneShape.closePath();

  const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  const vaneMesh = new THREE.Mesh(vaneGeo, featherMat);
  vaneMesh.position.set(0.02, 0, -0.005);
  vaneMesh.rotation.y = 0.18;
  vaneMesh.castShadow = true;
  quillAssembly.add(vaneMesh);

  addContactShadow(group, textures.contactShadow, 0.85, 0.85, 0, 0);
  tagInteractiveGroup(group, 'quill');
  return group;
}

function createBrassLanternGroup(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): { group: THREE.Group; candleLight: THREE.PointLight; flameMesh: THREE.Mesh } {
  const group = new THREE.Group();
  group.name = 'hero-brass-lantern';

  const antiqueBrassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2913c,
    metalness: 0.9,
    roughness: 0.26,
    anisotropy: 0.6,
  });

  const lanternGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff3dc,
    metalness: 0,
    roughness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 1,
    ior: 1.5,
    depthWrite: false,
  });

  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xf6ebd2,
    roughness: 0.74,
    metalness: 0,
  });

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xff8c24,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });

  // 1. Stepped brass base (grounded at y = 0)
  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.3, 0.06),
    new THREE.Vector2(0.24, 0.09),
    new THREE.Vector2(0.25, 0.13),
    new THREE.Vector2(0, 0.13),
  ];
  const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(basePts, 24), antiqueBrassMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // 2. Four corner brass pillars
  const pillarGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.72, 10);
  const pillarRadius = 0.21;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const pillar = new THREE.Mesh(pillarGeo, antiqueBrassMat);
    pillar.position.set(Math.cos(angle) * pillarRadius, 0.49, Math.sin(angle) * pillarRadius);
    pillar.castShadow = true;
    group.add(pillar);
  }

  // 3. Glass lantern cylinder
  const glassMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.68, 20, 1, true),
    lanternGlassMat
  );
  glassMesh.position.y = 0.48;
  glassMesh.renderOrder = 2;
  group.add(glassMesh);

  // 4. Beeswax pillar candle
  const candlePts = [
    new THREE.Vector2(0, 0.13),
    new THREE.Vector2(0.085, 0.13),
    new THREE.Vector2(0.082, 0.41),
    new THREE.Vector2(0.055, 0.42),
    new THREE.Vector2(0, 0.41),
  ];
  const candleMesh = new THREE.Mesh(new THREE.LatheGeometry(candlePts, 20), waxMat);
  candleMesh.castShadow = true;
  group.add(candleMesh);

  // 5. Candle flame teardrop
  const flamePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.024, 0.025),
    new THREE.Vector2(0.015, 0.065),
    new THREE.Vector2(0, 0.095),
  ];
  const flameMesh = new THREE.Mesh(new THREE.LatheGeometry(flamePts, 12), flameMat);
  flameMesh.position.y = 0.43;
  group.add(flameMesh);

  // Warm PointLight inside lantern
  const candleLight = new THREE.PointLight(0xffa742, 2.4, 7.5, 1.7);
  candleLight.position.set(0, 0.52, 0);
  group.add(candleLight);

  // 6. Domed vented brass roof
  const roofPts = [
    new THREE.Vector2(0.26, 0.84),
    new THREE.Vector2(0.22, 0.9),
    new THREE.Vector2(0.14, 1.0),
    new THREE.Vector2(0.05, 1.08),
    new THREE.Vector2(0, 1.12),
  ];
  const roofMesh = new THREE.Mesh(new THREE.LatheGeometry(roofPts, 24), antiqueBrassMat);
  roofMesh.castShadow = true;
  group.add(roofMesh);

  // 7. Hanging top brass ring
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 10, 24), antiqueBrassMat);
  ringMesh.position.y = 1.18;
  group.add(ringMesh);

  addContactShadow(group, textures.contactShadow, 1.05, 1.05, 0, 0);
  tagInteractiveGroup(group, 'lantern');
  return { group, candleLight, flameMesh };
}

function createBookParcelGroup(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hero-book-parcel';

  const kraftMat = new THREE.MeshStandardMaterial({
    map: textures.kraftAlbedo,
    roughness: 0.84,
    metalness: 0.02,
  });

  const twineMat = new THREE.MeshStandardMaterial({
    color: 0x9b7b56,
    roughness: 0.9,
    metalness: 0,
  });

  const waxSealMat = new THREE.MeshPhysicalMaterial({
    color: 0x7e191b,
    roughness: 0.32,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });

  const goldCrestMat = new THREE.MeshStandardMaterial({
    color: 0xd6a74a,
    metalness: 0.88,
    roughness: 0.22,
  });

  // 1. Beveled parcel box (bottom at y = 0)
  const boxShape = new THREE.Shape();
  boxShape.moveTo(-0.46, -0.58);
  boxShape.lineTo(0.46, -0.58);
  boxShape.lineTo(0.46, 0.58);
  boxShape.lineTo(-0.46, 0.58);
  boxShape.closePath();

  const parcelGeo = new THREE.ExtrudeGeometry(boxShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  parcelGeo.rotateX(-Math.PI / 2);
  const parcelMesh = new THREE.Mesh(parcelGeo, kraftMat);
  parcelMesh.position.y = 0.018;
  parcelMesh.castShadow = true;
  parcelMesh.receiveShadow = true;
  group.add(parcelMesh);

  // 2. Hemp twine wraps (X & Z loops)
  const twineLoopX = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.011, 8, 24),
    twineMat
  );
  twineLoopX.scale.set(3.4, 1.02, 1);
  twineLoopX.position.set(0, 0.14, 0);
  twineLoopX.castShadow = true;
  group.add(twineLoopX);

  const twineLoopZ = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.011, 8, 24),
    twineMat
  );
  twineLoopZ.rotation.y = Math.PI / 2;
  twineLoopZ.scale.set(4.2, 1.02, 1);
  twineLoopZ.position.set(0, 0.14, 0);
  twineLoopZ.castShadow = true;
  group.add(twineLoopZ);

  // 3. Crimson wax seal medallion on top
  const sealPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.115, 0),
    new THREE.Vector2(0.12, 0.016),
    new THREE.Vector2(0.095, 0.025),
    new THREE.Vector2(0.075, 0.018),
    new THREE.Vector2(0, 0.018),
  ];
  const sealMesh = new THREE.Mesh(new THREE.LatheGeometry(sealPts, 20), waxSealMat);
  sealMesh.position.set(0, 0.278, 0.12);
  sealMesh.castShadow = true;
  group.add(sealMesh);

  // 4. Tiny gold embossed crest inside the wax seal (offset Y to avoid Z-fighting)
  const crestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.008, 6), goldCrestMat);
  crestMesh.position.set(0, 0.299, 0.12);
  group.add(crestMesh);

  addContactShadow(group, textures.contactShadow, 1.35, 1.55, 0, 0);
  tagInteractiveGroup(group, 'parcel');
  return group;
}

function createAutumnLeavesInstancedMesh(): {
  mesh: THREE.InstancedMesh;
  floatingIndices: number[];
  floatingSeeds: Array<{ x: number; y: number; z: number; phase: number; speed: number }>;
} {
  // Sculpted autumn leaf shape
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.07, 0.03, 0.1, 0.09, 0.04, 0.14);
  leafShape.bezierCurveTo(0.07, 0.17, 0.03, 0.22, 0, 0.26);
  leafShape.bezierCurveTo(-0.03, 0.22, -0.07, 0.17, -0.04, 0.14);
  leafShape.bezierCurveTo(-0.1, 0.09, -0.07, 0.03, 0, 0);

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.004,
    bevelEnabled: false,
  });
  leafGeo.rotateX(-Math.PI / 2);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const count = 32;
  const instanced = new THREE.InstancedMesh(leafGeo, leafMat, count);
  instanced.castShadow = true;
  instanced.receiveShadow = true;
  instanced.frustumCulled = false;

  const autumnPalette = [
    new THREE.Color(0xb65424), // Burnt Sienna
    new THREE.Color(0xc8822a), // Amber Gold
    new THREE.Color(0x8e3a1c), // Russet Red
    new THREE.Color(0xd19f3e), // Warm Ochre
  ];

  const dummy = new THREE.Object3D();
  const floatingIndices: number[] = [];
  const floatingSeeds: Array<{ x: number; y: number; z: number; phase: number; speed: number }> =
    [];

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.45;
    const radius = 1.7 + ((i * 37) % 100) / 38;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.78;
    const scale = 0.85 + ((i * 19) % 30) / 100; // ±15% variation

    const isFloating = i >= 24;
    const y = isFloating ? 0.55 + (i - 24) * 0.24 : 0.008 + (i % 3) * 0.002;

    dummy.position.set(x, y, z);
    dummy.rotation.set(isFloating ? 0.35 : 0, (i * 1.1) % (Math.PI * 2), isFloating ? 0.25 : 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();

    instanced.setMatrixAt(i, dummy.matrix);
    instanced.setColorAt(i, autumnPalette[i % autumnPalette.length]);

    if (isFloating) {
      floatingIndices.push(i);
      floatingSeeds.push({
        x,
        y,
        z,
        phase: i * 0.85,
        speed: 0.65 + (i % 4) * 0.15,
      });
    }
  }

  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  instanced.computeBoundingSphere();

  return { mesh: instanced, floatingIndices, floatingSeeds };
}

export function buildBookstoreScene(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BookstoreSceneAssets {
  // Grounded carved oak reading desk table (top surface strictly at y = 0)
  const deskGeo = new THREE.CylinderGeometry(8.5, 8.8, 0.24, 48);
  const deskMat = new THREE.MeshStandardMaterial({
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.02,
    color: 0x6c462e,
    roughness: 0.62,
    metalness: 0.04,
  });
  const deskMesh = new THREE.Mesh(deskGeo, deskMat);
  deskMesh.position.y = -0.12;
  deskMesh.receiveShadow = true;
  scene.add(deskMesh);

  // Subtle parchment runner mat beneath the lectern (y = 0.002)
  const runnerGeo = new THREE.BoxGeometry(4.6, 0.012, 2.7);
  const runnerMat = new THREE.MeshStandardMaterial({
    color: 0xdccbb0,
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runnerMesh = new THREE.Mesh(runnerGeo, runnerMat);
  runnerMesh.position.set(0, 0.006, 0.1);
  runnerMesh.receiveShadow = true;
  scene.add(runnerMesh);

  // 1. Hero Open Book on Lectern (centerpiece)
  const openBook = createOpenBookLecternGroup(textures);
  openBook.position.set(0, 0.012, 0.15);
  scene.add(openBook);

  // 2. Stacked Classic Volumes (back-left)
  const stackedBooks = createStackedBooksCluster(textures);
  stackedBooks.position.set(-1.95, 0.012, -0.55);
  stackedBooks.rotation.y = 0.25;
  scene.add(stackedBooks);

  // 3. Brass Inkwell & Feather Quill (front-right)
  const quillInkwell = createQuillAndInkwellGroup(textures, isSoftwareGl);
  quillInkwell.position.set(1.58, 0.012, 0.45);
  quillInkwell.rotation.y = -0.35;
  scene.add(quillInkwell);

  // 4. Vintage Brass Reading Lantern (back-right)
  const { group: lantern, candleLight, flameMesh } = createBrassLanternGroup(
    textures,
    isSoftwareGl
  );
  lantern.position.set(1.85, 0.012, -0.88);
  scene.add(lantern);

  // 5. Wax-Sealed Dar Al-Warraq Book Parcel #1042 (front-left)
  const parcel = createBookParcelGroup(textures);
  parcel.position.set(-1.62, 0.012, 0.72);
  parcel.rotation.y = 0.34;
  scene.add(parcel);

  // 6. Instanced Autumn Leaves
  const { mesh: leavesMesh, floatingIndices, floatingSeeds } = createAutumnLeavesInstancedMesh();
  scene.add(leavesMesh);

  const interactables: THREE.Object3D[] = [openBook, stackedBooks, quillInkwell, lantern, parcel];

  const dispose = () => {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  };

  return {
    interactables,
    candleLight,
    flameMesh,
    leavesMesh,
    floatingLeafIndices: floatingIndices,
    floatingLeafSeeds: floatingSeeds,
    dispose,
  };
}
