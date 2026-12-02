import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { eyeHeight, isWalkSegmentFree, views, type LightingSettings } from '../project';
import { cafeLighting } from './lighting';
import { architecture } from './architecture';
import { furniture } from './furniture';
import { textureManager, texturesComplete } from './materials';
import type { Selection } from './geometry';

export type SceneProps = {
  view: number;
  lighting: LightingSettings;
  request: number;
  move: MutableRefObject<Set<string>>;
  onSelect: (selection: Selection) => void;
  onReady: () => void;
  onMotion: () => void;
};
const controls = new Set(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright']);
const up = new T.Vector3(0, 1, 0);

function buildCafe() {
  const cafe = new T.Group();
  architecture(cafe);
  furniture(cafe);
  return { cafe, applyLighting: cafeLighting(cafe) };
}

function viewPose(index: number, aspect: number) {
  const view = views[index];
  const position = new T.Vector3(...view.position);
  const target = new T.Vector3(...view.target);
  const matrix = new T.Matrix4().lookAt(position, target, up);
  return { position, quaternion: new T.Quaternion().setFromRotationMatrix(matrix), fov: view.fov + (aspect < 1 ? 12 : 0) };
}

function Room({ view, lighting, request, move, onSelect, onReady, onMotion }: SceneProps) {
  const { gl, camera, invalidate, scene, size } = useThree();
  const perspective = camera as T.PerspectiveCamera;
  const { cafe, applyLighting } = useMemo(buildCafe, []);
  const animatedView = useRef<ReturnType<typeof viewPose> | null>(null);
  const initialView = useRef(view);
  const lastView = useRef({view:-1,request:-1});
  const drag = useRef<{ x:number; y:number; total:number; id:number } | null>(null);
  const screenPoint = useMemo(() => new T.Vector2(), []);
  const ray = useMemo(() => new T.Raycaster(), []);
  const facing = useMemo(() => new T.Vector3(), []);
  const right = useMemo(() => new T.Vector3(), []);
  const stride = useMemo(() => new T.Vector3(), []);
  const angle = useMemo(() => new T.Euler(0, 0, 0, 'YXZ'), []);
  const walked = useRef(false);

  useEffect(() => {
    const pose = viewPose(initialView.current, gl.domElement.clientWidth / gl.domElement.clientHeight);
    camera.position.copy(pose.position);
    camera.quaternion.copy(pose.quaternion);
    perspective.fov = pose.fov;
    perspective.updateProjectionMatrix();
    const environment = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(gl);
    const target = pmrem.fromScene(environment, .030);
    scene.environment = target.texture;
    environment.dispose();
    pmrem.dispose();
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    let ready = 0;
    const reveal = () => {
      invalidate();
      ready = window.requestAnimationFrame(onReady);
    };
    textureManager.onLoad = reveal;
    if (texturesComplete()) reveal();
    return () => {
      window.cancelAnimationFrame(ready);
      textureManager.onLoad = () => {};
      target.dispose();
      scene.environment = null;
    };
  }, [camera, gl, invalidate, onReady, perspective, scene]);

  useEffect(() => {
    applyLighting(scene, gl, lighting);
    invalidate();
  }, [applyLighting, gl, scene, lighting, invalidate]);

  useEffect(() => {
    const pose = viewPose(view, size.width / size.height);
    if (lastView.current.view === view && lastView.current.request === request) {
      if (animatedView.current) animatedView.current.fov = pose.fov;
      else { perspective.fov = pose.fov; perspective.updateProjectionMatrix(); }
      invalidate();
      return;
    }
    lastView.current = {view,request};
    walked.current = false;
    const clear = isWalkSegmentFree([camera.position.x,camera.position.z],[pose.position.x,pose.position.z]);
    if (!clear || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animatedView.current = null;
      camera.position.copy(pose.position);
      camera.quaternion.copy(pose.quaternion);
      perspective.fov = pose.fov;
      perspective.updateProjectionMatrix();
    } else {
      animatedView.current = pose;
    }
    invalidate();
  }, [view, request, size.width, size.height, camera, perspective, invalidate]);

  useEffect(() => {
    const element = gl.domElement;
    const valid = (event: KeyboardEvent) => {
      if (!controls.has(event.key.toLowerCase()) || event.altKey || event.ctrlKey || event.metaKey) return false;
      const focus = document.activeElement;
      if (focus?.matches('input, button, select, textarea')) return false;
      return focus === document.body || Boolean(focus?.closest('.scene-panel'));
    };
    const keydown = (event: KeyboardEvent) => {
      if (!valid(event)) return;
      event.preventDefault();
      move.current.add(event.key.toLowerCase());
      startMotion();
      invalidate();
    };
    const keyup = (event: KeyboardEvent) => { move.current.delete(event.key.toLowerCase()); };
    const blur = () => { move.current.clear(); drag.current = null; };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || drag.current) return;
      element.closest<HTMLElement>('.scene-panel')?.focus({ preventScroll: true });
      element.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY, total: 0, id: event.pointerId };
    };
    const startMotion = () => {
      animatedView.current = null;
      if (!walked.current) {
        walked.current = true;
        onMotion();
      }
    };
    const turn = (event: PointerEvent) => {
      const current = drag.current;
      if (!current || current.id !== event.pointerId) return;
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      current.total += Math.abs(dx) + Math.abs(dy);
      if (current.total > 5) {
        startMotion();
        angle.setFromQuaternion(camera.quaternion);
        angle.y -= dx * .0044;
        angle.x = T.MathUtils.clamp(angle.x - dy * .0044, -1.24, 1.24);
        camera.quaternion.setFromEuler(angle);
        element.style.cursor = 'grabbing';
        invalidate();
      }
      current.x = event.clientX;
      current.y = event.clientY;
    };
    const upPointer = (event: PointerEvent) => {
      const current = drag.current;
      if (!current || current.id !== event.pointerId) return;
      drag.current = null;
      element.style.cursor = 'grab';
      if (event.type !== 'pointerup' || current.total > 5) return;
      const rect = element.getBoundingClientRect();
      screenPoint.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(screenPoint, camera);
      for (const hit of ray.intersectObject(cafe, true)) {
        let node: T.Object3D | null = hit.object;
        while (node && node !== cafe) {
          if (node.userData.selection) { onSelect(node.userData.selection as Selection); return; }
          node = node.parent;
        }
        // An unlabelled prop still occludes the surfaces behind it.
        return;
      }
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      startMotion();
      camera.getWorldDirection(facing).setY(0).normalize();
      const distance = T.MathUtils.clamp(-event.deltaY * .0024, -.27, .27);
      const nextX = camera.position.x + facing.x * distance;
      const nextZ = camera.position.z + facing.z * distance;
      if (isWalkSegmentFree([camera.position.x,camera.position.z],[nextX,nextZ])) camera.position.set(nextX, camera.position.y, nextZ);
      invalidate();
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', turn);
    element.addEventListener('pointerup', upPointer);
    element.addEventListener('pointercancel', upPointer);
    element.addEventListener('lostpointercapture', upPointer);
    element.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    const wake = () => {
      if (move.current.size) startMotion();
      invalidate();
    };
    window.addEventListener('interspace-move', wake);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', turn);
      element.removeEventListener('pointerup', upPointer);
      element.removeEventListener('pointercancel', upPointer);
      element.removeEventListener('lostpointercapture', upPointer);
      element.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
      window.removeEventListener('interspace-move', wake);
    };
  }, [gl, camera, invalidate, move, angle, facing, onMotion, onSelect, cafe, ray, screenPoint]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, .09);
    const held = move.current;
    if (held.size) {
      animatedView.current = null;
      if (!walked.current) { walked.current = true; onMotion(); }
      const forward = Number(held.has('w') || held.has('arrowup')) - Number(held.has('s') || held.has('arrowdown'));
      const lateral = Number(held.has('d') || held.has('arrowright')) - Number(held.has('a') || held.has('arrowleft'));
      const turn = Number(held.has('q')) - Number(held.has('e'));
      if (turn) {
        angle.setFromQuaternion(camera.quaternion);
        angle.y += turn * dt * 1.6;
        camera.quaternion.setFromEuler(angle);
      }
      if (forward || lateral) {
        camera.getWorldDirection(facing).setY(0).normalize();
        right.crossVectors(facing, up).normalize();
        stride.copy(facing).multiplyScalar(forward).addScaledVector(right, lateral).normalize().multiplyScalar(dt * 1.54);
        if (isWalkSegmentFree([camera.position.x,camera.position.z],[camera.position.x + stride.x,camera.position.z])) camera.position.x += stride.x;
        if (isWalkSegmentFree([camera.position.x,camera.position.z],[camera.position.x,camera.position.z + stride.z])) camera.position.z += stride.z;
        camera.position.y = T.MathUtils.damp(camera.position.y, eyeHeight, 5, dt);
      }
      invalidate();
      return;
    }
    const pose = animatedView.current;
    if (!pose) return;
    const t = 1 - Math.exp(-dt * 8.7);
    camera.position.lerp(pose.position, t);
    camera.quaternion.slerp(pose.quaternion, t);
    perspective.fov = T.MathUtils.lerp(perspective.fov, pose.fov, t);
    perspective.updateProjectionMatrix();
    if (camera.position.distanceToSquared(pose.position) < 0.00002
      && camera.quaternion.angleTo(pose.quaternion) < 0.003
      && Math.abs(perspective.fov - pose.fov) < .02) {
      camera.position.copy(pose.position);
      camera.quaternion.copy(pose.quaternion);
      perspective.fov = pose.fov;
      perspective.updateProjectionMatrix();
      animatedView.current = null;
      return;
    }
    invalidate();
  });
  return <primitive object={cafe} />;
}

export default function Scene(props: SceneProps) {
  return (
    <Canvas
      dpr={[1, 1.45]}
      shadows="percentage"
      frameloop="demand"
      camera={{ near: .045, far: 46, position: views[props.view].position, fov: views[props.view].fov }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: T.ACESFilmicToneMapping, toneMappingExposure: .94 }}
      fallback={<div className="viewer-fallback">3B görünüm için WebGL 2 destekli bir tarayıcı gerekiyor.</div>}
      id="cafe-3d"
    >
      <Room {...props} />
    </Canvas>
  );
}
