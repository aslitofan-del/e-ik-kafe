import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { banquetteTables, banquetteTableX, banquetteChairX, bar, commonTable, commonChairs, exhibit, lights } from '../project';
import { beam, box, contact, cylinder, extrusion, graphic, group, identified, mesh, plate, roundedRect, sphere } from './geometry';
import { materials } from './materials';
import { emitter } from './lighting';
import { buildKavis } from './kavis';
import { leafyPlant } from './architecture';

function cup(parent: T.Object3D, x: number, y: number, z: number, color: 'white' | 'olive' | 'clayOpaque' = 'white', size = 1) {
  const shape = group(parent, [x, y, z]);
  shape.scale.setScalar(size);
  cylinder(shape, .083, .066, .014, [0,.007,0], color, 24);
  mesh(shape, new T.LatheGeometry([
    new T.Vector2(.030,.013), new T.Vector2(.046,.027), new T.Vector2(.051,.063),
    new T.Vector2(.052,.073), new T.Vector2(.047,.075), new T.Vector2(.045,.065), new T.Vector2(.033,.023), new T.Vector2(0,.022),
  ], 28), color, [0,0,0]);
  cylinder(shape, .044, .044, .003, [0,.063,0], 'espresso',24);
  mesh(shape, new T.TorusGeometry(.023,.005,7,18), color, [.052,.043,0]);
}

function diningChair(parent: T.Object3D, x: number, z: number, yaw: number, id: string, red = false) {
  contact(parent, x, z, .72, .70, .52);
  const seat = identified(group(parent, [x, 0, z], yaw), id, 'Kavis masa sandalyesi', 'oak');
  plate(seat, .47, .466, .105, .027, 'oak', [0, .418, .005]);
  box(seat, [.428, .047, .413], [0, .458, .017], red ? 'redFabric' : 'fabric', .045, 'z');
  for (const s of [-1, 1]) {
    beam(seat, [s*.213,.013,.205], [s*.171,.436,.152], .043,.046,'oakDark',.012);
    beam(seat, [s*.208,.013,-.225], [s*.174,.446,-.16], .049,.049,'oakDark',.012);
    beam(seat, [s*.174,.415,-.16], [s*.189,.819,-.211], .043,.048,'oak',.011);
    box(seat,[.046,.012,.042],[s*.213,.006,.205],'darkMetal',.005);
    box(seat,[.046,.012,.042],[s*.208,.006,-.225],'darkMetal',.005);
    box(seat,[.034,.058,.33],[s*.162,.401,0],'oak',.008,'z');
    contact(seat,s*.213,.205,.137,.151,.7,.002);
    contact(seat,s*.208,-.225,.137,.151,.7,.002);
    const fitting = cylinder(seat,.008,.008,.004,[s*.172,.412,-.186],'brass',16);
    fitting.rotation.x = Math.PI/2;
  }
  const back = box(seat,[.446,.179,.053],[0,.772,-.202],'oak',.025,'x');
  const g = back.geometry.clone();
  const p = g.getAttribute('position');
  for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)+.90*p.getX(i)**2);
  g.computeVertexNormals();
  back.geometry = g;
  back.rotation.x = -.105;
}

function banquette(parent: T.Group) {
  const bank = identified(group(parent), 'banquette', 'Pencere bankı · zeytin dokuma', 'fabric');
  contact(bank, -3.58, -.37, 1.45, 7.57, .54);
  box(bank,[.46,.071,7.26],[-3.69,.0355,-.391],'shadowTrim',.022,'z');
  box(bank,[.675,.31,7.35],[-3.595,.217,-.39],'oakDark',.045,'z');
  box(bank,[.73,.039,7.4],[-3.58,.389,-.39],'oak',.025,'z');
  for(let i=0;i<6;i++) {
    const z=-3.47+i*1.225;
    box(bank,[.688,.092,1.207],[-3.566,.449,z],'fabric',.046,'z');
    box(bank,[.188,.377,1.207],[-3.725,.615,z],'fabric',.083,'z').rotation.z = -.095;
    box(bank,[.019,.008,1.155],[-3.224,.467,z],'darkOlive',.004);
  }
  banquetteTables.forEach((z,i) => {
    const table = identified(group(parent, [banquetteTableX, 0, z]), 'window-table-' + i, 'İkili yuvarlak pencere masası', 'stoneTop');
    contact(parent,banquetteTableX,z,.89,.82,.46);
    cylinder(table,.26,.273,.035,[0,.0175,0],'darkMetal');
    cylinder(table,.052,.066,.70,[0,.374,0],'darkMetal');
    cylinder(table,.345,.33,.041,[0,.730,0],'stoneTop',64);
    cylinder(table,.035,.038,.113,[-.11,.808,-.14],i===1?'olive':'clayOpaque',22);
    beam(table,[-.11,.86,-.14],[-.045,1.04,-.185],.009,.008,'leaf',.002);
    sphere(table,.036,[-.048,1.01,-.176],'leaf',[.38,1,.75]);
    cup(table,.086,.751,.086,i===2?'clayOpaque':'white',.87);
    diningChair(parent,banquetteChairX,z,-Math.PI/2 + (i===2?.14:0), 'window-chair-' + i, i===1);
  });
  leafyPlant(parent,-3.39,0,-4.43,.97);
}

