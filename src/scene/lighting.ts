import * as T from 'three';
import { lights, type LightGroup, type LightingSettings } from '../project';

type FixtureGroup = Exclude<LightGroup, 'daylight'>;

export function emitter(mesh: T.Mesh, group: FixtureGroup) {
  mesh.userData.emitterGroup = group;
  return mesh;
}

function lightColor(kelvin: number) {
  const shade = kelvin / 100;
  const green = 99.4708025861 * Math.log(shade) - 161.1195681661;
  const blue = shade <= 19 ? 0 : 138.5177312231 * Math.log(shade - 10) - 305.0447927307;
  return new T.Color().setRGB(1, T.MathUtils.clamp(green / 255, 0, 1), T.MathUtils.clamp(blue / 255, 0, 1), T.SRGBColorSpace);
}

const skyDay = new T.Color('#e3dfd1');
const zenithDay = new T.Color('#829fae');
const skyNight = new T.Color('#354051');
const zenithNight = new T.Color('#151e34');
const dayBounce = new T.Color('#eee7df');
const nightBounce = new T.Color('#9cabc0');

export function cafeLighting(cafe: T.Group) {
  const skyFill = new T.HemisphereLight('#fff1df', '#aaa09a', 1);
  const bounce = new T.AmbientLight('#e7e0da', .13);
  const sun = new T.DirectionalLight(lights.daylight.color, lights.daylight.intensity);
  sun.position.set(...lights.daylight.position);
  sun.target.position.set(.13, .02, -1.02);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -7.5;
  sun.shadow.camera.right = 7.5;
  sun.shadow.camera.top = 6.3;
  sun.shadow.camera.bottom = -6.3;
  sun.shadow.camera.near = .5;
  sun.shadow.camera.far = 22;
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.00012;
  sun.shadow.radius = 3.6;
  sun.userData.controlGroup = 'daylight';
  const windowFill = new T.DirectionalLight('#e3ecf8', .39);
  windowFill.position.set(-5.3, 2.8, .83);
  windowFill.target.position.set(1.0,.6,-1.7);
  windowFill.userData.controlGroup = 'daylight';
  cafe.add(skyFill, bounce, sun, sun.target, windowFill, windowFill.target);

  const skyMaterial = new T.ShaderMaterial({
    uniforms: { horizon: { value: skyDay.clone() }, zenith: { value: zenithDay.clone() } },
    vertexShader: `
      varying vec3 skyDirection;
      void main() {
        skyDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 horizon;
      uniform vec3 zenith;
      varying vec3 skyDirection;
      void main() {
        float elevation = normalize(skyDirection).y;
        vec3 color = mix(horizon, zenith, smoothstep(-0.02, 0.39, elevation));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: T.BackSide, depthWrite: false, toneMapped: false,
  });
  const sky = new T.Mesh(new T.SphereGeometry(33, 24, 12), skyMaterial);
  sky.renderOrder = -1000;
  sky.raycast = () => {};
  cafe.add(sky);

  const groups = new Map<T.Light, {group: LightGroup; intensity: number}>();
  const diffusers = new Map<FixtureGroup, T.MeshStandardMaterial>();
  cafe.traverse(node => {
    if (node instanceof T.Light && node.userData.controlGroup) {
      groups.set(node, { group: node.userData.controlGroup as LightGroup, intensity: node.intensity });
    }
    const group = node.userData.emitterGroup as FixtureGroup | undefined;
    if (node instanceof T.Mesh && group) {
      let material = diffusers.get(group);
      if (!material) {
        material = new T.MeshStandardMaterial({
          color: '#baa98e', emissive: '#ffead2', roughness: .48,
        });
        diffusers.set(group, material);
      }
      node.material = material;
    }
  });

  return (scene: T.Scene, renderer: T.WebGLRenderer, settings: LightingSettings) => {
    const daylight = settings.level.daylight / 100;
    const daylightBlend = Math.min(1, daylight);
    const warmth = lightColor(settings.kelvin);
    for (const [lamp, base] of groups) {
      lamp.intensity = base.intensity * settings.level[base.group] / 100;
      if (base.group !== 'daylight') lamp.color.copy(warmth);
    }
    for (const [group, material] of diffusers) {
      material.emissive.copy(warmth);
      material.emissiveIntensity = settings.level[group] / 64;
    }
    skyFill.color.copy(nightBounce).lerp(dayBounce, daylightBlend);
    skyFill.intensity = .27 + .695 * daylight;
    bounce.intensity = .08 + .08 * daylight;
    scene.background = skyNight.clone().lerp(skyDay, daylightBlend);
    skyMaterial.uniforms.horizon.value.copy(scene.background);
    skyMaterial.uniforms.zenith.value.copy(zenithNight).lerp(zenithDay, daylightBlend);
    scene.environmentIntensity = .10 + .15 * daylightBlend;
    renderer.toneMappingExposure = T.MathUtils.lerp(1.02, .94, daylightBlend);
    // Geometry and light directions are fixed. Cached shadow maps can be reused at any intensity.
  };
}
