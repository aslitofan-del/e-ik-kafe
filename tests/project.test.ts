import test from 'node:test';
import assert from 'node:assert/strict';
import { experiences, getExperience } from '../src/routes.ts';
import { assemblySteps, isWalkSegmentFree, banquetteChairX, bar, canOccupy, commonChairs, exhibit, experienceAnchors, lightGroups, lightProfiles, palette, pieces, room, serviceAisle, views, windows } from '../src/project.ts';

test('80 m² envelope and opening geometry remain within the plan', () => {
  assert.equal(room.width * room.length, 80);
  assert.ok(room.door[1] - room.door[0] >= 1.5);
  for (const [index, window] of windows.entries()) {
    assert.ok(window.start >= -room.length / 2 && window.end <= room.length / 2);
    assert.ok(window.end - window.start > 2);
    if (index) assert.ok(windows[index - 1].end < window.start);
  }
  assert.ok(-4.48 < bar.z - bar.depth / 2 - .9);
});

test('saved cameras and the approach from the door are free of collision', () => {
  for (const view of views) assert.ok(canOccupy(view.position[0], view.position[2]), view.id);
  for (let z = 4.7; z >= -2.04; z -= .1) assert.ok(canOccupy(1.76, z), 'blocked at ' + z);
});

test('collision blocks floor boundaries and major pieces of furniture', () => {
  for (const [x, z] of [[4.01, 0], [0, -5.01], [bar.x, bar.z], [exhibit.x, exhibit.z], [.08, -.42]]) {
    assert.equal(canOccupy(x, z), false);
  }
  for (const chair of commonChairs) assert.equal(canOccupy(chair.x, chair.z), false);
});

test('Kavis 01 parts have unique identities, insertion axes, and a valid mounting sequence', () => {
  assert.equal(pieces.length,21);
  const byId = new Map(pieces.map(part=>[part.id,part]));
  assert.equal(byId.size,pieces.length);
  assert.equal(pieces.filter(part=>part.kind==='leg').length,4);
  assert.equal(pieces.filter(part=>part.kind==='rail').length,2);
  assert.equal(pieces.filter(part=>part.kind==='bolt').length,10);
  for (const part of pieces) {
    assert.ok(palette[part.material] && part.joint);
    assert.ok(part.size.every(value=>value>0));
    assert.ok([...part.position,...part.rotation].every(Number.isFinite));
    assert.ok(part.step>=1&&part.step<=assemblySteps.length);
    assert.equal(Math.hypot(...part.insert),1,part.id);
    for (const prerequisite of part.requires) {
      assert.ok(byId.has(prerequisite),prerequisite);
      assert.ok(byId.get(prerequisite)!.step<part.step,part.id);
    }
  }
  assert.equal(byId.get('left')!.position[0],-byId.get('right')!.position[0]);
  assert.ok(byId.get('pad')!.position[1]>byId.get('seat')!.position[1]);
});

test('a saved view or walking step cannot pass through a furniture footprint', ()=>{
  assert.equal(isWalkSegmentFree([-1.2,-.4],[1.65,-.4]),false);
  assert.equal(isWalkSegmentFree([1.76,4.7],[1.76,-2.05]),true);
  assert.equal(isWalkSegmentFree([3.8,3.2],[4.03,3.2]),false);
  assert.equal(isWalkSegmentFree([1.78,1.32],[3.83,1.32]),false);
});

test('the four QR paths resolve to stable shared scene cameras and panels', ()=>{
  assert.deepEqual(experiences.map(experience=>experience.path),['/kesfet','/deneyim','/montaj','/aydinlatma']);
  for (const experience of experiences) {
    assert.equal(getExperience(experience.path),experience);
    assert.equal(getExperience(experience.path+'/'),experience);
    assert.ok(views.some(view=>view.id===experience.view));
  }
  assert.equal(getExperience('/'),experiences[0]);
});

test('service passage and all planned experience approaches are navigable', () => {
  assert.ok(serviceAisle.barBack - serviceAisle.backCounterFront >= .93);
  assert.equal(new Set(experienceAnchors.map(anchor => anchor.id)).size, experienceAnchors.length);
  const step = 0.075;
  const start = [Math.round(1.76 / step), Math.round(4.65 / step)];
  const open = [start];
  const visited = new Set([start.join(',')]);
  for (let i = 0; i < open.length; i++) {
    const [x, z] = open[i];
    for (const next of [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]]) {
      const key = next.join(',');
      if (visited.has(key) || !canOccupy(next[0] * step, next[1] * step)) continue;
      visited.add(key);
      open.push(next);
    }
  }
  for (const anchor of experienceAnchors) {
    assert.ok(canOccupy(...anchor.approach), anchor.id);
    assert.ok(visited.has(anchor.approach.map(value => Math.round(value / step)).join(',')), 'no entry route to ' + anchor.id);
  }
  for (let x = -.86; x <= 3.48; x += .1) assert.ok(canOccupy(x, -3.96), 'service passage at ' + x);
  assert.ok((banquetteChairX + .25) - (commonChairs[0].x - .25) <= -.9);
});

test('lighting profiles provide four independently adjustable groups', () => {
  assert.equal(lightProfiles.day.level.daylight, 100);
  assert.equal(lightProfiles.night.level.daylight, 0);
  for (const profile of Object.values(lightProfiles)) {
    assert.deepEqual(Object.keys(profile.level), Object.keys(lightGroups));
    assert.ok(Object.values(profile.level).every(level => level >= 0 && level <= 150));
    assert.ok(profile.kelvin >= 2400 && profile.kelvin <= 4600);
  }
  assert.ok(lightProfiles.night.kelvin < lightProfiles.day.kelvin);
});