function communalTable(parent: T.Group) {
  const table = identified(group(parent, [commonTable.x, 0, commonTable.z]), 'communal-table', 'Ortak masa · doğal meşe', 'oak');
  plate(table, commonTable.width, commonTable.length, .213, .057, 'oak',[0, commonTable.height - .057, 0]);
  contact(parent,commonTable.x,commonTable.z,1.45,2.86,.36);
  for (const z of [-.79,.79]){
    plate(table,.71,.25,.083,.045,'oakDark',[0,.008,z],.008);
    box(table,[.53,.614,.164],[0,.361,z],'oak',.045);
    for(let i=0;i<8;i++) box(table,[.019,.565,.025],[-.18+i*.052,.361,z+.089],'oakDark',.008);
  }
  box(table,[.075,.066,1.54],[0,.18,0],'oakDark',.018,'z');
  for(const [i,c] of commonChairs.entries()) diningChair(parent,c.x,c.z,c.yaw,'communal-chair-'+i,i===1 || i===2);
  cup(table,-.17,.758,.47,'white');
  cup(table,.29,.758,-.78,'olive');
  box(table,[.27,.021,.34],[.10,.772,.62],'clayOpaque',.009);
  box(table,[.26,.016,.329],[.10,.780,.62],'cream',.005);
  box(table,[.27,.005,.34],[.10,.791,.62],'clayOpaque',.002);
  cylinder(table,.078,.099,.149,[0,.83,-.10],'clayOpaque');
  leafyPlant(table,0,.865,-.10,.24,false);
}

function modularChair(parent: T.Group) {
  const {x,z,yaw} = exhibit;
  const station = group(parent,[x,0,z],yaw);
  const rug = identified(group(station), 'exhibit-rug', 'Kavis 01 dokuma sergi adası', 'fabric');
  cylinder(rug,exhibit.radius,exhibit.radius,.012,[0,.006,0],'redFabric',72);
  contact(station,0,0,.82,.92,.65,.015);
  for (const x of [-.266,.266]) for (const z of [-.307,.244]) contact(station,x,z,.17,.19,.78,.016);
  leafyPlant(parent,3.55,0,2.51,.83);
  buildKavis(station);
}

function espressoMachine(parent: T.Group, x: number, z: number) {
  const body = group(parent,[x,bar.height,z]);
  for(const dx of [-.286,.286]) for(const dz of [-.116,.116]) {
    cylinder(body,.023,.022,.025,[dx,.0125,dz],'darkMetal',20);
  }
  box(body,[.75,.026,.356],[0,.035,0],'darkMetal',.011);
  box(body,[.725,.335,.325],[0,.224,-.016],'darkOlive',.032);
  box(body,[.697,.260,.016],[0,.211,.158],'aluminum',.006);
  box(body,[.699,.032,.285],[0,.401,-.012],'metal',.008);
  box(body,[.716,.078,.077],[0,.331,.164],'darkMetal',.023);
  for(const xx of [-.203,.198]){
    cylinder(body,.049,.043,.039,[xx,.259,.203],'aluminum',24);
    cylinder(body,.041,.046,.023,[xx,.224,.205],'darkMetal',24);
    beam(body,[xx,.227,.221],[xx+.012,.215,.324],.017,.020,'oakDark');
    cup(body,xx,.061,.123,'white',.63);
    for(let i=0;i<3;i++) box(body,[.018,.010,.009],[xx-.026+i*.026,.338,.208],'light',.004);
  }
  for(const xx of [-.23,0,.23]) {
    cylinder(body,.061,.044,.063,[xx,.447,-.05],'white',20);
    const handle = mesh(body,new T.TorusGeometry(.017,.004,6,14),'white',[xx+.056,.445,-.050]);
    handle.rotation.y=.35;
  }
  beam(body,[.30,.26,.17],[.324,.115,.22],.011,.010,'aluminum',.004);
}

