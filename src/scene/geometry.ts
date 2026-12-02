import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { MaterialId, XYZ } from '../project';
import { materials, materialId, type SceneMaterial } from './materials';

export type Selection = { id: string; label: string; material?: MaterialId; piece?: string };
const boxes = new Map<string, T.BufferGeometry>();

function planarUv(geometry: T.BufferGeometry, scale: number, grain: 'x' | 'y' | 'z') {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    const n = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const axis = n.indexOf(Math.max(...n));
    const at = [position.getX(i), position.getY(i), position.getZ(i)];
    const axes = [0, 1, 2].filter(a => a !== axis);
    const long = { x: 0, y: 1, z: 2 }[grain];
    if (axes[0] === long) axes.reverse();
    uv.setXY(i, 0.5 + at[axes[0]] / scale, 0.5 + at[axes[1]] / scale);
  }
  return geometry;
}

export function identified<TObject extends T.Object3D>(node: TObject, id: string, label: string, surface?: SceneMaterial, piece?: string) {
  node.name = id;
  node.userData.selection = { id, label, material: surface ? materialId(surface) : undefined, piece } satisfies Selection;
  return node;
}

export function group(parent: T.Object3D, position: XYZ = [0, 0, 0], yaw = 0) {
  const node = new T.Group();
  node.position.set(...position);
  node.rotation.y = yaw;
  parent.add(node);
  return node;
}

export function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: SceneMaterial | T.Material, location: XYZ, cast = true) {
  const item = new T.Mesh(geometry, typeof material === 'string' ? materials[material] : material);
  item.position.set(...location);
  item.castShadow = cast;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

export function box(parent: T.Object3D, size: XYZ, location: XYZ, material: SceneMaterial, round = 0, grain: 'x' | 'y' | 'z' = 'y', cast = true) {
  const scale = materials[material].userData.scale as number | undefined;
  const key = [size, round, scale, grain].join('/');
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = round > 0 ? new RoundedBoxGeometry(...size, 2, round) : new T.BoxGeometry(...size);
    if (scale) planarUv(geometry, scale, grain);
    boxes.set(key, geometry);
  }
  return mesh(parent, geometry, material, location, cast);
}

export function cylinder(parent: T.Object3D, rt: number, rb: number, height: number, location: XYZ, material: SceneMaterial, segments = 32, cast = true) {
  const geometry = new T.CylinderGeometry(rt, rb, height, segments);
  const textureScale = materials[material].userData.scale as number | undefined;
  if (textureScale) planarUv(geometry, textureScale, 'z');
  return mesh(parent, geometry, material, location, cast);
}

export function beam(parent: T.Object3D, from: XYZ, to: XYZ, width: number, depth: number, material: SceneMaterial, round = 0.008) {
  const a = new T.Vector3(...from);
  const b = new T.Vector3(...to);
  const center = b.clone().add(a).multiplyScalar(0.5);
  const item = box(parent, [width, a.distanceTo(b), depth], center.toArray(), material, round);
  item.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return item;
}

export function extrusion(parent: T.Object3D, shape: T.Shape, depth: number, material: SceneMaterial, location: XYZ, bevel = 0.009) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 22,
  });
  const scale = materials[material].userData.scale as number | undefined;
  if (scale) planarUv(geometry, scale, 'y');
  return mesh(parent, geometry, material, location);
}

export function roundedRect(w: number, h: number, r: number) {
  const x = -w / 2;
  const y = -h / 2;
  return new T.Shape().moveTo(x + r, y).lineTo(-x - r, y)
    .quadraticCurveTo(-x, y, -x, y + r).lineTo(-x, -y - r)
    .quadraticCurveTo(-x, -y, -x - r, -y).lineTo(x + r, -y)
    .quadraticCurveTo(x, -y, x, -y - r).lineTo(x, y + r)
    .quadraticCurveTo(x, y, x + r, y);
}

export function plate(parent: T.Object3D, w: number, d: number, radius: number, thickness: number, material: SceneMaterial, location: XYZ, bevel = .012) {
  const item = extrusion(parent, roundedRect(w, d, radius), thickness, material, location, bevel);
  item.rotation.x = -Math.PI / 2;
  return item;
}

export function sphere(parent: T.Object3D, r: number, location: XYZ, material: SceneMaterial, scale: XYZ = [1, 1, 1], cast = true) {
  const item = mesh(parent, new T.SphereGeometry(r, 18, 12), material, location, cast);
  item.scale.set(...scale);
  return item;
}

const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 64;
const ctx = shadowCanvas.getContext('2d')!;
const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
gradient.addColorStop(0, 'rgba(24,18,11,.62)');
gradient.addColorStop(0.45, 'rgba(24,18,11,.36)');
gradient.addColorStop(1, 'rgba(24,18,11,0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 64, 64);
const shadowTex = new T.CanvasTexture(shadowCanvas);
const shadeMaterials = new Map<number, T.MeshBasicMaterial>();

export function contact(parent: T.Object3D, x: number, z: number, w: number, d: number, opacity = 0.50, y = 0.003) {
  let material = shadeMaterials.get(opacity);
  if (!material) {
    material = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    shadeMaterials.set(opacity, material);
  }
  const shade = mesh(parent, new T.PlaneGeometry(w, d), material, [x, y, z], false);
  shade.rotation.x = -Math.PI / 2;
  shade.raycast = () => {};
  return shade;
}

export function graphic(parent: T.Object3D, location: XYZ, size: [number, number], draw: (ctx: CanvasRenderingContext2D) => void, yaw = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round(canvas.width * size[1] / size[0]);
  const context = canvas.getContext('2d')!;
  context.scale(canvas.width, canvas.height);
  draw(context);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new T.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.06, depthWrite: false, toneMapped: false });
  const plane = mesh(parent, new T.PlaneGeometry(...size), material, location, false);
  plane.rotation.y = yaw;
  plane.raycast = () => {};
  return plane;
}

const perimeterCanvas = document.createElement('canvas');
perimeterCanvas.width = 64;
perimeterCanvas.height = 2;
const perimeterContext = perimeterCanvas.getContext('2d')!;
const perimeterFade = perimeterContext.createLinearGradient(0,0,64,0);
perimeterFade.addColorStop(0,'rgba(35,25,19,.43)');
perimeterFade.addColorStop(.25,'rgba(35,25,19,.15)');
perimeterFade.addColorStop(1,'rgba(35,25,19,0)');
perimeterContext.fillStyle = perimeterFade;
perimeterContext.fillRect(0,0,64,2);
const perimeterMaterial = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(perimeterCanvas), transparent: true, opacity: .48, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
});

export function perimeterContact(parent: T.Object3D, length: number, reach: number, at: XYZ, yaw = 0) {
  const strip = mesh(parent,new T.PlaneGeometry(reach,length),perimeterMaterial,at,false);
  strip.rotation.set(-Math.PI/2,0,yaw);
  strip.raycast = () => {};
}
