import * as T from 'three';
import { emitter } from './lighting';
import { room, windows, lights } from '../project';
import { materials } from './materials';
import { box, cylinder, extrusion, graphic, group, identified, mesh, perimeterContact, plate, sphere, beam } from './geometry';

function oakNiche(parent: T.Group) {
  const panel = identified(group(parent, [1.71, 0, -4.74]), 'niche', 'Meşe kahve nişi', 'oak');
  box(panel, [4.57, 3.65, 0.045], [0, 1.825, -0.22], 'clay');
  const arch = new T.Path().moveTo(-1.88, 0.98).lineTo(-1.88, 1.98)
    .bezierCurveTo(-1.88, 2.76, -1.32, 3.12, -0.55, 3.12).lineTo(0.65, 3.12)
    .bezierCurveTo(1.43, 3.12, 1.9, 2.68, 1.9, 1.98).lineTo(1.9, 0.98).lineTo(-1.88, 0.98);
  const surround = new T.Shape().moveTo(-2.28, 0.015).lineTo(2.29, 0.015)
    .lineTo(2.29, 3.65).lineTo(-2.28, 3.65).lineTo(-2.28, 0.015);
  surround.holes.push(arch);
  extrusion(panel, surround, 0.245, 'oak', [0, 0, -0.188], 0.009);
  const reveal = new T.CatmullRomCurve3(arch.getPoints(15).slice(0, -1).map(point => new T.Vector3(point.x, point.y, 0.047)));
  mesh(panel, new T.TubeGeometry(reveal, 110, 0.007, 6, false), 'oakDark', [0, 0, 0]);
  const cabinet = identified(group(panel), 'bar-back-counter', 'Meşe hazırlık dolabı ve raf', 'oakDark');
  box(cabinet, [4.23, .79, .37], [.05, .472, .105], 'oakDark', .012, 'x');
  box(cabinet, [4.16, .075, .30], [.05, .039, .131], 'darkOlive', .006);
  for (let i = 0; i < 6; i++) {
    const x = -1.68 + i * .692;
    box(cabinet, [.681, .715, .024], [x, .480, .286], 'oak', .011);
    box(cabinet, [.105, .017, .037], [x + .16, .751, .297], 'metal', .006);
  }
  const back = identified(group(panel), 'clay-niche', 'Niş içi kil sıva', 'clay');
  box(back, [3.78, 1.15, 0.06], [0.01, 1.57, -0.19], 'clay');
  box(panel, [4.20, 0.04, 0.48], [0.05, 0.91, 0.065], 'stoneTop', 0.015, 'x');
  box(panel, [3.63, 0.032, 0.235], [0.02, 1.41, -0.055], 'oakDark', 0.008, 'x');
  box(panel, [1.03, 0.033, 0.21], [1.20, 1.82, -0.055], 'oakDark', 0.008, 'x');
  emitter(box(panel, [3.55, 0.009, 0.020], [0.01, 1.392, 0.014], 'light', 0.003), 'niche');
  for (const x of [-1.52, -0.34, 1.15]) {
    const light = new T.PointLight(lights.niche.color, lights.niche.intensity, 2.6, 2);
    light.position.set(x, 1.355, 0.235);
    light.userData.controlGroup = 'niche';
    panel.add(light);
  }

  graphic(panel, [-0.73, 2.42, -0.145], [1.95, 0.52], ctx => {
    ctx.fillStyle = '#f5e8d2';
    ctx.textAlign = 'center';
    ctx.font = 'normal .395px Georgia';
    ctx.fillText('EŞİK', .5, .65);
    ctx.font = '700 .075px Arial';
    ctx.fillText('K A H V E   &   T A S A R I M', .5, .91);
  });
  box(panel, [0.84, 0.54, 0.035], [1.16, 2.17, -0.151], 'darkOlive', 0.013);
  graphic(panel, [1.16, 2.17, -0.129], [0.79, 0.48], ctx => {
    ctx.fillStyle = '#ecdfc8';
    ctx.font = '600 .075px Arial';
    ctx.fillText('K A H V E   B A R I', 0.09, 0.18);
    ctx.fillRect(.09, .24, .81, .005);
    ctx.font = 'normal .074px Arial';
    const items = ['Espresso', 'Filtre Kahve', 'Cortado', 'Sütlü Kahve'];
    items.forEach((text, i) => { ctx.fillText(text, .09, .38 + i * .145); ctx.fillText(['95','110','120','135'][i], .77, .38 + i * .145); });
  });
  for (let i = 0; i < 9; i++) {
    const x = -1.58 + i * 0.147;
    cylinder(panel, 0.043, 0.032, 0.065, [x, 1.458, -0.013], i % 4 === 3 ? 'olive' : 'white', 16);
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.86 + i * 0.20;
    cylinder(panel, 0.062, 0.06, 0.161, [x, 1.917, -0.012], i % 2 ? 'cream' : 'darkOlive', 16);
    cylinder(panel, 0.064, 0.064, 0.018, [x, 2.003, -0.012], 'metal', 16);
  }
  for (let i = 0; i < 6; i++) {
    box(panel, [0.08, 0.146 + (i % 3) * .014, 0.045], [0.46 + i * 0.115, 1.50, -0.011], i % 2 ? 'cream' : 'paleClay', 0.012);
  }
}

