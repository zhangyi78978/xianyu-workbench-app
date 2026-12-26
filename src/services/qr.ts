/** 生成装饰性二维码 SVG（用于示意授权二维码位；真实扫码调起原生相机读取闲鱼码） */
export function qrSvg(seed: string, size = 88): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const next = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return Math.abs(h) / 2147483648;
  };
  const n = 17;
  let rects = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const tl = r < 6 && c < 6;
      const tr = r < 6 && c >= n - 6;
      const bl = r >= n - 6 && c < 6;
      let on = false;
      if (tl || tr || bl) {
        const rr = r >= n - 6 ? r - (n - 6) : r;
        const cc = c >= n - 6 ? c - (n - 6) : c;
        on = rr === 0 || rr === 5 || cc === 0 || cc === 5 || (rr >= 2 && rr <= 3 && cc >= 2 && cc <= 3);
      } else {
        on = next() > 0.5;
      }
      if (on) rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#17191E"/>`;
    }
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${n} ${n}" xmlns="http://www.w3.org/2000/svg" style="display:block;background:#fff">${rects}</svg>`;
}
