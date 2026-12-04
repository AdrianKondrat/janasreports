// Vectors are stored as base64 int8 (L2-normalised, scaled to 127): ~4x smaller than float32 JSON.

export function encodeVec(vec) {
  let n = 0;
  for (const x of vec) n += x * x;
  n = Math.sqrt(n) || 1;
  const bytes = new Uint8Array(vec.length);
  vec.forEach((x, i) => (bytes[i] = Math.max(-127, Math.min(127, Math.round((x / n) * 127))) & 0xff));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** @returns {Float32Array} unit-length vector */
export function decodeVec(b64) {
  const bin = atob(b64);
  const out = new Float32Array(bin.length);
  let n = 0;
  for (let i = 0; i < bin.length; i++) {
    const v = (bin.charCodeAt(i) << 24) >> 24; // sign-extend int8
    out[i] = v;
    n += v * v;
  }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < out.length; i++) out[i] /= n;
  return out;
}

export function toUnit(vec) {
  const out = Float32Array.from(vec);
  let n = 0;
  for (const x of out) n += x * x;
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < out.length; i++) out[i] /= n;
  return out;
}

export const dot = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};