function windowSide(parent: T.Group) {
  const wall = identified(group(parent), 'window-wall', 'Pencere duvarı · mineral sıva', 'plaster');
  box(wall, [room.wall, 0.72, 10.02], [-4.12, 0.36, 0], 'plaster');
  box(wall, [room.wall, 0.52, 10.02], [-4.12, 3.39, 0], 'plaster');
  const breaks = [[-5, -4.43], [-2.02, -1.82], [0.62, 0.82], [3.92, 5]];
  breaks.forEach(([a, b]) => box(wall, [room.wall, 2.42, b - a], [-4.12, 1.93, (a + b) / 2], 'plaster', 0.008));
  windows.forEach(({ start, end }, i) => {
    const center = (start + end) / 2;
    const length = end - start;
    const frame = identified(group(parent), 'window-' + i, 'Bronz pencere doğraması', 'metal');
    box(frame, [0.32, 0.051, length + 0.085], [-4.019, 0.742, center], 'stoneTop', 0.009, 'z');
    box(frame, [0.028, 0.023, length + 0.09], [-3.864, 0.724, center], 'shadowTrim', .004, 'z');
    box(frame,[.012,.006,length+.069],[-3.868,.742,center],'metal',.002,'z');
    box(frame,[.144,.018,length-.045],[-4.154,.747,center],'darkMetal',.005,'z');
    for (const z of [start + .012, end - .012]) {
      box(frame, [.175, 2.34, .022], [-4.071, 1.945, z], 'oakDark', .006);
    }
    for (const y of [0.772, 3.108]) {
      box(frame, [0.079, 0.073, length], [-4.081, y, center], 'darkMetal', 0.008);
      box(frame, [0.020, 0.016, length], [-4.025, y + 0.013, center], 'metal', 0.003);
    }
    for (const z of [start + .029, center, end - .029]) {
      box(frame, [0.083, 2.34, 0.051], [-4.081, 1.94, z], 'darkMetal', 0.005);
      box(frame, [0.018, 2.34, 0.014], [-4.028, 1.94, z + .009], 'metal', 0.002);
    }
    box(frame, [0.077, 0.038, length], [-4.077, 2.713, center], 'darkMetal', 0.005);
    for (const [left, right] of [[start + .045, center - .026], [center + .026, end - .045]]) {
      for (const [low, high] of [[.805, 2.694], [2.733, 3.075]]) {
        const glazing = mesh(frame, new T.PlaneGeometry(right - left, high - low), 'glass', [-4.114, (low + high) / 2, (left + right) / 2], false);
        glazing.rotation.y = Math.PI / 2;
        glazing.receiveShadow = false;
        glazing.raycast = () => {};
        for (const z of [left+.006,right-.006]) {
          box(frame,[.021,high-low,.012],[-4.074,(low+high)/2,z],'darkMetal',.002);
        }
        for (const y of [low + .005, high - .005]) {
          box(frame, [.026, .011, right - left], [-4.061, y, (left + right) / 2], 'darkMetal', .002);
        }
      }
    }
  });
}

