// McLeod Pitch Method (normalized square difference) on a 2x-decimated buffer.
// Returns { freq, clarity, rms } or null when there's no clear pitch.
(function (root) {
  let x = null, nsdf = null;

  function detectPitch(buf, sampleRate, minFreq, maxFreq) {
    minFreq = minFreq || 28; maxFreq = maxFreq || 1400;
    const D = sampleRate > 32000 ? 2 : 1;
    const n = Math.floor(buf.length / D);
    if (!x || x.length !== n) x = new Float32Array(n);

    let mean = 0;
    for (let i = 0; i < n; i++) {
      let s = 0; for (let k = 0; k < D; k++) s += buf[i * D + k];
      x[i] = s / D; mean += x[i];
    }
    mean /= n;
    let energy = 0;
    for (let i = 0; i < n; i++) x[i] -= mean;
    // high-pass just under the lowest note: takes out room rumble and mains hum before measuring
    biquadHP(x, n, minFreq * 0.75, sampleRate / D, 0.7071);
    for (let i = 0; i < n; i++) energy += x[i] * x[i];
    const rms = Math.sqrt(energy / n);
    if (rms < 0.002) return null;   // quiet enough to keep hearing a string as it fades

    const sr = sampleRate / D;
    const minLag = Math.max(2, Math.floor(sr / maxFreq));
    const maxLag = Math.min(Math.floor(sr / minFreq), Math.floor(n * 0.6));
    if (!nsdf || nsdf.length !== maxLag + 2) nsdf = new Float32Array(maxLag + 2);

    let m = 2 * energy;
    nsdf[0] = 1;
    for (let tau = 1; tau <= maxLag + 1; tau++) {
      m -= x[tau - 1] * x[tau - 1] + x[n - tau] * x[n - tau];
      let acf = 0;
      const lim = n - tau;
      for (let j = 0; j < lim; j++) acf += x[j] * x[j + tau];
      nsdf[tau] = m > 1e-9 ? (2 * acf) / m : 0;
    }

    // key maxima: highest point of each positive lobe after the first negative dip
    let tau = 1;
    while (tau < maxLag && nsdf[tau] > 0) tau++;
    const peaks = [];
    let best = 0;
    while (tau <= maxLag) {
      while (tau <= maxLag && nsdf[tau] <= 0) tau++;
      let pk = -1, pv = -Infinity;
      while (tau <= maxLag && nsdf[tau] > 0) {
        if (nsdf[tau] > pv) { pv = nsdf[tau]; pk = tau; }
        tau++;
      }
      if (pk > 0 && pk >= minLag) { peaks.push(pk); if (pv > best) best = pv; }
    }
    if (!peaks.length || best < 0.5) return null;

    const thresh = best * 0.9;
    let p = peaks[0];
    for (let i = 0; i < peaks.length; i++) { if (nsdf[peaks[i]] >= thresh) { p = peaks[i]; break; } }

    // parabolic interpolation
    const a = nsdf[p - 1], b = nsdf[p], c = nsdf[p + 1];
    const den = a - 2 * b + c;
    let shift = 0, peakVal = b;
    if (den !== 0) { shift = 0.5 * (a - c) / den; peakVal = b - 0.25 * (a - c) * shift; }
    let period = p + shift;
    if (sr / period < minFreq || sr / period > maxFreq) return null;
    const clarity = Math.min(1, peakVal);

    // Refine: strings are slightly inharmonic (upper partials run sharp), which pulls a
    // full-band period estimate sharp. Low-pass just above the fundamental and re-measure.
    const refined = refine(n, sr, period);
    if (refined) period = refined;
    return { freq: sr / period, clarity: clarity, rms: rms };
  }

  let y = null;
  function biquadHP(s, len, fc, sr, q) {
    const w = 2 * Math.PI * fc / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    const a0 = 1 + al, b0 = (1 + cs) / 2 / a0, b1 = -(1 + cs) / a0, b2 = b0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < len; i++) { const v = s[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; s[i] = o; }
  }
  function biquadLP(src, dst, len, fc, sr, q) {
    const w = 2 * Math.PI * fc / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    const a0 = 1 + al, b0 = (1 - cs) / 2 / a0, b1 = (1 - cs) / a0, b2 = b0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < len; i++) {
      const v = src[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = o; dst[i] = o;
    }
  }
  function nsdfAt(s, start, len, tau) {
    let acf = 0, m = 0;
    for (let j = start; j < start + len - tau; j++) { acf += s[j] * s[j + tau]; m += s[j] * s[j] + s[j + tau] * s[j + tau]; }
    return m > 1e-12 ? 2 * acf / m : 0;
  }
  function refine(n, sr, period) {
    if (!y || y.length !== n) y = new Float32Array(n);
    const fc = 1.3 * sr / period;
    biquadLP(x, y, n, fc, sr, 0.5412);
    biquadLP(y, y, n, fc, sr, 1.3066);
    const skip = Math.min(Math.floor(period * 2), Math.floor(n * 0.25));
    const len = n - skip;
    if (len < period * 2.2) return 0;
    const c = Math.round(period);
    const a = nsdfAt(y, skip, len, c - 1), b = nsdfAt(y, skip, len, c), d = nsdfAt(y, skip, len, c + 1);
    // walk to the local max if needed
    let t = c, va = a, vb = b, vc = d;
    for (let k = 0; k < 4 && !(vb >= va && vb >= vc); k++) {
      if (va > vb) { t--; vc = vb; vb = va; va = nsdfAt(y, skip, len, t - 1); }
      else { t++; va = vb; vb = vc; vc = nsdfAt(y, skip, len, t + 1); }
    }
    if (!(vb >= va && vb >= vc)) return 0;
    const den = va - 2 * vb + vc;
    const p = den !== 0 ? t + 0.5 * (va - vc) / den : t;
    return Math.abs(p - period) / period < 0.03 ? p : 0;
  }

  root.detectPitch = detectPitch;
  if (typeof module !== 'undefined') module.exports = detectPitch;
})(typeof window !== 'undefined' ? window : globalThis);
