import * as T from 'three';
import { kavis, pieces, type KavisPart } from '../project';
import { box, cylinder, extrusion, group, identified, mesh, roundedRect } from './geometry';

const outline = new T.Shape().moveTo(-.356,.009).quadraticCurveTo(-.277,.334,-.233,.49)
  .quadraticCurveTo(-.199,.654,-.071,.663).lineTo(.218,.655)
  .quadraticCurveTo(.358,.65,.347,.526).lineTo(.291,.009).lineTo(.197,.009)
  .lineTo(.247,.519).quadraticCurveTo(.251,.568,.201,.569).lineTo(-.065,.572)
  .quadraticCurveTo(-.128,.565,-.146,.477).quadraticCurveTo(-.232,.189,-.267,.009).lineTo(-.356,.009)
  .getPoints(33).slice(0,-1);

function clip(points: T.Vector2[], axis: 'x' | 'y', at: number, sign: number) {
  const result: T.Vector2[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const aInside = sign * (a[axis] - at) >= 0;
    const bInside = sign * (b[axis] - at) >= 0;
    if (aInside) result.push(a);
    if (aInside !== bInside) result.push(a.clone().lerp(b, (at - a[axis]) / (b[axis] - a[axis])));
  }
  return result;
}

const grainLine = new T.CatmullRomCurve3([
  [-.226,.393],[-.175,.522],[-.10,.604],[.041,.610],[.191,.610],[.278,.570],[.285,.474],[.284,.396],
].map(([x,y])=>new T.Vector3(x,y,0))).getSpacedPoints(72);
const grainSegments = grainLine.slice(0,-1).map((a,i)=>{
  const b=grainLine[i+1];
  return { x:a.x, y:a.y, dx:b.x-a.x, dy:b.y-a.y, distance:i*grainLine[0].distanceTo(grainLine[1]) };
});

function bendGrain(geometry:T.BufferGeometry,data:KavisPart) {
  const positions=geometry.getAttribute('position');
  const normals=geometry.getAttribute('normal');
  const uv=geometry.getAttribute('uv');
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i)+data.position[2];
    const y=positions.getY(i)+data.position[1];
    let closest=Infinity, u=0, v=0;
    for (const segment of grainSegments) {
      const {dx,dy}=segment;
      const length=Math.hypot(dx,dy);
      const t=T.MathUtils.clamp(((x-segment.x)*dx+(y-segment.y)*dy)/(length*length),0,1);
      const px=x-segment.x-t*dx, py=y-segment.y-t*dy;
      const d=px*px+py*py;
      if(d>=closest) continue;
      closest=d;
      u=(-dy*px+dx*py)/length;
      v=segment.distance+t*length;
    }
    if(Math.abs(normals.getZ(i))<.5) u+=positions.getZ(i);
    uv.setXY(i,.5+u/1.83,.18+v/1.83);
  }
}

function layer(part: T.Group, points: T.Vector2[], data: KavisPart, x: number, thickness: number, edge = .0015) {
  const local = points.map(point => new T.Vector2(point.x - data.position[2], point.y - data.position[1]));
  const slab = extrusion(part, new T.Shape(local), thickness, 'oak', [x,0,0], edge);
  slab.rotation.y = -Math.PI / 2;
  if(data.kind==='rail') bendGrain(slab.geometry,data);
  return slab;
}

function sideComponent(part: T.Group, data: KavisPart) {
  const rail = data.kind === 'rail';
  const profile = rail ? outline : clip(outline,'x',0,data.end==='front' ? 1 : -1);
  const half = rail ? 1 : -1;
  const outside = clip(profile,'y',kavis.jointY + half * .002,half);
  const central = clip(profile,'y',kavis.jointY + (rail ? .032 : .028),half);
  // Outer plies leave a 26 mm central pocket. The leg tongue fills that pocket up to its shoulder.
  layer(part,outside,data,.0305,.017);
  layer(part,central,data,.013,.026,0);
  layer(part,outside,data,-.0135,.017);
  const side = Math.sign(data.position[0]);
  if (rail) {
    box(part,[.022,.101,.043],[-side*.038,.142,-.189],'oakDark',.005);
  } else {
    const isFront = data.end === 'front';
    box(part,[.051,.009,isFront?.077:.074],[0,.0045,0],'darkMetal',.0035);
    const supportY = isFront ? .284 : .234;
    const traverseZ = isFront ? .238 : -.224;
    box(part,[.049,.024,.047],[-side*.046,supportY,traverseZ-data.position[2]],'oakDark',.004);
  }
}

function hardware(part: T.Group) {
  cylinder(part,.004,.004,.030,[0,-.015,0],'metal',14);
  cylinder(part,.010,.010,.0023,[0,.0012,0],'shadowTrim',20);
  cylinder(part,.0074,.0086,.0043,[0,.004,0],'brass',20);
  cylinder(part,.0027,.0027,.0006,[0,.0064,0],'darkMetal',6);
}

function bowed(item: T.Mesh<T.BufferGeometry>, amount: number) {
  item.geometry = item.geometry.clone();
  const positions = item.geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++) positions.setZ(i,positions.getZ(i)+amount*positions.getX(i)**2);
  item.geometry.computeVertexNormals();
}

function upholstery(part: T.Group, data: KavisPart) {
  const padded = box(part,[data.size[0],.095,data.size[2]],[0,0,0],'fabric',.042,'z');
  padded.geometry = padded.geometry.clone();
  const positions = padded.geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++) {
    const radius = (positions.getX(i)/(data.size[0]/2))**2 + (positions.getZ(i)/.256)**2;
    positions.setY(i,positions.getY(i)+Math.max(0,1-radius)*.008);
  }
  padded.geometry.computeVertexNormals();
  const points = roundedRect(data.size[0]-.010,data.size[2]-.009,.048).getSpacedPoints(80).slice(0,-1);
  const border = new T.CatmullRomCurve3(points.map(point => new T.Vector3(point.x,-.009,point.y)),true);
  mesh(part,new T.TubeGeometry(border,80,.0024,6,true),'darkOlive',[0,0,0]);
}

export function buildKavis(parent: T.Group) {
  const chair = identified(group(parent,[0,.012,0]),'kavis-01','Kavis 01 modüler sandalye','oak');
  for (const data of pieces) {
    const part = identified(group(chair,data.position),'kavis-'+data.id,data.name,data.material,data.id);
    part.rotation.set(...data.rotation);
    part.userData.assembly = data;
    switch(data.kind) {
      case 'rail': case 'leg':
        sideComponent(part,data);
        break;
      case 'bolt':
        hardware(part);
        break;
      case 'traverse':
        box(part,[.438,data.size[1],data.size[2]],[0,0,0],'oakDark',.010,'x');
        for(const side of [-1,1]) box(part,[.027,.051,.046],[side*.2185,-.011,0],'oak',.005,'x');
        break;
      case 'seat':
        box(part,data.size,[0,0,0],'oak',.009,'z');
        break;
      case 'back':
        bowed(box(part,[.464,.285,.049],[0,0,0],'oak',.020,'x'),.74);
        bowed(box(part,[.437,.179,.030],[0,-.010,.034],'fabric',.015,'x'),.74);
        break;
      case 'pad':
        upholstery(part,data);
        break;
    }
  }
  return chair;
}