function entrance(parent: T.Group) {
  const wall = identified(group(parent), 'entry-wall', 'Giriş duvarı · mineral sıva', 'plaster');
  const [a, b] = room.door;
  box(wall, [a + 4.12, 3.65, .24], [(a - 4.12) / 2, 1.825, 5.12], 'plaster');
  box(wall, [4.12 - b, 3.65, .24], [(b + 4.12) / 2, 1.825, 5.12], 'plaster');
  box(wall, [b - a, 0.81, .24], [(a + b) / 2, 3.245, 5.12], 'plaster');
  const door = identified(group(parent), 'entry-door', 'Bronz pivot kapı ve sabit yan panel', 'metal');
  const stile = a + 1.14;
  for (const x of [a + .04, stile, b - .04]) {
    box(door, [.068, 2.80, .092], [x, 1.4, 5.06], 'darkMetal', .007);
    box(door, [.024, 2.74, .017], [x, 1.4, 5.005], 'metal', .003);
  }
  for (const y of [0.055, 2.78]) box(door, [b - a - .04, .072, .092], [(a+b)/2, y, 5.06], 'darkMetal', .009);
  const leaf = identified(group(door), 'entry-leaf', 'Giriş kapı kanadı', 'metal');
  box(leaf, [.036, 2.65, .064], [a + .084, 1.415, 5.055], 'metal', .005);
  box(leaf, [.036, 2.65, .064], [stile - .048, 1.415, 5.055], 'metal', .005);
  box(leaf, [1.01, .115, .066], [a + .58, .146, 5.055], 'metal', .008);
  box(leaf, [1.01, .055, .066], [a + .58, 2.714, 5.055], 'metal', .006);
  mesh(leaf, new T.PlaneGeometry(.984, 2.478), 'glass', [a + .581, 1.442, 5.054], false).raycast = () => {};
  mesh(door, new T.PlaneGeometry(.400, 2.65), 'glass', [stile + .267, 1.418, 5.054], false).raycast = () => {};
  for (const y of [.865, 1.263]) {
    box(leaf, [.044, .043, .048], [stile - .13, y, 5.008], 'brass', .009);
    beam(leaf, [stile - .13, y, 5.017], [stile - .13, y, 4.933], .019, .025, 'metal');
  }
  beam(leaf, [stile - .13, .825, 4.935], [stile - .13, 1.305, 4.935], .024, .031, 'brass');
  for (const y of [.203, 2.591]) cylinder(leaf, .014, .014, .058, [a+.069, y, 5.017], 'brass', 12);
  box(door, [1.63, 0.013, 0.24], [(a+b)/2, .000, 5.07], 'stoneTop', .004, 'x');
  box(door,[1.53,.004,.024],[(a+b)/2,.009,5.035],'metal',.002,'x');
  for(const z of [4.982,4.998,5.014]) box(door,[1.52,.0015,.002],[(a+b)/2,.0084,z],'metal',.0005,'x');
  box(leaf,[.068,.004,.12],[a+.102,.009,5.071],'darkMetal',.002);
  box(leaf,[.104,.023,.013],[stile-.107,1.113,5.017],'darkMetal',.005);
  graphic(leaf, [a+.579,1.63,4.995], [.34,.103], ctx => {
    ctx.fillStyle = '#eee7d9';
    ctx.fillRect(.08,.14,.84,.69);
    ctx.fillStyle = '#404a3b';
    ctx.textAlign = 'center';
    ctx.font = '600 .25px Georgia';
    ctx.fillText('EŞİK', .5, .61);
  }, Math.PI);

}

const leafBlade = new T.BufferGeometry();
leafBlade.setAttribute('position', new T.Float32BufferAttribute([
  0, 0, 0, -.19, .23, .036, .17, .24, .030, 0, .35, .074,
  -.23, .51, .025, .24, .52, .020, 0, .67, .062,
  -.12, .78, -.013, .12, .78, -.018, 0, 1, -.055,
], 3));
leafBlade.setIndex([0,2,3,0,3,1,1,3,4,3,6,4,2,5,3,3,5,6,4,6,7,5,8,6,6,8,9,6,9,7]);
leafBlade.computeVertexNormals();
const leafMaterial = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.83, side: T.DoubleSide });
const leafColors = ['#545f42','#6f7855','#7f8668','#455238','#8b8d70','#647058'].map(color => new T.Color(color));
const slimBranch = new T.CylinderGeometry(.63, 1, 1, 6);

