import * as T from 'three';
import type { MaterialId } from '../project';

export const textureManager = new T.LoadingManager();
const loader = new T.TextureLoader(textureManager);
let loading = false;
textureManager.onStart = () => { loading = true; };
textureManager.onProgress = (_url, loaded, total) => { loading = loaded < total; };
export const texturesComplete = () => !loading;
function map(name: string, isColor = false) {
  const texture = loader.load(`${import.meta.env.BASE_URL}textures/${name}.webp`);
  if (isColor) texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function physical(name: string, color: string, normal: number, roughness: number, scale: number) {
  const material = new T.MeshStandardMaterial({
    color, map: map(name + '-color', true),
    normalMap: map(name + '-normal'), normalScale: new T.Vector2(normal, normal),
    roughnessMap: map(name + '-roughness'), roughness,
  });
  material.userData.scale = scale;
  return material;
}

function solid(color: string, roughness = 0.75, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

const oak = physical('oak', '#eee2cf', 0.31, 0.91, 1.83);
const plaster = physical('plaster', '#fff8ed', 0.20, 1, 1);
const stone = physical('floor', '#f0e5d5', 0.29, 0.91, 2);
const clay = physical('clay', '#fff6ec', 0.050, 1, 2);
const fabric = physical('fabric', '#757a5a', 0.27, 1, 0.365);
const redFabric = fabric.clone();
redFabric.color.set('#975846');
const oakDark = oak.clone();
oakDark.color.set('#caab83');
const stoneTop = stone.clone();
stoneTop.color.set('#fff2d6');
stoneTop.roughness = 0.81;
const flutedOak = oak.clone();
flutedOak.color.set('#7b8d74');
flutedOak.roughness = .98;
const glass = new T.MeshPhysicalMaterial({
  color: '#d5dddb', roughness: .14, metalness: .19,
  opacity: .065, transparent: true, depthWrite: false, side: T.DoubleSide,
});
glass.onBeforeCompile = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float grazing = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
    diffuseColor.a = mix(diffuseColor.a, .31, pow(grazing, 3.4));
    #include <opaque_fragment>
  `);
};
const bronze = solid('#8e745c', .65, .71);
bronze.roughnessMap = map('bronze-brush');
bronze.userData.scale = .24;
const brass = solid('#bc925d', .59, .73);
brass.roughnessMap = bronze.roughnessMap;

export const materials = {
  oak, plaster, stone, fabric, clay, redFabric, oakDark, stoneTop,
  metal: bronze,
  darkMetal: solid('#282722', 0.46, 0.64),
  aluminum: solid('#a6a6a0', 0.28, 0.75),
  ceiling: solid('#e3d8c6'),
  white: solid('#f0e2c8', 0.36),
  cream: solid('#e8d8ba', 0.56),
  espresso: solid('#321f14', 0.38),
  olive: solid('#414c3c', 0.62),
  darkOlive: solid('#252f25', 0.72),
  clayOpaque: solid('#9e6349'),
  paleClay: solid('#b4775b'),
  shadowTrim: solid('#4b382d'),
  exterior: solid('#bdaf92'),
  darkSoil: solid('#4b4030'),
  leaf: solid('#5a6540'),
  lightLeaf: solid('#7b8050'),
  darkLeaf: solid('#424f34'),
  glass, flutedOak,
  light: new T.MeshBasicMaterial({ color: '#ffe9bb' }),
  brass,
};
export type SceneMaterial = keyof typeof materials;

export function materialId(value: SceneMaterial): MaterialId | undefined {
  switch (value) {
    case 'oak': case 'oakDark': case 'flutedOak': return 'oak';
    case 'stone': case 'stoneTop': return 'stone';
    case 'plaster': return 'plaster';
    case 'fabric': case 'redFabric': return 'fabric';
    case 'clay': case 'clayOpaque': case 'paleClay': return 'clay';
    case 'metal': case 'darkMetal': case 'brass': case 'aluminum': return 'metal';
    default: return undefined;
  }
}