function coffeeBar(parent: T.Group) {
  const counter = identified(group(parent,[bar.x,0,bar.z]), 'bar', 'Kavisli kahve tezgâhı · terrazzo', 'stoneTop');
  contact(parent,bar.x,bar.z,4.78,1.62,.73);
  plate(counter,bar.width-.15,bar.depth-.15,bar.radius-.043,.070,'darkOlive',[0,.010,0],.010);
  plate(counter,bar.width-.118,bar.depth-.118,bar.radius-.036,.893,'olive',[0,.084,0],.007);
  const top = identified(group(counter),'bar-terrazzo','Terrazzo tabla ve kenar pahı','stoneTop');
  plate(top,bar.width,bar.depth,bar.radius,.042,'stoneTop',[0,bar.height-.050,0],.008);
  box(top,[.0025,.0011,bar.depth-.021],[.437,bar.height+.0003,0],'exterior',.0004);
  plate(counter,bar.width-.032,bar.depth-.032,bar.radius-.012,.0035,'metal',[0,.996,0],.001);
  plate(counter,bar.width-.060,bar.depth-.061,bar.radius-.026,.014,'oakDark',[0,.980,0],.003);
  const ribLength = .860;
  const flutes = identified(group(counter),'bar-fluted-oak','Düşey kanallı meşe yüzey','flutedOak');
  const ribShape = new RoundedBoxGeometry(.030,ribLength,.023,1,.007);
  const ribUV = ribShape.getAttribute('uv');
  for(let i=0;i<ribUV.count;i++) ribUV.setY(i,ribUV.getY(i)*ribLength/1.83);
  const ribs = new T.InstancedMesh(ribShape,materials.flutedOak,148);
  const points = roundedRect(bar.width-.101, bar.depth-.101,bar.radius-.034).getSpacedPoints(148);
  const darker = new T.Color('#dddbd2');
  const lighter = new T.Color('#eeeede');
  const transform = new T.Matrix4();
  for(let i=0;i<148;i++){
    const next = points[i+1];
    const yaw = Math.atan2(next.y-points[i].y,next.x-points[i].x);
    transform.makeRotationY(yaw);
    transform.setPosition(points[i].x,.526,-points[i].y);
    ribs.setMatrixAt(i,transform);
    ribs.setColorAt(i,i%4===0?darker:lighter);
  }
  ribs.castShadow = ribs.receiveShadow = true;
  flutes.add(ribs);
  espressoMachine(counter,.77,-.13);
  const order = identified(group(counter,[-1.43,bar.height,.082]), 'coffee-order-counter', 'Sipariş ve ödeme yüzeyi', 'stoneTop');
  box(order,[.165,.026,.188],[0,.016,0],'darkMetal',.012);
  const pos = box(order,[.194,.118,.020],[0,.084,.013],'darkMetal',.014);
  pos.rotation.x = -.52;
  box(order,[.148,.082,.005],[0,.089,.023],'olive',.011).rotation.x = -.52;
  const pickup = identified(group(counter,[1.45,bar.height,.221]), 'coffee-pickup-counter', 'İçecek teslim yüzeyi', 'oakDark');
  plate(pickup,.39,.255,.063,.017,'oakDark',[0,.001,0]);
  cup(pickup,.04,.019,-.017,'white',.87);
  const grinder = group(counter,[1.40,bar.height,-.13]);
  cylinder(grinder,.083,.097,.225,[0,.115,0],'darkMetal');
  cylinder(grinder,.09,.052,.127,[0,.291,0],'metal');
  cylinder(grinder,.093,.092,.017,[0,.363,0],'darkMetal');
  cylinder(grinder,.031,.034,.15,[0,.47,0],'glass');
  box(counter,[.22,.061,.26],[-.98,bar.height+.032,.068],'darkMetal',.019);
  box(counter,[.20,.012,.22],[-.98,bar.height+.073,.065],'metal',.011);
  cylinder(counter,.075,.061,.116,[-1.84,bar.height+.058,.09],'clayOpaque',24);
  cup(counter,-.63,bar.height,.20,'olive');
  const pastries = group(counter,[-.27,bar.height,-.216]);
  box(pastries,[.55,.032,.283],[0,.02,0],'oakDark',.011);
  for(const x of [-.162,0,.162]){
    const pastry=mesh(pastries,new T.TorusGeometry(.046,.031,10,20,Math.PI*1.65),'paleClay',[x,.073,0]);
    pastry.rotation.x=-Math.PI/2;
  }
  const shield=box(pastries,[.56,.18,.29],[0,.116,0],'glass',.016,'x',false);
  shield.raycast=()=>{};
  box(counter,[.46,.133,.022],[-.77,.57,bar.depth/2-.003],'darkOlive',.015);
  graphic(counter,[-.77,.57,bar.depth/2+.011],[.43,.123],ctx=>{
    ctx.fillStyle='#efe6d2';ctx.textAlign='center';ctx.font='.35px Georgia';ctx.fillText('EŞİK',.5,.67);
  });
}