export function leafyPlant(parent: T.Object3D, x: number, y: number, z: number, scale = 1, pot = true, exterior = false) {
  const arrangement = group(parent, [x, y, z]);
  arrangement.scale.setScalar(scale);
  if (pot) {
    const profile = [[0,0],[.148,0],[.172,.025],[.181,.097],[.234,.306],[.245,.346],[.240,.357],[.219,.357],[.217,.334],[.213,.311],[0,.311]];
    mesh(arrangement, new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r,h)), 42), 'clayOpaque', [0,0,0]);
    cylinder(arrangement, .218, .212, .012, [0, .333, 0], 'darkSoil');
  }
  const h = pot ? 0.337 : 0;
  let seed = Math.abs(Math.round(x * 17681 + z * 31171)) + 89;
  function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  const stems = exterior ? 9 : 6;
  const leaves = new T.InstancedMesh(leafBlade, leafMaterial, stems * 7 * 10);
  const branches = new T.InstancedMesh(slimBranch, materials.oakDark, stems * 8);
  const dummy = new T.Object3D();
  const up = new T.Vector3(0, 1, 0);
  let foliageIndex = 0;
  let stemIndex = 0;
  function branch(from: T.Vector3, tip: T.Vector3, radius: number) {
    const direction = tip.clone().sub(from);
    dummy.position.copy(from).lerp(tip, .5);
    dummy.quaternion.setFromUnitVectors(up, direction.clone().normalize());
    dummy.scale.set(radius, direction.length(), radius);
    dummy.updateMatrix();
    branches.setMatrixAt(stemIndex++,dummy.matrix);
  }
  for (let i = 0; i < stems; i++) {
    const direction = i * 2.399 + rand() * .45;
    const spread = .27 + rand() * .23;
    const trunk = new T.Vector3((rand() - .5) * .06, h, (rand() - .5) * .06);
    const top = new T.Vector3(Math.cos(direction) * spread, h + .63 + rand() * .61, Math.sin(direction) * spread);
    branch(trunk, top, .010 + rand() * .011);
    for (let j = 0; j < 7; j++) {
      const along = .34 + .102 * j;
      const base = trunk.clone().lerp(top, along);
      const yaw = direction + (j % 2 ? .99 : -.91) + (rand() - .5) * .62;
      const length = (.155 + rand() * .105) * (1.25 - .46 * along);
      const twig = new T.Vector3(Math.cos(yaw) * length, .073 + rand() * .087, Math.sin(yaw) * length);
      branch(base, base.clone().add(twig), .0038);
      for (let k = 0; k < 10; k++) {
        const leafYaw = yaw + (k % 2 ? 1.0 : -1.0) + (rand() - .5) * .76;
        const axis = new T.Vector3(Math.cos(leafYaw), .29 + rand() * .48, Math.sin(leafYaw)).normalize();
        dummy.position.copy(base).addScaledVector(twig, .23 + k * .081);
        dummy.quaternion.setFromUnitVectors(up, axis);
        dummy.rotateY((rand() - .5) * 1.4);
        const size = .082 + rand() * .066;
        dummy.scale.set(size * (.64 + .35 * rand()), size, size);
        dummy.updateMatrix();
        leaves.setMatrixAt(foliageIndex,dummy.matrix);
        leaves.setColorAt(foliageIndex++,leafColors[Math.floor(rand() * leafColors.length)]);
      }
    }
  }
  leaves.count = foliageIndex;
  branches.count = stemIndex;
  leaves.castShadow = !exterior;
  leaves.receiveShadow = true;
 branches.castShadow = !exterior;
  branches.receiveShadow = true;
  arrangement.add(leaves,branches);
  return arrangement;
}

