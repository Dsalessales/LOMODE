/* =========================================================
   LOMODE — a folha da abertura
   A capa da tela de abertura vira como a folha de uma revista:
   presa na lombada (borda esquerda), ela se curva inteira num arco,
   o canto de baixo levanta primeiro e a ponta solta vem atrás.
   Luz e brilho seguem a curva; uma sombra macia cai sobre o site.
   WebGL puro, sem bibliotecas. Só roda na abertura e se apaga no fim.
   Uso: window.LomodeFolha.virar(elementoDaAbertura) → Promise
   ========================================================= */
(() => {
  const VS_FOLHA = `
    precision highp float;
    attribute vec2 aUV;
    uniform vec2 uTela;      // largura e altura em px
    uniform float uAng;      // ângulo na lombada (0 → π)
    uniform float uCurva;    // quanto a folha se curva (radianos ao longo da largura)
    uniform float uDist;     // distância da câmera
    varying vec2 vUV;
    varying vec3 vNormal;
    varying float vAlt;
    varying float vBase;
    void main() {
      float W = uTela.x, H = uTela.y;
      float s = aUV.x * W;
      // o canto de baixo vai na frente: a curva é maior nas linhas de baixo
      float lider = mix(0.75, 1.45, aUV.y);
      float b = uCurva * lider / W;
      float a = uAng;
      float ang = a + b * s;
      float x, z;
      if (abs(b) < 1e-5) { x = s * cos(a); z = s * sin(a); }
      else { x = (sin(ang) - sin(a)) / b; z = (cos(a) - cos(ang)) / b; }
      float y = aUV.y * H;
      // perspectiva suave a partir do centro da tela
      vec2 c = uTela * 0.5;
      float k = uDist / max(uDist - z, 1.0);
      vec2 p = c + (vec2(x, y) - c) * k;
      gl_Position = vec4(p.x / W * 2.0 - 1.0, 1.0 - p.y / H * 2.0, -z / (uDist * 2.0), 1.0);
      vUV = aUV;
      vNormal = vec3(-sin(ang), 0.0, cos(ang));
      vAlt = z;
      vBase = a;
    }`;

  const FS_FOLHA = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uCapa;
    uniform vec3 uVerso;
    uniform float uLev;      // 0 = folha deitada (idêntica à capa) → 1 = levantada
    varying vec2 vUV;
    varying vec3 vNormal;
    varying float vAlt;
    varying float vBase;
    float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
      vec3 luz = normalize(vec3(-0.35, -0.25, 0.9));
      // luz normalizada: a folha deitada fica exatamente da cor da capa
      float dif = 0.58 + 0.42 * max(dot(n, luz), 0.0) / luz.z;
      dif = mix(1.0, min(dif, 1.06), uLev);
      vec3 refl = reflect(-luz, n);
      float brilho = pow(max(refl.z, 0.0), 22.0) * 0.09 * clamp(vAlt / 120.0, 0.0, 1.0);
      vec3 cor = gl_FrontFacing ? texture2D(uCapa, vUV).rgb : uVerso;
      // grão do papel, bem leve, só depois que a folha levanta
      float g = (ruido(floor(vUV * 900.0)) - 0.5) * 0.02 * uLev;
      // sombra perto da lombada quando a folha se levanta
      float lombada = smoothstep(0.0, 0.1, vUV.x);
      // só escurece a lombada quando ela mesma começa a levantar
      float ao = mix(1.0, mix(0.86, 1.0, lombada), clamp(vBase * 2.5, 0.0, 1.0));
      vec3 final = cor * dif * ao + brilho + g;
      gl_FragColor = vec4(final, 1.0);
    }`;

  // sombra que a folha joga no site: macia, à direita da borda que se levanta
  const VS_SOMBRA = `
    precision highp float;
    attribute vec2 aPos;
    varying vec2 vPx;
    uniform vec2 uTela;
    void main() { vPx = (aPos * 0.5 + 0.5) * uTela; vPx.y = uTela.y - vPx.y; gl_Position = vec4(aPos, 0.999, 1.0); }`;
  const FS_SOMBRA = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vPx;
    uniform vec2 uTela;
    uniform float uAng, uCurva, uDist, uVeu;
    void main() {
      float W = uTela.x, H = uTela.y;
      float v = vPx.y / H;
      float lider = mix(0.75, 1.45, v);
      float b = uCurva * lider / W;
      float a = uAng;
      // ponto da folha mais à direita nesta linha (onde a curva fica vertical, ou a ponta)
      float sMax = W;
      if (abs(b) > 1e-5) { float sv = (1.5707963 - a) / b; if (sv > 0.0 && sv < W) sMax = sv; }
      float ang = a + b * sMax;
      float xr, zr;
      if (abs(b) < 1e-5) { xr = sMax * cos(a); zr = sMax * sin(a); }
      else { xr = (sin(ang) - sin(a)) / b; zr = (cos(a) - cos(ang)) / b; }
      xr = max(xr, 0.0);
      float k = uDist / max(uDist - zr, 1.0);
      xr = W * 0.5 + (xr - W * 0.5) * k;
      float largura = 30.0 + zr * 0.55;
      float d = vPx.x - xr;
      float sombra = d > 0.0 ? (1.0 - smoothstep(0.0, largura, d)) : 0.0;
      float forca = 0.32 * clamp(zr / (W * 0.25), 0.0, 1.0) * step(0.001, xr);
      float alfa = clamp(sombra * forca + uVeu, 0.0, 0.6);
      gl_FragColor = vec4(0.08, 0.06, 0.05, alfa);
    }`;

  const compilar = (gl, tipo, src) => {
    const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const programa = (gl, vs, fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compilar(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compilar(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };

  // desenha a capa (fundo + logo + linha) num canvas, nas mesmas posições da tela de abertura
  async function desenharCapa(entrada, W, H, dpr) {
    const tela = document.createElement('canvas');
    tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
    const ctx = tela.getContext('2d');
    ctx.scale(dpr, dpr);
    const frente = entrada.querySelector('.entrada__frente') || entrada;
    ctx.fillStyle = getComputedStyle(frente).backgroundColor || '#F7F4EF';
    ctx.fillRect(0, 0, W, H);

    const svg = entrada.querySelector('.entrada__logo svg');
    if (svg) {
      const r = svg.getBoundingClientRect();
      const cor = getComputedStyle(svg).color;
      const clone = svg.cloneNode(true);
      clone.setAttribute('width', r.width); clone.setAttribute('height', r.height);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const txt = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, cor);
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt);
      await img.decode();
      ctx.drawImage(img, r.left, r.top, r.width, r.height);
    }

    const linha = entrada.querySelector('.entrada__linha');
    if (linha) {
      const cs = getComputedStyle(linha);
      const r = linha.getBoundingClientRect();
      try { await document.fonts.ready; } catch (e) {}
      ctx.fillStyle = cs.color;
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      let texto = linha.textContent.replace(/\s+/g, ' ').trim();
      if (cs.textTransform === 'uppercase') texto = texto.toUpperCase();
      const esp = parseFloat(cs.letterSpacing) || 0;
      if ('letterSpacing' in ctx) {
        ctx.letterSpacing = esp + 'px';
        ctx.fillText(texto, r.left + r.width / 2 + esp / 2, r.top + r.height / 2);
      } else {
        // sem letterSpacing no canvas: desenha letra por letra
        ctx.textAlign = 'left';
        const total = [...texto].reduce((t, ch) => t + ctx.measureText(ch).width + esp, -esp);
        let x = r.left + (r.width - total) / 2;
        for (const ch of texto) { ctx.fillText(ch, x, r.top + r.height / 2); x += ctx.measureText(ch).width + esp; }
      }
    }
    return tela;
  }

  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const inversoSuave = (y) => (y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt(2 * (1 - y)) / 2);
  // curva cúbica (como no CSS), resolvida pelo tempo
  const bezier = (x1, y1, x2, y2) => (x) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const fx = ((ax * t + bx) * t + cx) * t - x;
      const d = (3 * ax * t + 2 * bx) * t + cx;
      if (Math.abs(fx) < 1e-6 || Math.abs(d) < 1e-6) break;
      t -= fx / d;
    }
    return ((ay * t + by) * t + cy) * t;
  };
  // Etapa 3 · item 2 — ritmo da virada: começo firme e chegada longa, como a mão que solta a página.
  // As formas da folha são as mesmas de antes; só o tempo entre elas muda.
  const ritmo = bezier(0.4, 0, 0.2, 1);
  const CAUDA = 200; // ms em que o véu de sombra se dissolve depois que a folha saiu

  async function virar(entrada, opcoes = {}) {
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const celular = W < 750;
    const DURACAO = opcoes.duracao || (celular ? 1300 : 1600);
    const T_CAUDA = CAUDA / DURACAO;

    const canvas = document.createElement('canvas');
    canvas.className = 'entrada__folha-3d';
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    Object.assign(canvas.style, { position: 'fixed', inset: '0', width: W + 'px', height: H + 'px', zIndex: '101', pointerEvents: 'none' });
    /* Item 7.7 — a folha 3D é a experiência padrão. A virada simples em CSS entra só diante de incompatibilidade
       real ou desempenho muito comprometido, e a decisão é tomada ANTES de qualquer mudança na tela
       (a capa continua igual; nunca se troca de animação no meio). Critérios, em ordem:
       1. o navegador não oferece WebGL, ou avisa que ele roda com grande perda de desempenho
          (failIfMajorPerformanceCaveat — típico de renderização por software);
       2. o renderizador informado é de software (SwiftShader, llvmpipe, softpipe, "Basic Render");
       3. teste de desempenho: a folha é desenhada fora da tela no quadro mais pesado (meio da virada), 6 vezes;
          se a mediana passar de 33 ms por quadro (menos de ~30 quadros/s), usa a virada simples.
          A mediana de vários quadros evita decidir por uma oscilação momentânea. */
    const decisao = { motivo: null };
    LomodeFolha.decisao = decisao;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: true });
    if (!gl) { decisao.motivo = 'sem WebGL com aceleração'; throw new Error(decisao.motivo); }
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderizador = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    decisao.renderizador = renderizador;
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderizador)) { decisao.motivo = 'renderização por software'; throw new Error(decisao.motivo); }

    const capa = await desenharCapa(entrada, W, H, dpr);

    // malha da folha
    const NX = celular ? 56 : 96, NY = celular ? 28 : 40;
    const uv = [], idx = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) uv.push(i / NX, j / NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const pFolha = programa(gl, VS_FOLHA, FS_FOLHA);
    const pSombra = programa(gl, VS_SOMBRA, FS_SOMBRA);

    const bufUV = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufUV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    const usaInt = (NX + 1) * (NY + 1) > 65535;
    const bufIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, usaInt ? new Uint32Array(idx) : new Uint16Array(idx), gl.STATIC_DRAW);
    const bufTela = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufTela);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, capa);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const verso = (() => {
      const c = getComputedStyle(document.documentElement).getPropertyValue('--fundo-2').trim() || '#EFEAE2';
      const h = c.replace('#', '');
      return h.length === 6 ? [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) : [0.937, 0.918, 0.886];
    })();
    const uni = (p, n) => gl.getUniformLocation(p, n);
    const U = {
      f: { tela: uni(pFolha, 'uTela'), ang: uni(pFolha, 'uAng'), curva: uni(pFolha, 'uCurva'), dist: uni(pFolha, 'uDist'), capa: uni(pFolha, 'uCapa'), verso: uni(pFolha, 'uVerso'), lev: uni(pFolha, 'uLev') },
      s: { tela: uni(pSombra, 'uTela'), ang: uni(pSombra, 'uAng'), curva: uni(pSombra, 'uCurva'), dist: uni(pSombra, 'uDist'), veu: uni(pSombra, 'uVeu') },
    };
    const aUV = gl.getAttribLocation(pFolha, 'aUV');
    const aPos = gl.getAttribLocation(pSombra, 'aPos');
    const DIST = Math.max(W, H) * 3.2;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // ritmo da virada: a folha desgruda devagar, ganha velocidade e sai pela lombada.
    // O ritmo é medido pela borda solta atravessando a tela (não pelo ângulo):
    // cos(ângulo) = 1 − progresso, então a borda anda num ease-in-out uniforme.
    const estado = (t) => {
      // o tempo é redistribuído pela curva "ritmo"; a sequência de formas continua a de suave()
      const p = inversoSuave(ritmo(Math.min(Math.max(t, 0), 1)));
      const e = suave(p);
      // ângulo da borda solta: a borda atravessa a tela num ease-in-out (x = cos)
      const borda = Math.acos(Math.max(-1, 1 - e * 1.04));
      // curva: máxima no meio; a lombada vem atrás da borda (a folha descasca pela ponta)
      const curva = 0.85 * Math.sin(Math.PI * p);
      const ang = Math.max(0, borda - curva * 1.1);
      // véu de sombra: sobe até o meio da virada e não some de uma vez; no fim, dissolve durante a CAUDA
      const pico = 1 / 2.2;
      let veu = p < pico ? 0.12 * Math.sin(Math.PI * p * 1.1)
        : 0.12 * (1 - 0.75 * suave((p - pico) / (1 - pico)));
      const c = Math.min(Math.max((t - 1) / T_CAUDA, 0), 1);
      veu *= 1 - (1 - Math.pow(1 - c, 3));
      const lev = Math.min(1, p * 6);
      return { ang, curva, veu, lev };
    };

    const desenhar = (t) => {
      const e = estado(t);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // 1) sombra sobre o site
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(pSombra);
      gl.uniform2f(U.s.tela, W, H); gl.uniform1f(U.s.ang, e.ang); gl.uniform1f(U.s.curva, e.curva);
      gl.uniform1f(U.s.dist, DIST); gl.uniform1f(U.s.veu, e.veu);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufTela);
      gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(aPos);
      // 2) a folha
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(pFolha);
      gl.uniform2f(U.f.tela, W, H); gl.uniform1f(U.f.ang, e.ang); gl.uniform1f(U.f.curva, e.curva);
      gl.uniform1f(U.f.dist, DIST); gl.uniform3f(U.f.verso, verso[0], verso[1], verso[2]); gl.uniform1f(U.f.lev, e.lev);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.f.capa, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufUV);
      gl.enableVertexAttribArray(aUV); gl.vertexAttribPointer(aUV, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
      gl.drawElements(gl.TRIANGLES, idx.length, usaInt ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(aUV);
    };

    if (usaInt && !gl.getExtension('OES_element_index_uint')) throw new Error('malha grande demais');

    // critério 3: teste de desempenho fora da tela (a capa continua visível e intacta enquanto isso)
    {
      const px = new Uint8Array(4), tempos = [];
      for (let k = 0; k < 6; k++) {
        const t0 = performance.now();
        desenhar(0.5);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // espera a placa terminar o quadro
        tempos.push(performance.now() - t0);
      }
      const amostra = tempos.slice(1).sort((a, b) => a - b); // o primeiro quadro inclui a preparação
      decisao.medianaMs = +amostra[Math.floor(amostra.length / 2)].toFixed(1);
      if (decisao.medianaMs > 33) { decisao.motivo = `desempenho insuficiente (${decisao.medianaMs} ms por quadro)`; throw new Error(decisao.motivo); }
      decisao.motivo = 'folha 3D';
    }

    // primeiro quadro idêntico à capa; só então a tela de abertura sai
    document.body.appendChild(canvas);
    desenhar(0);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    entrada.style.visibility = 'hidden';

    // permite gravar/inspecionar quadro a quadro (window.LOMODE_FOLHA_T = 0..1)
    const manual = typeof window.LOMODE_FOLHA_MANUAL === 'number';
    await new Promise((resolve) => {
      if (manual) {
        window.LomodeFolha._quadro = (t) => desenhar(t);
        window.LomodeFolha._fim = resolve;
        return;
      }
      const inicio = performance.now();
      const passo = (agora) => {
        const t = (agora - inicio) / DURACAO;
        desenhar(t);
        if (t < 1 + T_CAUDA) requestAnimationFrame(passo); else resolve();
      };
      requestAnimationFrame(passo);
    });

    canvas.remove();
    const perda = gl.getExtension('WEBGL_lose_context');
    if (perda) perda.loseContext();
  }

  const LomodeFolha = { virar, decisao: null };
  window.LomodeFolha = LomodeFolha;
})();
