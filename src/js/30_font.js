// 비트맵 글꼴 출력: 빌드 때 만든 갈무리 아틀라스(gen/font_atlas.js)를 픽셀 단위로 찍음
(function (A) {
  'use strict';
  const tints = {};

  A.loadFonts = function () {
    return Promise.all(Object.keys(A.FONTS).map(function (k) {
      const f = A.FONTS[k];
      return new Promise(function (res, rej) {
        const img = new Image();
        img.onload = function () { f.img = img; res(); };
        img.onerror = rej;
        img.src = f.src;
      });
    }));
  };

  function glyph(f, ch) { return f.glyphs[ch] || f.glyphs['?']; }

  A.textWidth = function (s, font) {
    const f = A.FONTS[font || 'body'];
    let w = 0;
    for (const ch of s) w += glyph(f, ch)[3];
    return w;
  };

  function tinted(font, color) {
    const key = font + color;
    if (!tints[key]) {
      const f = A.FONTS[font];
      const c = document.createElement('canvas');
      c.width = f.img.width;
      c.height = f.img.height;
      const x = c.getContext('2d');
      x.drawImage(f.img, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = color;
      x.fillRect(0, 0, c.width, c.height);
      tints[key] = c;
    }
    return tints[key];
  }

  // (x, y) = 글줄 왼쪽 위. align: left | center | right. scale: 정수 배율
  A.drawText = function (ctx, s, x, y, color, font, align, scale) {
    font = font || 'body';
    scale = scale || 1;
    const f = A.FONTS[font];
    const img = tinted(font, color);
    const w = A.textWidth(s, font) * scale;
    let cx = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const cy = Math.round(y);
    for (const ch of s) {
      const g = glyph(f, ch);
      if (ch !== ' ') ctx.drawImage(img, g[0], g[1], g[2], f.h, cx, cy, g[2] * scale, f.h * scale);
      cx += g[3] * scale;
    }
  };

  // 어절 단위 줄바꿈, 한 어절이 너비를 넘으면 글자 단위로 자름
  A.wrap = function (s, maxW, font) {
    font = font || 'body';
    const lines = [];
    let line = '';
    s.split(' ').forEach(function (word) {
      const joined = line ? line + ' ' + word : word;
      if (A.textWidth(joined, font) <= maxW) { line = joined; return; }
      if (line) lines.push(line);
      if (A.textWidth(word, font) <= maxW) { line = word; return; }
      let part = '';
      for (const ch of word) {
        if (A.textWidth(part + ch, font) > maxW) { lines.push(part); part = ch; } else part += ch;
      }
      line = part;
    });
    if (line) lines.push(line);
    return lines;
  };
})(globalThis.A22);