function courtyard(parent: T.Group) {
  box(parent, [12, .14, 17], [-9.95, -.25, .6], 'exterior');
  box(parent, [10, .12, 3.3], [0, -.18, 6.78], 'exterior');
  box(parent, [4.1, .085, 12.9], [-6.15, -.087, 0], 'stone', .008);
  box(parent, [0.20, .58, 16], [-9.26, 0.21, 0], 'exterior', .025);
  box(parent, [4.2, .30, 10.7], [-11.23, -.07, .5], 'darkSoil', .02);
  for (const [x, z, s] of [[-8.28, -3.50, 2.15], [-8.74, -.14, 2.55], [-8.18, 3.04, 1.91], [-10.2, 4.1, 2.8], [-11.2, -4.5, 2.9], [-11.8, 1.3, 2.8]]) {
    leafyPlant(parent, x, -.07, z, s, false, true);
  }
  for (const z of [-5.1, -3.15, -1.3, 0.55, 2.45, 4.37]) {
    box(parent, [3.8, .009, .012], [-6.09, -.04, z], 'exterior', 0);
  }
  box(parent, [.26, 1.58, 18], [-13.19, .58, -.37], 'plaster', 0, 'y', false);
  box(parent, [.36, .088, 18], [-13.19, 1.395, -.37], 'stone', .012, 'z', false);
  for (const z of [-5.37, -2.44, .54, 3.52, 6.50]) {
    box(parent, [.35, 1.69, .21], [-13.09, .63, z], 'plaster', .016);
  }
  for (const z of [-3.3, .0, 3.3]) {
    const path = cylinder(parent, .039, .042, .027, [-6.7, -.029, z], 'light', 20, false);
    emitter(path, 'accent');
    const light = new T.PointLight('#ffd6a2', 4.1, 2.5, 2);
    light.position.set(-6.7, .125, z);
    light.userData.controlGroup = 'accent';
    parent.add(light);
  }
}

function rightWall(parent: T.Group) {
  const right = identified(group(parent), 'east-wall', 'Doğu duvarı · mineral sıva', 'plaster');
  box(right, [.24, 3.65, 10.22], [4.12, 1.825, 0], 'plaster');
  const feature = identified(group(parent), 'display-wall', 'Kil ve meşe sergileme duvarı', 'clay');
  box(feature, [.042, 3.61, 3.86], [3.971, 1.825, 1.08], 'clay', .018);
  box(feature, [.10, .095, 3.86], [3.945, .06, 1.08], 'oakDark', .013);
  for (let i = 0; i < 21; i++) {
    box(feature, [.055, 3.46, .037], [3.922, 1.78, 2.842 + i * .061], 'oak', .013);
  }
  const plaque = box(feature, [.036, .41, 1.26], [3.924, 1.68, 1.28], 'darkOlive', .015);
  plaque.castShadow = false;
  graphic(feature, [3.903, 1.68, 1.28], [1.20, .38], ctx => {
    ctx.fillStyle = '#efe4cf';
    ctx.font = '500 .222px Georgia';
    ctx.fillText('Kavis 01', .07, .52);
    ctx.fillRect(.075, .64, .62, .006);
    ctx.font = '600 .052px Arial';
    ctx.fillText('E Ş İ K   M O B İ L Y A   S E R İ S İ', .075, .82);
  }, -Math.PI / 2);
  const sideboard = identified(group(parent), 'sideboard', 'Meşe konsol ve seramikler', 'oak');
  box(sideboard, [.45, .68, 1.62], [3.764, .46, -.39], 'oak', .029, 'z');
  box(sideboard, [.48, .035, 1.7], [3.755, .824, -.39], 'stoneTop', .011);
  box(sideboard, [.35, .10, 1.5], [3.795, .097, -.39], 'darkMetal', .01);
  for (const z of [-.85,-.37,.11]) {
    box(sideboard, [.014,.58,.012], [3.534,.46,z], 'shadowTrim', .002);
    box(sideboard, [.023,.019,.106], [3.526,.62,z+.12], 'metal', .006);
  }
  sphere(sideboard,.121,[3.74,.955,-.51],'cream',[.83,1.08,.83]);
  cylinder(sideboard,.037,.047,.085,[3.74,1.064,-.51],'cream',22);
  sphere(sideboard,.105,[3.74,.929,-.17],'clayOpaque',[.72,.88,.72]);
  cylinder(sideboard,.030,.038,.061,[3.74,1.021,-.17],'clayOpaque',22);
}