function pendant(parent: T.Group, x: number, z: number, radius: number, height: number) {
  const fixture = identified(group(parent,[x,0,z]), 'pendant-' + x + '-' + z, 'Bronz sarkıt ve opal difüzör','metal');
  cylinder(fixture,.071,.071,.034,[0,3.622,0],'darkMetal',24);
  cylinder(fixture,.009,.009,3.61-height,[0,(3.61+height)/2,0],'darkMetal',12);
  const points = [[0,.106],[.105,.106],[.193,.08],[.247,.037],[radius,.009],[radius,.001],[radius-.015,0],[.105,.043],[0,.055]];
  mesh(fixture,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r * radius / .282,y)),48),'metal',[0,height,0]);
  emitter(sphere(fixture,radius*.55,[0,height+.004,0],'light',[1,.14,1],false),'pendants');
  const light = new T.PointLight(lights.pendants.color,lights.pendants.intensity,4.2,2);
  light.position.set(0,height-.10,0);
  light.userData.controlGroup='pendants';
  fixture.add(light);
  const downlight = new T.SpotLight(lights.pendants.color, 15, 4.1, Math.PI / 4.2, .94, 2);
  downlight.position.set(0,height-.09,0);
  downlight.target.position.set(0,0,0);
  downlight.userData.controlGroup='pendants';
  fixture.add(downlight,downlight.target);
}

function furnishingsLights(parent: T.Group){
  for(const x of [.33,1.55,2.77]) pendant(parent,x,-2.91,.272,2.485);
  for(const z of [-1.12,.34]) pendant(parent,.08,z,.315,2.36);
  for(const z of [-3.00,2.25]){
    const fixture = identified(group(parent,[3.91,2.23,z]),'sconce-'+z,'Bronz duvar apliği','metal');
    box(fixture,[.15,.202,.081],[0,0,0],'metal',.027);
    emitter(box(fixture,[.104,.021,.067],[-.015,.104,0],'light',.009),'accent');
    emitter(box(fixture,[.104,.021,.067],[-.015,-.104,0],'light',.009),'accent');
    const source = new T.PointLight(lights.accent.color,lights.accent.intensity,3,2);
    source.position.set(-.20,.15,0);
    source.userData.controlGroup='accent';
    fixture.add(source);
  }
  const exhibitLight = new T.SpotLight('#ffe3bb', 42, 5, Math.PI/6,.93,2);
  exhibitLight.castShadow = true;
  exhibitLight.shadow.mapSize.set(1024, 1024);
  exhibitLight.shadow.camera.near = .25;
  exhibitLight.shadow.camera.far = 6;
  exhibitLight.shadow.normalBias = .018;
  exhibitLight.shadow.bias = -.0002;
  exhibitLight.position.set(2.83,3.53,1.57);
  exhibitLight.target.position.set(exhibit.x,.21,exhibit.z);
  exhibitLight.shadow.radius = 3.2;
  exhibitLight.userData.controlGroup='accent';
  cylinder(parent,.068,.071,.158,[2.83,3.535,1.57],'darkMetal',28);
  emitter(cylinder(parent,.052,.052,.008,[2.83,3.453,1.57],'light',24,false),'accent');
  parent.add(exhibitLight,exhibitLight.target);
}

export function furniture(parent: T.Group) {
  banquette(parent);
  communalTable(parent);
  modularChair(parent);
  coffeeBar(parent);
  furnishingsLights(parent);
}
