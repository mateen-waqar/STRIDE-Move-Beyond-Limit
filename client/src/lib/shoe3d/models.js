import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
} from 'three';

/*
 * Sample shoes, 3D scanned by Google (Google Scanned Objects, CC BY-SA 4.0). The credit in the
 * footer is part of that licence. To show your own pair, replace a .json and .webp together.
 */
export const SHOES = ['sneaker', 'boot', 'runner'];

const cache = new Map();

function decode(base64, ArrayType) {
  return new ArrayType(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer);
}

/** Positions, normals and texture coordinates are stored as small integers to save download. */
function attribute(base64, ArrayType, range, scale, itemSize) {
  const values = Float32Array.from(decode(base64, ArrayType), (v) => (v / range) * scale);
  return new Float32BufferAttribute(values, itemSize);
}

async function loadScan(name) {
  const [scan, map] = await Promise.all([
    fetch(`/models/${name}.json`).then((response) => {
      if (!response.ok) throw new Error(`Shoe model ${name} is missing`);
      return response.json();
    }),
    new TextureLoader().loadAsync(`/models/${name}.webp`),
  ]);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', attribute(scan.p, Int16Array, 32767, scan.q, 3));
  geometry.setAttribute('normal', attribute(scan.n, Int8Array, 127, 1, 3));
  geometry.setAttribute('uv', attribute(scan.u, Uint16Array, 65535, 1, 2));
  geometry.setIndex(
    new BufferAttribute(decode(scan.i, scan.w === 32 ? Uint32Array : Uint16Array), 1)
  );
  geometry.computeBoundingBox();
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return { geometry, map };
}

/** A new shoe mesh, 3 units long, toe towards +x and standing on y = 0. */
export async function createShoe(name) {
  if (!cache.has(name)) {
    const scan = loadScan(name);
    cache.set(name, scan);
    scan.catch(() => cache.delete(name));
  }
  const { geometry, map } = await cache.get(name);
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ map, roughness: 0.78 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