export function architecture(parent: T.Group) {
  const floor = identified(group(parent), 'floor', 'Honlu terrazzo döşeme', 'stone');
  box(floor, [8.44, room.slab, 10.48], [0, -room.slab / 2, 0], 'stone', 0, 'z', false);
  for (const x of [-2, 0, 2]) {
    const seam = box(floor, [.004, .003, 10.03], [x, -.0009, 0], 'exterior', 0, 'x', false);
    seam.raycast = () => {};
  }
  for (const z of [-3.35, -1.35, .65, 2.65]) {
    const seam = box(floor, [8.03, .003, .004], [0, -.0009, z], 'exterior', 0, 'x', false);
    seam.raycast = () => {};
  }
  perimeterContact(floor, 9.97, .43, [-3.785,.0016,0]);
  perimeterContact(floor, 9.97, .43, [3.785,.0016,0], Math.PI);
  perimeterContact(floor, 7.97, .43, [0,.0016,-4.785], -Math.PI/2);
  const ceiling = identified(group(parent), 'ceiling', 'Mineral tavan ve ahşap kirişler', 'plaster');
  box(ceiling, [8.48, .15, 10.5], [0, 3.725, 0], 'ceiling');
  for (const z of [-1.76, .64, 3.95]) box(ceiling, [8.07, .13, .127], [0, 3.55, z], 'oakDark', .01, 'x');
  const soffit = identified(group(ceiling), 'bar-soffit', 'Meşe akustik servis tavanı', 'oak');
  box(soffit, [4.35, .053, 2.80], [1.58, 3.624, -3.50], 'shadowTrim', .013);
  for (let i = 0; i < 30; i++) {
    box(soffit, [.061, .067, 2.757], [-.51 + i * .144, 3.575, -3.501], i % 7 === 0 ? 'oakDark' : 'oak', .008, 'z');
  }
  for (const z of [-4.875, -2.126]) {
    box(soffit, [4.35, .054, .052], [1.58, 3.575, z], 'oakDark', .009, 'x');
  }

  const back = identified(group(parent), 'back-wall', 'Arka duvar · mineral sıva', 'plaster');
  box(back, [8.42, 3.65, .24], [0, 1.825, -5.12], 'plaster');
  box(back, [3.40, .083, .041], [-2.30, .055, -4.972], 'oakDark', .009, 'x');
  box(back, [2.26, 2.06, .038], [-2.24, 1.94, -4.966], 'clay', .015);
  box(back, [1.48, 1.55, .045], [-2.24, 2.02, -4.936], 'oakDark', .019);
  graphic(back, [-2.24, 2.02, -4.909], [1.405, 1.47], ctx => {
    ctx.fillStyle = '#dccab0'; ctx.fillRect(0,0,1,1);
    ctx.fillStyle = '#9b5b43'; ctx.beginPath(); ctx.arc(.52,.46,.294,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#52624a'; ctx.beginPath(); ctx.ellipse(.54,.51,.28,.145,-.77,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#e9d8bd'; ctx.lineWidth=.014;
    for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(.51+i*.015,.49,.155+i*.025,.29,-.7,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle='#594837';ctx.font='600 .035px Arial';ctx.fillText('E Ş İ K   /   G Ü N   I Ş I Ğ I',.09,.91);
  });

  windowSide(parent);
  rightWall(parent);
  entrance(parent);
  oakNiche(parent);
  courtyard(parent);
  for (const [x, z, w, d] of [[-3.976, 0, .048, 10], [3.975, 0, .05, 10], [-1.50, 4.974, 5.01, .043], [3.35, 4.974, 1.29, .043]]) {
    box(parent, [w, .066, d], [x, .039, z], 'oakDark', .006, d > w ? 'z' : 'x');
  }
  const mat = identified(group(parent), 'entry-mat','Dokulu giriş paspası', 'fabric');
  plate(mat, 1.49, .85, .075, .012, 'fabric', [1.89, .004, 4.36]);
}
