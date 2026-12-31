// Menampilkan gambar 3D yang sudah di-render sebagai pemandangan yang bisa digerakkan.
// Untuk tiap titik di layar, sinar dari kamera yang bergerak dicocokkan dengan peta kedalaman (meter),
// jadi benda dekat dan jauh bergeser dengan jarak aslinya. Lapisan depan dan belakang digambar terpisah.
'use strict';
const Pemandangan = (() => {
const kurang = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], tambah = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const satuan = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, campur = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : a.map((v, i) => v + (b[i] - v) * t);
const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sumbu = (mata, ke) => { const d = satuan(kurang(ke, mata)), r = satuan(silang(d, [0, 0, 1])); return { d, r, u: silang(r, d) }; };

const VS = `#version 300 es
in vec2 aP;out vec2 vS;void main(){vS=aP*2.-1.;gl_Position=vec4(vS,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 vS;out vec4 o;
uniform sampler2D uW,uZ,uA,uN;uniform vec3 uM,uD,uR,uU,uK,uKd,uKr,uKu;uniform vec2 uT,uJ,uL,uG;uniform float uNyala,uAyun,uDetik,uTutup;
void main(){vec2 s=(vS-uG)*uL;vec3 r=uKd+uKr*s.x+uKu*s.y;float a=dot(uK-uM,uD),b=dot(r,uD),l=log(uJ.y/uJ.x);
vec2 c=vec2(.5)+vec2(dot(r,uR),-dot(r,uU))/b/uT*.5;vec2 gx=dFdx(c),gy=dFdy(c);
for(int i=0;i<7;i++){float z=uJ.x*exp(l*textureLod(uZ,clamp(c,0.,1.),0.).r);float t=(z-a)/b;vec3 p=uK+r*t-uM;c=vec2(.5)+vec2(dot(p,uR),-dot(p,uU))/z/uT*.5;}
if(uAyun>0.)c+=vec2(sin(uDetik*1.1+c.y*9.+c.x*5.),.6*sin(uDetik*1.5+c.x*11.))*uAyun;
if(uTutup>0.&&(c.x<0.||c.x>1.||c.y<0.||c.y>1.)){o=vec4(0.);return;}
c=1.-abs(1.-abs(c));
o=textureGrad(uW,c,gx,gy);if(uNyala>=0.){vec4 m=textureGrad(uA,c,gx,gy);float n=texture(uN,c).r;float k=n<.95?smoothstep(n-.02,n+.02,uNyala):smoothstep(0.,.6,uNyala);o=mix(m,o,k);}}`;
const VQ = `#version 300 es
in vec2 aP;out vec2 vU;void main(){vU=aP;gl_Position=vec4(aP*2.-1.,0.,1.);}`;
const FQ = `#version 300 es
precision mediump float;in vec2 vU;uniform sampler2D uW;uniform float uA;out vec4 o;void main(){o=vec4(texture(uW,vU).rgb*uA,uA);}`;

function mulai(kanvas, data, alamat) {
  const gl = kanvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return { p, u: new Proxy({}, { get: (o, n) => o[n] ??= gl.getUniformLocation(p, n) }) }; };
  const A = program(VS, FS), Q = program(VQ, FQ);
  const kv = gl.createVertexArray(); gl.bindVertexArray(kv); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const isi = {}; let W = 1, H = 1, fb = null, ft = null;
  const tekstur = (bmp, kasar) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); const f = kasar === 'dekat' ? gl.NEAREST : gl.LINEAR; if (!kasar) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, kasar ? f : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const ambil = async (n, kasar) => { const r = await fetch(alamat + n + '.webp'); if (!r.ok) throw new Error(n); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); const t = tekstur(b, kasar); b.close(); return t; };
  async function muat(nama) {
    if (isi[nama]) return isi[nama].janji; const d = data[nama], v = isi[nama] = { siap: false, d, s: sumbu(d.mata, d.ke) };
    v.janji = (async () => { v.lapis = await Promise.all(d.lapis.map(async ([n, a, b]) => { const [w, z] = await Promise.all([ambil(n), ambil(n + '-z', 'halus')]); return { w, z, j: [a, b] }; })); if (d.lampu) v.lampu = await Promise.all([ambil(d.lampu[0]), ambil(d.lampu[1], 'dekat')]); v.siap = true; })();
    v.janji.catch(() => { delete isi[nama]; }); return v.janji;
  }
  // k: { nama, geser:[kanan,atas,maju] meter, toleh:[kanan,atas], besar, gx, gy, nyala, detik }
  function kamera(k) {
    if (!data[k.nama]) return null; const v = isi[k.nama] || { d: data[k.nama], s: sumbu(data[k.nama].mata, data[k.nama].ke) }, d = v.d, s = v.s, tg = k.nama.endsWith('_hp'), as = tg ? 9 / 16 : 16 / 9, th = Math.tan(d.fov * Math.PI / 360), T = [th, th / as], av = W / H, b = (k.besar || 1) * 1.05;
    const L = av > as ? [T[0] / b, T[0] / b / av] : [T[1] / b * av, T[1] / b], g = k.geser || [0, 0, 0], o = k.toleh || [0, 0];
    const mata = tambah(tambah(tambah(d.mata, s.r, g[0]), s.u, g[1]), s.d, g[2]), arah = satuan(tambah(tambah(s.d, s.r, o[0]), s.u, o[1])), r = satuan(silang(arah, [0, 0, 1]));
    return { v, T, L, mata, d: arah, r, u: silang(r, arah), G: [k.gx || 0, k.gy || 0], tg };
  }
  function lukis(k, c) {
    const u = A.u; gl.useProgram(A.p); gl.uniform1i(u.uW, 0); gl.uniform1i(u.uZ, 1); gl.uniform1i(u.uA, 2); gl.uniform1i(u.uN, 3);
    gl.uniform3fv(u.uM, c.v.d.mata); gl.uniform3fv(u.uD, c.v.s.d); gl.uniform3fv(u.uR, c.v.s.r); gl.uniform3fv(u.uU, c.v.s.u); gl.uniform3fv(u.uK, c.mata); gl.uniform3fv(u.uKd, c.d); gl.uniform3fv(u.uKr, c.r); gl.uniform3fv(u.uKu, c.u); gl.uniform2fv(u.uT, c.T); gl.uniform2fv(u.uL, c.L); gl.uniform2fv(u.uG, c.G); gl.uniform1f(u.uDetik, k.detik || 0);
    gl.bindVertexArray(kv); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    c.v.lapis.forEach((l, i) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, l.w); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, l.z); gl.uniform2fv(u.uJ, l.j); gl.uniform1f(u.uAyun, i === 3 ? .0011 : 0); gl.uniform1f(u.uTutup, i ? 1 : 0);
      gl.uniform1f(u.uNyala, c.v.lampu ? k.nyala : -1); if (c.v.lampu) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.v.lampu[0]); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, c.v.lampu[1]); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  }
  return {
    muat, siap: n => !!isi[n]?.siap, halus, campur, kamera,
    ukuran(w, h) { W = kanvas.width = Math.max(2, Math.round(w)); H = kanvas.height = Math.max(2, Math.round(h)); if (ft) { gl.deleteTexture(ft); gl.deleteFramebuffer(fb); ft = null; } },
    gambar(a, b, t) { // a dilukis penuh, b menimpa dengan kepekatan t
      if (b && t > .996) { a = b; b = null; } if (!b || t < .004) b = null;
      if (b && !ft) { ft = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(q => gl.texParameteri(gl.TEXTURE_2D, ...q)); fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ft, 0); }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0);
      if (b) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clear(gl.COLOR_BUFFER_BIT); lukis(b, kamera(b)); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); lukis(a, kamera(a));
      if (b) { gl.useProgram(Q.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ft); gl.uniform1i(Q.u.uW, 0); gl.uniform1f(Q.u.uA, t); gl.bindVertexArray(kv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    },
    layar(k, p) { const c = kamera(k), q = kurang(p, c.mata), w = titik(q, c.d); return [titik(q, c.r) / w / c.L[0] * .5 + .5 + c.G[0] * .5, .5 - titik(q, c.u) / w / c.L[1] * .5 - c.G[1] * .5, w]; }
  };
}
return { mulai, halus, campur };
})();
