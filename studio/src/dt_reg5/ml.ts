// Small numeric helpers for the regression scenes (all values shown on screen are computed here).
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function gauss(r: () => number) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export function solve(A: number[][], b: number[]) {
  const n = b.length; const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]];
    for (let r = i + 1; r < n; r++) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
export function polyfit(xs: number[], ys: number[], deg: number) {
  const n = deg + 1; const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => xs.reduce((s, x) => s + Math.pow(x, i + j), 0)));
  const b = Array.from({ length: n }, (_, i) => xs.reduce((s, x, k) => s + Math.pow(x, i) * ys[k], 0));
  return solve(A, b);
}
export const peval = (c: number[], x: number) => c.reduce((s, v, i) => s + v * Math.pow(x, i), 0);
// gradient descent for y = m x + b on mean squared error
export function gradientDescent(xs: number[], ys: number[], m0: number, b0: number, lr: number, steps: number) {
  const n = xs.length; let m = m0, b = b0; const out: { m: number; b: number; loss: number }[] = [];
  const loss = (m: number, b: number) => xs.reduce((s, x, i) => s + Math.pow(ys[i] - (m * x + b), 2), 0) / n;
  out.push({ m, b, loss: loss(m, b) });
  for (let k = 0; k < steps; k++) {
    let gm = 0, gb = 0; for (let i = 0; i < n; i++) { const e = ys[i] - (m * xs[i] + b); gm += -2 * xs[i] * e / n; gb += -2 * e / n; }
    m -= lr * gm; b -= lr * gb; out.push({ m, b, loss: loss(m, b) });
  }
  return out;
}
// ordinary least squares, ridge and lasso weights (no intercept; features already centred)
export function olsRidge(X: number[][], y: number[], lam: number) {
  const p = X[0].length; const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? lam : 0)));
  const b = Array.from({ length: p }, (_, i) => X.reduce((s, r, k) => s + r[i] * y[k], 0));
  return solve(A, b);
}
export function lasso(X: number[][], y: number[], lam: number, iters = 600) {
  const n = X.length, p = X[0].length; const w = Array(p).fill(0);
  const col2 = Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[j] * r[j], 0));
  for (let it = 0; it < iters; it++) for (let j = 0; j < p; j++) {
    let rho = 0; for (let i = 0; i < n; i++) { let pred = 0; for (let k = 0; k < p; k++) if (k !== j) pred += X[i][k] * w[k]; rho += X[i][j] * (y[i] - pred); }
    w[j] = rho > lam / 2 ? (rho - lam / 2) / col2[j] : rho < -lam / 2 ? (rho + lam / 2) / col2[j] : 0;
  }
  return w;
}
// natural cubic spline through points (xs ascending), returns evaluator
export function spline(xs: number[], ys: number[]) {
  const n = xs.length; const h: number[] = [], al: number[] = [0];
  for (let i = 0; i < n - 1; i++) h.push(xs[i + 1] - xs[i]);
  for (let i = 1; i < n - 1; i++) al.push(3 / h[i] * (ys[i + 1] - ys[i]) - 3 / h[i - 1] * (ys[i] - ys[i - 1]));
  const l = [1], mu = [0], z = [0];
  for (let i = 1; i < n - 1; i++) { l.push(2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1]); mu.push(h[i] / l[i]); z.push((al[i] - h[i - 1] * z[i - 1]) / l[i]); }
  l.push(1); z.push(0);
  const c = Array(n).fill(0), b = Array(n - 1).fill(0), d = Array(n - 1).fill(0);
  for (let j = n - 2; j >= 0; j--) { c[j] = z[j] - mu[j] * c[j + 1]; b[j] = (ys[j + 1] - ys[j]) / h[j] - h[j] * (c[j + 1] + 2 * c[j]) / 3; d[j] = (c[j + 1] - c[j]) / (3 * h[j]); }
  return (x: number) => { let i = n - 2; for (let k = 0; k < n - 1; k++) if (x < xs[k + 1]) { i = k; break; } const dx = x - xs[i]; return ys[i] + b[i] * dx + c[i] * dx * dx + d[i] * dx * dx * dx; };
}
