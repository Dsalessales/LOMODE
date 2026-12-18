/* =========================================================
   LOMODE — comportamentos do tema
   ========================================================= */
(() => {
  const doc = document.documentElement;
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = () => window.matchMedia('(max-width: 749px)').matches;
  /* acordeão empilhado: celular, e tablet em pé (750–1023 px em retrato, item 7.3). Mesmo critério do CSS. */
  const EMPILHADO = '(max-width: 749px), (min-width: 750px) and (max-width: 1023px) and (orientation: portrait)';
  const empilhado = () => window.matchMedia(EMPILHADO).matches;

  /* ---------- tela de carregamento: L → LOMODE → página vira ---------- */
  const entrada = document.querySelector('[data-entrada]');
  /* garantia (item 7.1): se este arquivo chegou tarde e o CSS já dispensou a capa (ou está a ponto de dispensar),
     a capa não volta — sai de vez, sem virada. */
  if (entrada && !doc.classList.contains('sem-entrada') && (performance.now() > 5600 || getComputedStyle(entrada).visibility === 'hidden')) {
    entrada.remove();
    try { sessionStorage.setItem('lomode-entrada', '1'); } catch (e) {}
  }
  if (entrada && entrada.isConnected && !doc.classList.contains('sem-entrada')) {
    entrada.classList.add('js-assumiu'); // daqui em diante a abertura é conduzida pelo JS (a garantia do CSS desliga)
    const inicio = performance.now();
    /* item 7.2: enquanto a capa está na tela, nada atrás dela recebe foco nem é acionado pelo teclado.
       Tab, Enter, Espaço e Esc só adiantam a abertura. Tudo volta ao normal quando a folha termina de virar
       (e, por segurança, aos 9 s em qualquer caso). */
    const atras = [...document.body.children].filter((el) => el !== entrada && el.tagName !== 'SCRIPT' && !el.inert);
    atras.forEach((el) => { el.inert = true; });
    let liberado = false;
    const teclas = (ev) => {
      if (!['Tab', 'Enter', ' ', 'Spacebar', 'Escape', 'Esc'].includes(ev.key)) return;
      ev.preventDefault();
      antecipar(); // eslint-disable-line no-use-before-define
    };
    const liberar = () => {
      if (liberado) return;
      liberado = true;
      atras.forEach((el) => { el.inert = false; });
      window.removeEventListener('keydown', teclas, true);
      document.dispatchEvent(new CustomEvent('lomode:livre'));
    };
    window.addEventListener('keydown', teclas, true);
    setTimeout(liberar, 9000);
    const minimo = reduzir ? 600 : 2000; // L sozinho → LOMODE se forma → linha da coleção
    const yInicial = window.scrollY;
    let foi = false, pular = false, carregado = false, relogio = null;
    // o L → LOMODE termina antes de virar: a folha 3D desenha a capa completa no primeiro quadro
    const animacoes = () => (entrada.getAnimations ? entrada.getAnimations({ subtree: true }) : []);
    const pronta = () => Promise.race([
      Promise.all(animacoes().map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1200)),
    ]);
    const executar = async () => {
      if (foi) return;
      foi = true;
      clearTimeout(relogio);
      await pronta();
      entrada.classList.add('virando');
      // película (item 4): durante a virada a folha ainda cobre a tela, então toques e cliques
      // não podem atingir os links que estão atrás dela. Sai assim que a virada termina.
      const pelicula = document.createElement('div');
      pelicula.className = 'entrada__pelicula';
      pelicula.setAttribute('aria-hidden', 'true');
      pelicula.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); });
      document.body.appendChild(pelicula);
      const tirarPelicula = () => { pelicula.remove(); liberar(); };
      setTimeout(tirarPelicula, 4000); // segurança: em nenhum caso ela fica além disso
      // Etapa 3 · item 3: a coleção chega enquanto a folha vira (sem reduzir movimento)
      if (!reduzir) {
        doc.classList.add('chegada');
        setTimeout(() => doc.classList.remove('chegada'), 2600);
      }
      // uma rolagem feita durante a abertura não tira a pessoa do começo da coleção
      if (window.scrollY !== yInicial) {
        doc.style.scrollBehavior = 'auto'; window.scrollTo(0, yInicial); doc.style.scrollBehavior = '';
      }
      try { sessionStorage.setItem('lomode-entrada', '1'); } catch (e) {}
      // plano B (sem WebGL, reduzir movimento ou algum erro): a virada simples em CSS
      const simples = () => {
        entrada.style.visibility = '';
        entrada.classList.add('virar');
        setTimeout(() => { entrada.remove(); tirarPelicula(); }, reduzir ? 450 : 1150);
      };
      if (!reduzir && window.LomodeFolha) {
        window.LomodeFolha.virar(entrada)
          .then(() => { entrada.remove(); tirarPelicula(); })
          .catch((erro) => { console.warn('[LOMODE] folha 3D indisponível, usando a virada simples:', erro && erro.message); simples(); });
      } else {
        simples();
      }
    };
    // a virada só é agendada depois que o site carregou; o tempo mínimo deixa o L → LOMODE acontecer
    const agendar = () => {
      carregado = true;
      if (foi) return;
      clearTimeout(relogio);
      const espera = pular ? 0 : Math.max(0, minimo - (performance.now() - inicio));
      relogio = setTimeout(executar, espera);
    };
    /* item 7.4: a virada espera só a primeira tela — a foto da página aberta e as fontes —, não a home inteira */
    const primeiraFoto = document.querySelector('.faixa.aberta .faixa__foto img');
    Promise.all([
      primeiraFoto && primeiraFoto.decode ? primeiraFoto.decode().catch(() => {}) : Promise.resolve(),
      document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
    ]).then(agendar);
    setTimeout(executar, 5000); // nunca segura o site mais que isso
    // toque, clique, rolagem ou tecla adiantam a virada: o que falta do L → LOMODE acelera 4× e a página vira
    const eventos = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
    const antecipar = () => {
      eventos.forEach((ev) => window.removeEventListener(ev, antecipar));
      if (foi || pular) return;
      pular = true;
      animacoes().forEach((a) => { a.playbackRate = 4; });
      if (carregado) agendar();
    };
    eventos.forEach((ev) => window.addEventListener(ev, antecipar, { passive: true }));
  } else if (entrada) {
    entrada.remove();
  }

  /* ---------- cabeçalho no estilo Dior ----------
     topo: transparente · rolando: aparece com fundo · parou de rolar: some */
  const cabecalho = document.querySelector('[data-cabecalho]');
  if (cabecalho) {
    const PAUSA = 900; // ms parado até a barra sumir
    let relogio;
    const noTopo = () => window.scrollY <= 10;
    const ocupado = () => cabecalho.matches(':hover') || cabecalho.contains(document.activeElement);
    const esconderDepois = () => {
      clearTimeout(relogio);
      if (noTopo()) return;
      relogio = setTimeout(() => {
        if (!noTopo() && !ocupado()) cabecalho.classList.add('escondido');
      }, PAUSA);
    };
    const mostrar = () => {
      cabecalho.classList.toggle('rolou', !noTopo());
      cabecalho.classList.remove('escondido');
      esconderDepois();
    };
    mostrar();
    /* celular: descendo some, subindo aparece (sem o sumiço por pausa do desktop).
       LIMIAR ignora tremidas do dedo; o fim da página é ignorado por causa do repique do iOS. */
    const LIMIAR = 12; // px de deslocamento mínimo antes de mudar de estado
    let ultimoY = window.scrollY;
    const rolarCelular = () => {
      const y = window.scrollY;
      if (doc.classList.contains('ancorando')) { ultimoY = y; return; } // rolagem feita pelo acordeão, não pela pessoa
      cabecalho.classList.toggle('rolou', !noTopo());
      if (noTopo()) { clearTimeout(relogio); cabecalho.classList.remove('escondido'); ultimoY = y; return; }
      if (y + window.innerHeight >= document.documentElement.scrollHeight - 2) { ultimoY = y; return; }
      const delta = y - ultimoY;
      if (Math.abs(delta) < LIMIAR) return;
      clearTimeout(relogio);
      cabecalho.classList.toggle('escondido', delta > 0);
      ultimoY = y;
    };
    window.addEventListener('scroll', () => (celular() ? rolarCelular() : mostrar()), { passive: true });
    // mouse perto do topo ou foco do teclado trazem a barra de volta
    window.addEventListener('mousemove', (e) => { if (e.clientY < 72) mostrar(); }, { passive: true });
    cabecalho.addEventListener('focusin', mostrar);
    cabecalho.addEventListener('mouseleave', esconderDepois);
  }

  /* ---------- acordeão das peças ---------- */
  document.querySelectorAll('[data-acordeao]').forEach((acordeao) => {
    const faixas = [...acordeao.querySelectorAll('.faixa')];
    const abrir = (alvo) => {
      faixas.forEach((f) => {
        const aberta = f === alvo;
        f.classList.toggle('aberta', aberta);
        const aba = f.querySelector('.faixa__aba');
        if (aba) { aba.setAttribute('aria-expanded', aberta); aba.tabIndex = aberta ? -1 : 0; } // a aba da página aberta fica invisível: sai da ordem do teclado
        const conteudo = f.querySelector('.faixa__conteudo');
        if (conteudo) conteudo.toggleAttribute('inert', !aberta);
      });
    };
    let espera;
    /* item 7.4: fotos das páginas. A da página aberta já vem carregando com prioridade alta; as outras guardam o
       endereço em data-src/data-srcset e entram numa fila, uma de cada vez, depois que ela está pronta.
       A página que a pessoa vai abrir (mouse em cima, foco ou toque) passa na frente da fila com prioridade alta.
       Ao abrir, espera a foto: com o mouse até 1,5 s (a página só abre com a foto); com toque ou teclado até 150 ms.
       Se ainda assim não chegou (conexão muito lenta), a página abre e a foto aparece suave quando chegar.
       A fila anda pelo download (não pela decodificação, que no celular só termina quando a capa de entrada sai)
       e baixa duas fotos por vez: começa assim que a primeira foto e as fontes chegaram, então as páginas
       ficam prontas durante a própria abertura e o primeiro toque não espera. */
    const fotoDe = (f) => f.querySelector('.faixa__foto img');
    const prepararFoto = (f, urgente) => {
      const im = fotoDe(f);
      if (!im) return Promise.resolve();
      if (urgente) im.fetchPriority = 'high';
      if (!im._pronta) {
        if (im.dataset.srcset) { im.srcset = im.dataset.srcset; delete im.dataset.srcset; }
        if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; }
        im._pronta = (im.decode ? im.decode() : Promise.resolve()).catch(() => {});
      }
      return im._pronta;
    };
    const fotoPronta = (f) => { const im = fotoDe(f); return !im || (im.complete && im.naturalWidth > 0 && !im.dataset.src); };
    const garantirFoto = (f, max) => Promise.race([prepararFoto(f, true), new Promise((r) => setTimeout(r, max))]);
    // abriu antes de a foto chegar: ela fica invisível e aparece em 0,4 s quando estiver pronta
    const revelarQuandoChegar = (f) => {
      const im = fotoDe(f);
      if (!im || fotoPronta(f)) return;
      im.style.opacity = '0';
      prepararFoto(f, true).then(() => {
        im.style.opacity = '';
        if (!reduzir && im.animate) im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease' });
      });
    };
    const baixada = (im) => new Promise((r) => {
      if (!im || (im.complete && im.naturalWidth > 0)) { r(); return; }
      im.addEventListener('load', () => r(), { once: true });
      im.addEventListener('error', () => r(), { once: true });
    });
    const fila = faixas.filter((f) => !f.classList.contains('aberta'));
    const proximaDaFila = () => {
      const f = fila.shift();
      if (!f) return;
      prepararFoto(f);
      baixada(fotoDe(f)).then(proximaDaFila);
    };
    const primeira = faixas.find((f) => f.classList.contains('aberta')) || faixas[0];
    prepararFoto(primeira, true);
    Promise.all([
      baixada(fotoDe(primeira)),
      Promise.race([document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]),
    ]).then(() => { proximaDaFila(); proximaDaFila(); }); // duas por vez
    /* celular: a faixa tocada fica embaixo do dedo enquanto a de cima fecha e ela abre (sem puxão).
       Só se ela estiver no terço de baixo da tela é que desliza até o topo, junto com a abertura e na mesma curva. */
    const TOPO_LIVRE = 72;
    // mesma curva e duração da abertura da faixa no celular (0,55 s, cubic-bezier(.65, 0, .35, 1))
    const deslocar = (x) => {
      const cx = 1.95, bx = -2.85, ax = 1.9; // x da curva com pontos (.65, 0) e (.35, 1)
      let t = x;
      for (let i = 0; i < 6; i++) {
        const fx = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx;
        if (Math.abs(d) < 1e-6) break; t -= fx / d;
      }
      return t * t * (3 - 2 * t); // y da curva simétrica (0, 0, 1, 1)
    };
    /* desktop: uma só animação conduz todas as larguras, das atuais até as finais.
       A soma é sempre a largura da revista, mesmo quando uma troca interrompe outra (sem vão nem salto). */
    const DURACAO_PAGINA = 600;
    let larguras = 0;
    const trocar = (f) => {
      if (empilhado() || reduzir) { abrir(f); return; }
      const inicio = faixas.map((x) => x.getBoundingClientRect().width);
      acordeao.classList.add('js-larguras');
      faixas.forEach((x, i) => { x.style.flex = `0 0 ${inicio[i]}px`; });
      abrir(f);
      faixas.forEach((x) => { x.style.flex = ''; });
      const fim = faixas.map((x) => x.getBoundingClientRect().width); // larguras finais, medidas antes de pintar
      faixas.forEach((x, i) => { x.style.flex = `0 0 ${inicio[i]}px`; });
      const id = ++larguras;
      const t0 = performance.now();
      const passo = (agora) => {
        if (id !== larguras) return;
        const p = Math.min(1, (agora - t0) / DURACAO_PAGINA);
        const e = deslocar(p);
        faixas.forEach((x, i) => { x.style.flex = `0 0 ${inicio[i] + (fim[i] - inicio[i]) * e}px`; });
        if (p < 1) requestAnimationFrame(passo);
        else faixas.forEach((x) => { x.style.flex = ''; });
      };
      requestAnimationFrame(passo);
    };
    let acompanhamento = 0;
    const acompanhar = (f, y0) => {
      const vh = window.innerHeight;
      const destino = y0 < TOPO_LIVRE || y0 > vh * 0.65 ? TOPO_LIVRE : y0;
      const dur = reduzir ? 0 : 550;
      const id = ++acompanhamento; // um toque novo cancela o acompanhamento anterior
      const t0 = performance.now();
      doc.classList.add('ancorando');
      doc.style.scrollBehavior = 'auto';
      const passo = (agora) => {
        if (id !== acompanhamento) return;
        const p = dur ? Math.min(1, (agora - t0) / dur) : 1;
        const d = f.getBoundingClientRect().top - (y0 + (destino - y0) * deslocar(p));
        if (Math.abs(d) > 0.5) window.scrollBy(0, d);
        if (p < 1) requestAnimationFrame(passo);
        else { doc.style.scrollBehavior = ''; setTimeout(() => { if (id === acompanhamento) doc.classList.remove('ancorando'); }, 60); }
      };
      requestAnimationFrame(passo);
    };
    faixas.forEach((f) => {
      const aba = f.querySelector('.faixa__aba');
      aba && aba.addEventListener('focus', () => prepararFoto(f, true));
      aba && aba.addEventListener('pointerdown', () => prepararFoto(f, true), { passive: true });
      aba && aba.addEventListener('click', async () => {
        const teclado = aba.matches(':focus-visible'); // aberta pelo teclado (Enter/Espaço)
        if (!fotoPronta(f)) await garantirFoto(f, 150);
        revelarQuandoChegar(f);
        const y0 = f.getBoundingClientRect().top;
        trocar(f);
        if (empilhado()) acompanhar(f, y0);
        // a aba some ao abrir: o foco do teclado passa para o nome da peça, sem rolar a página
        if (teclado) { const alvo = f.querySelector('.faixa__conteudo a[href]'); alvo && alvo.focus({ preventScroll: true }); }
      });
      f.addEventListener('mouseenter', () => {
        if (empilhado() || !window.matchMedia('(hover: hover)').matches) return;
        clearTimeout(espera);
        prepararFoto(f, true); // já começa a buscar a foto durante a espera de 150 ms
        espera = setTimeout(async () => {
          if (f.classList.contains('aberta')) return;
          if (!fotoPronta(f)) { await garantirFoto(f, 1500); if (!f.matches(':hover') || f.classList.contains('aberta')) return; }
          revelarQuandoChegar(f);
          trocar(f);
        }, 150); // intenção: passar o mouse de passagem não abre a faixa
      });
      f.addEventListener('mouseleave', () => clearTimeout(espera));
    });
    abrir(faixas.find((f) => f.classList.contains('aberta')) || faixas[0]);
    // girar o aparelho (ou redimensionar) troca o modo: a peça aberta continua a mesma, sem animação presa no meio
    window.matchMedia(EMPILHADO).addEventListener('change', () => {
      larguras++; acompanhamento++;
      faixas.forEach((x) => { x.style.flex = ''; });
      acordeao.classList.remove('js-larguras');
      doc.classList.remove('ancorando'); doc.style.scrollBehavior = '';
    });
  });

  /* ---------- vídeos em loop (item 7.4): só baixam e tocam perto da tela, e só depois da abertura ----------
     Assim não disputam a conexão com a primeira tela. Fora da tela, pausam. */
  const videos = [...document.querySelectorAll('video.video__arquivo')];
  if (videos.length) {
    const tocar = (v) => { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const comecar = () => {
      if (!('IntersectionObserver' in window)) { videos.forEach(tocar); return; }
      const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? tocar(e.target) : e.target.pause())), { rootMargin: '200px 0px' });
      videos.forEach((v) => io.observe(v));
    };
    if (document.querySelector('[data-entrada]')) document.addEventListener('lomode:livre', comecar, { once: true });
    else comecar();
  }

  /* ---------- card da coleção: fotos trocam sozinhas, abrindo em íris ----------
     Cada foto fica o "intervalo" inteira na tela; a próxima abre num círculo
     que nasce sempre do mesmo ponto: no centro, a 32% do topo, a região do olhar
     da modelo nas fotos da coleção. O raio é o exato para cobrir
     o card a partir desse ponto, então a abertura toda acontece à vista.
     Os tempos vêm do CSS (--iris-tempo e --iris-assentar). Pausa fora da tela. */
  document.querySelectorAll('[data-iris]').forEach((card) => {
    const fotos = [...card.querySelectorAll('.iris__foto')];
    if (fotos.length < 2 || reduzir) return;
    const intervalo = Math.max(1000, parseInt(card.dataset.irisIntervalo, 10) || 3500);
    const tempo = (nome, padrao) => {
      const v = getComputedStyle(card).getPropertyValue(nome).trim();
      const ms = v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000;
      return ms > 0 ? ms : padrao;
    };
    const ORIGEM = [50, 32]; // % da largura, % da altura
    let i = 0, relogio = null, visivel = false;
    card.classList.add('iris-pronto');
    fotos[0].classList.add('atual');

    /* Carregamento progressivo: só a foto atual e a próxima. Cada foto recebe o src
       (que vem guardado em data-src/data-srcset) e só entra depois de baixada e
       decodificada; se ainda não estiver pronta na hora, a atual continua. */
    const preparar = (f) => {
      if (!f._pronta) {
        f.loading = 'eager';
        if (f.dataset.srcset) { f.srcset = f.dataset.srcset; delete f.dataset.srcset; }
        if (f.dataset.src) { f.src = f.dataset.src; delete f.dataset.src; }
        f._pronta = (f.decode ? f.decode() : Promise.resolve()).then(() => { f._ok = true; }, () => { f._ok = f.complete && f.naturalWidth > 0; });
      }
      return f._pronta;
    };
    // índice da próxima foto que não falhou ao carregar
    const seguinte = (j) => {
      for (let k = 1; k < fotos.length; k++) { const s = (j + k) % fotos.length; if (fotos[s]._ok !== false) return s; }
      return j;
    };
    // a próxima foto começa a carregar quando o card se aproxima da tela (nunca na abertura do site)
    if ('IntersectionObserver' in window) {
      const perto = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        perto.disconnect(); preparar(fotos[0]); preparar(fotos[seguinte(0)]);
      }, { rootMargin: '300px 0px' });
      perto.observe(card);
    } else { preparar(fotos[seguinte(0)]); }

    let animando = false, esperando = false;
    const proxima = () => {
      relogio = null;
      if (animando) { relogio = setTimeout(proxima, 100); return; }
      if (esperando) return;
      const k = seguinte(i);
      if (k === i) return; // só sobrou uma foto que carrega
      if (!fotos[k]._ok) {
        // ainda não está pronta: mantém a atual e troca assim que ela estiver
        esperando = true;
        preparar(fotos[k]).then(() => { esperando = false; if (visivel && !relogio && !document.hidden) proxima(); });
        return;
      }
      animando = true;
      const atual = fotos[i];
      i = k;
      const nova = fotos[i];
      const [x, y] = ORIGEM;
      // raio exato: distância do ponto de origem até o canto mais distante do card
      const { width: w, height: h } = card.getBoundingClientRect();
      const px = (x / 100) * w, py = (y / 100) * h;
      const raio = Math.ceil(Math.max(Math.hypot(px, py), Math.hypot(w - px, py), Math.hypot(px, h - py), Math.hypot(w - px, h - py))) + 1;
      const ABRIR = tempo('--iris-tempo', 1100), ASSENTAR = Math.max(ABRIR, tempo('--iris-assentar', 1600));
      nova.style.setProperty('--x', x + '%');
      nova.style.setProperty('--y', y + '%');
      nova.style.setProperty('--raio', raio + 'px');
      nova.classList.remove('abre');
      nova.classList.add('entrando');
      void nova.offsetWidth; // garante o estado inicial antes de animar
      nova.classList.add('abre');
      // o intervalo conta a partir do momento em que o círculo cobre o card inteiro
      setTimeout(() => { if (visivel) tocar(); }, ABRIR);
      // a foto termina de assentar e passa a ser a atual (sem salto: já está em escala 1 e coberta)
      setTimeout(() => {
        atual.classList.remove('atual');
        nova.classList.remove('entrando', 'abre');
        nova.classList.add('atual');
        animando = false;
        preparar(fotos[seguinte(i)]); // a seguinte carrega durante a contemplação, não durante a abertura
      }, ASSENTAR);
    };
    const tocar = () => { if (!relogio) relogio = setTimeout(proxima, intervalo); };
    const parar = () => { clearTimeout(relogio); relogio = null; };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        visivel = e.isIntersecting;
        visivel ? tocar() : parar();
      }, { threshold: 0.25 }).observe(card);
    } else { visivel = true; tocar(); }
    document.addEventListener('visibilitychange', () => (document.hidden ? parar() : visivel && tocar()));
  });

  /* ---------- rodapé: colunas abertas no desktop, sanfona no celular ---------- */
  const colunas = [...document.querySelectorAll('[data-rodape-coluna]')];
  if (colunas.length) {
    /* celular: a lista abre em 0,4 s e fecha em 0,3 s (curva de deslocamento), a seta acompanha.
       Um toque no meio da animação inverte a partir de onde está. Fechada, a lista não recebe foco. */
    const ABRIR = 400, FECHAR = 300, CURVA = 'cubic-bezier(.65, 0, .35, 1)';
    const limpar = (c) => {
      const lista = c.querySelector('.rodape__links');
      if (c._anim) { c._anim.cancel(); c._anim = null; }
      c.classList.remove('fechando');
      if (lista) { lista.style.overflow = ''; lista.inert = false; }
    };
    const ajustar = () => colunas.forEach((c) => { limpar(c); c.open = !celular(); });
    ajustar();
    window.matchMedia('(max-width: 749px)').addEventListener('change', ajustar);
    colunas.forEach((c) => c.querySelector('summary').addEventListener('click', (e) => {
      if (!celular()) { e.preventDefault(); return; }
      const lista = c.querySelector('.rodape__links');
      if (reduzir || !lista || !lista.animate) return; // abre e fecha direto, como antes
      e.preventDefault();
      // ponto de partida: o que está na tela agora (também no meio de outra animação)
      const cs = getComputedStyle(lista);
      const de = { height: c.open ? lista.getBoundingClientRect().height + 'px' : '0px', paddingBottom: c.open ? cs.paddingBottom : '0px', opacity: c.open ? cs.opacity : '0' };
      const abrir = !c.open || c.classList.contains('fechando');
      if (c._anim) { c._anim.cancel(); c._anim = null; }
      lista.style.overflow = 'hidden';
      if (abrir) {
        c.classList.remove('fechando'); c.open = true; lista.inert = false;
        const ate = { height: lista.getBoundingClientRect().height + 'px', paddingBottom: getComputedStyle(lista).paddingBottom, opacity: '1' };
        const anim = lista.animate([de, ate], { duration: ABRIR, easing: CURVA });
        c._anim = anim;
        anim.onfinish = () => { if (c._anim === anim) { c._anim = null; lista.style.overflow = ''; } };
      } else {
        c.classList.add('fechando'); lista.inert = true; // fechando: os links já saem da ordem do teclado
        const anim = lista.animate([de, { height: '0px', paddingBottom: '0px', opacity: '0' }], { duration: FECHAR, easing: CURVA, fill: 'forwards' });
        c._anim = anim;
        anim.onfinish = () => {
          if (c._anim !== anim) return;
          c.open = false; c.classList.remove('fechando'); lista.inert = false; lista.style.overflow = '';
          anim.cancel(); c._anim = null;
        };
      }
    }));
  }

  /* ---------- manifesto: as palavras acendem ao rolar ---------- */
  document.querySelectorAll('[data-manifesto]').forEach((el) => {
    const palavras = el.textContent.trim().split(/\s+/);
    el.innerHTML = palavras.map((p) => `<span class="palavra">${p}</span>`).join(' ');
    const spans = [...el.querySelectorAll('.palavra')];
    if (reduzir || !('IntersectionObserver' in window)) { spans.forEach((s) => s.classList.add('vista')); return; }
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        spans.forEach((s, i) => setTimeout(() => s.classList.add('vista'), i * 70));
        io.disconnect();
      });
    }, { threshold: .4 });
    io.observe(el);
  });

  /* ---------- capa de pré-lançamento: abertura ----------
     0–1,3 s: o L sozinho e o nome LOMODE se formando no centro · 1,35–2,35 s: o logo cresce até a posição monumental ·
     2,05–2,85 s: a foto e a modelo aparecem por cima do logo · 2,8 s: nome da coleção e informações editoriais ·
     3,3 s: o convite fecha a sequência. Depois disso, a capa fica parada.
     Só quando o <head> marcou capa-abrindo (primeira visita da sessão, sem "reduzir movimento"). Qualquer toque, clique,
     tecla ou rolagem pula direto para a capa pronta — o formulário nunca fica preso atrás da animação. */
  (() => {
    const capa = document.querySelector('[data-capa]');
    if (!capa || !doc.classList.contains('capa-abrindo')) return;
    const marca = capa.querySelector('.capa__marca'), foto = capa.querySelector('.capa__foto img');
    const relogios = [], eventos = ['click', 'keydown', 'touchstart', 'wheel'];
    let fim = false;
    // pular = uma interação intencional: a capa inteira aparece de uma vez, sem transições,
    // sem rolar a página, sem mexer no foco e sem abrir o teclado
    const terminar = (pular) => {
      if (fim) return; fim = true;
      relogios.forEach(clearTimeout);
      if (pular === true) doc.classList.add('capa-instantanea');
      marca.style.transition = pular === true ? 'none' : ''; marca.style.transform = '';
      doc.classList.remove('capa-abrindo', 'capa-letras', 'capa-foto', 'capa-textos', 'capa-convite');
      eventos.forEach((t) => window.removeEventListener(t, pularAbertura, true));
      if (pular === true) requestAnimationFrame(() => requestAnimationFrame(() => { doc.classList.remove('capa-instantanea'); marca.style.transition = ''; }));
      try { sessionStorage.setItem('lomode-capa', '1'); } catch (e) {}
    };
    const pularAbertura = () => terminar(true);
    // o script chegou tarde (rede lenta): não começa uma abertura atrasada — mostra a capa pronta
    if (performance.now() > 2300) { terminar(true); return; }
    // começa com o logo no centro da tela, no tamanho da abertura do site
    const r = marca.getBoundingClientRect();
    const escala = Math.min(window.innerWidth * .64, 520) / r.width;
    const dy = window.innerHeight / 2 - (r.top + r.height / 2);
    marca.style.transition = 'none';
    marca.style.transform = `translateY(${dy}px) scale(${escala})`;
    void marca.offsetWidth;
    doc.classList.add('capa-letras');
    eventos.forEach((t) => window.addEventListener(t, pularAbertura, { capture: true, passive: true }));
    const pronta = foto && foto.decode ? foto.decode().catch(() => {}) : Promise.resolve();
    const nome = new Promise((ok) => relogios.push(setTimeout(ok, 1350)));      // o nome termina de se formar em 1,3 s
    const limite = new Promise((ok) => relogios.push(setTimeout(ok, 3000)));    // foto lenta não segura a capa
    Promise.race([Promise.all([pronta, nome]), limite]).then(() => {
      if (fim) return;
      marca.style.transition = 'transform 1s cubic-bezier(.65, 0, .35, 1)';
      marca.style.transform = '';
      relogios.push(setTimeout(() => doc.classList.add('capa-foto'), 700));
      relogios.push(setTimeout(() => doc.classList.add('capa-textos'), 1450));
      relogios.push(setTimeout(() => doc.classList.add('capa-convite'), 1950));
      relogios.push(setTimeout(() => terminar(false), 2600));
    });
  })();

  /* ---------- colagem do Instagram: no celular, a campanha vem primeiro na leitura e no teclado ----------
     No computador fica a ordem natural da composição (1 a 6). Só muda a posição no HTML: o lugar na grade vem da classe do espaço. */
  document.querySelectorAll('.insta__grade--colagem').forEach((grade) => {
    const campanha = grade.querySelector('.insta__item--2'), croquis = grade.querySelector('.insta__item--1');
    if (!campanha || !croquis) return;
    const ordenar = () => {
      if (celular()) grade.prepend(campanha); else croquis.after(campanha);
      // a descrição para leitor de tela acompanha a ordem ("foto 1 de 6", "publicação 1 de 6"…)
      [...grade.children].forEach((a, i) => { const r = a.getAttribute('aria-label'); if (r) a.setAttribute('aria-label', r.replace(/(foto|publicação) \d+ de/, `$1 ${i + 1} de`)); });
    };
    ordenar();
    window.matchMedia('(max-width: 749px)').addEventListener('change', ordenar);
  });

  /* ---------- elementos que surgem ao rolar ---------- */
  const surgir = document.querySelectorAll('.surge, .revelar');
  // se o JS chegou depois da garantia do CSS (3 s), tudo já está à vista: não esconde de novo
  if (performance.now() > 2900) surgir.forEach((el) => el.classList.add('visto'));
  doc.classList.add('surgir');
  // o teclado chegou num elemento que ainda não surgiu (ex.: foto na borda de baixo da tela): ele aparece na hora
  document.addEventListener('focusin', (e) => { const el = e.target.closest && e.target.closest('.surge, .revelar'); if (el) el.classList.add('visto'); });
  if ('IntersectionObserver' in window && !reduzir) {
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    surgir.forEach((el) => io.observe(el));
  } else surgir.forEach((el) => el.classList.add('visto'));

  /* ---------- Receba a próxima coleção: e-mail ou WhatsApp ---------- */
  document.querySelectorAll('[data-form-edicao]').forEach((bloco) => {
    const botoes = bloco.querySelectorAll('[data-opcao]');
    const forms = bloco.querySelectorAll('[data-canal]');
    botoes.forEach((b) => b.addEventListener('click', () => {
      botoes.forEach((x) => x.setAttribute('aria-pressed', x === b));
      forms.forEach((f) => { f.hidden = f.dataset.canal !== b.dataset.opcao; });
      const campo = bloco.querySelector(`[data-canal="${b.dataset.opcao}"] input:not([type=hidden])`);
      campo && campo.focus({ preventScroll: true });
    }));
    // depois do envio, mostra a carta do editor no canal que foi usado
    const enviado = [...forms].find((f) => f.querySelector('.carta-editor'));
    if (enviado) {
      botoes.forEach((x) => x.setAttribute('aria-pressed', x.dataset.opcao === enviado.dataset.canal));
      forms.forEach((f) => { f.hidden = f !== enviado; });
    }
    const zap = bloco.querySelector('[data-canal="whatsapp"]');
    if (zap && zap.querySelector('input[type=tel]')) {
      const numero = zap.querySelector('input[type=tel]');
      const corpo = zap.querySelector('[data-corpo]');
      const erro = zap.querySelector('[data-erro]');
      numero.addEventListener('input', () => {
        const d = numero.value.replace(/\D/g, '').slice(0, 11);
        numero.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`
          : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
        erro.hidden = true;
      });
      zap.addEventListener('submit', (ev) => {
        const d = numero.value.replace(/\D/g, '');
        if (d.length < 10) { ev.preventDefault(); erro.hidden = false; numero.focus(); return; }
        corpo.value = `Receba a próxima coleção — WhatsApp: ${numero.value}`;
      });
    }
  });

  /* ---------- convite da capa de pré-lançamento: e-mail ou WhatsApp ----------
     Valida antes de enviar, mostra "Enviando…", impede envio duplo e, no WhatsApp, manda o número completo
     no formato +55 DDD número (todos os dígitos preservados). */
  document.querySelectorAll('[data-form-convite]').forEach((bloco) => {
    const abas = bloco.querySelectorAll('[data-opcao]');
    const forms = bloco.querySelectorAll('[data-canal]');
    forms.forEach((f) => { f.noValidate = true; }); // a validação é a nossa, com mensagens em português
    const mostrar = (canal, focar) => {
      abas.forEach((x) => x.setAttribute('aria-pressed', x.dataset.opcao === canal));
      forms.forEach((f) => { f.hidden = f.dataset.canal !== canal; });
      const campo = bloco.querySelector(`[data-canal="${canal}"] .convite__campo`);
      if (focar && campo) campo.focus({ preventScroll: true });
    };
    abas.forEach((b) => b.addEventListener('click', () => mostrar(b.dataset.opcao, true)));
    // depois do envio (a página volta com a confirmação), mostra o canal usado e leva o foco à mensagem
    const enviado = [...forms].find((f) => f.querySelector('[data-convite-ok]'));
    if (enviado) {
      mostrar(enviado.dataset.canal, false);
      bloco.classList.add('convite--ok');
      const ok = enviado.querySelector('[data-convite-ok]');
      requestAnimationFrame(() => ok.focus({ preventScroll: false }));
    }
    const erroEm = (form, texto) => {
      const erro = form.querySelector('[data-erro]'), campo = form.querySelector('.convite__campo');
      erro.textContent = texto; erro.hidden = !texto;
      if (campo) campo.setAttribute('aria-invalid', texto ? 'true' : 'false');
      if (texto && campo) campo.focus();
    };
    const enviando = (form) => {
      if (form.dataset.enviando) return false;               // segundo clique/Enter: ignora
      form.dataset.enviando = '1';
      const botao = form.querySelector('.convite__botao');
      botao.setAttribute('aria-busy', 'true'); botao.disabled = true;
      botao.querySelector('.convite__botao-texto').textContent = 'Enviando…';
      // se a verificação anti-spam (hCaptcha) for fechada sem enviar, o botão volta a funcionar
      setTimeout(() => { if (form.isConnected && document.visibilityState === 'visible') { delete form.dataset.enviando; botao.disabled = false; botao.removeAttribute('aria-busy'); botao.querySelector('.convite__botao-texto').textContent = botao.dataset.rotulo; } }, 12000);
      return true;
    };
    // se a pessoa voltar pelo histórico, o botão volta ao normal
    window.addEventListener('pageshow', () => forms.forEach((f) => {
      delete f.dataset.enviando;
      const botao = f.querySelector('.convite__botao');
      if (botao) { botao.disabled = false; botao.removeAttribute('aria-busy'); botao.querySelector('.convite__botao-texto').textContent = botao.dataset.rotulo; }
    }));

    const email = bloco.querySelector('[data-canal="email"]');
    if (email && email.querySelector('.convite__campo')) {
      const campo = email.querySelector('.convite__campo');
      campo.addEventListener('input', () => erroEm(email, ''));
      email.addEventListener('submit', (ev) => {
        const v = campo.value.trim(); campo.value = v;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { ev.preventDefault(); erroEm(email, v ? 'Confira o e-mail: falta alguma parte (ex.: nome@email.com).' : 'Digite seu e-mail.'); return; }
        if (!enviando(email)) ev.preventDefault();
      });
    }

    const zap = bloco.querySelector('[data-canal="whatsapp"]');
    if (zap && zap.querySelector('[data-telefone]')) {
      const numero = zap.querySelector('[data-telefone]');
      const e164 = zap.querySelector('[data-e164]'), corpo = zap.querySelector('[data-corpo]');
      // só os dígitos brasileiros: tira um +55/55 inicial e um 0 de operadora; DDD (2) + número (8 ou 9)
      const digitos = (v) => {
        let d = v.replace(/\D/g, '');
        if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
        if (d.length > 11 && d.startsWith('0')) d = d.slice(1);
        return d.slice(0, 11);
      };
      const formatar = (d) => d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
      numero.addEventListener('input', () => { numero.value = formatar(digitos(numero.value)); erroEm(zap, ''); });
      zap.addEventListener('submit', (ev) => {
        const d = digitos(numero.value);
        const ddd = +d.slice(0, 2);
        const valido = (d.length === 11 && d[2] === '9') || d.length === 10;
        if (!d) { ev.preventDefault(); erroEm(zap, 'Digite seu WhatsApp com DDD.'); return; }
        if (!valido || ddd < 11) { ev.preventDefault(); erroEm(zap, 'Confira o número: DDD + 9 dígitos, ex.: (11) 91234-5678.'); return; }
        const completo = `+55${d}`;
        const legivel = `+55 ${d.slice(0, 2)} ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
        e164.value = completo;
        corpo.value = `Convite — WhatsApp: ${legivel} (${completo})`;
        if (!enviando(zap)) ev.preventDefault();
      });
    }
  });

  /* ---------- contagem da sacola ---------- */
  /* o número troca na vertical: o antigo sai para cima, o novo entra de baixo.
     O antigo fica escondido do leitor de tela; o texto do link é sempre "Sacola (n)" com o número novo.
     Adições seguidas: cada troca parte do número que está na tela e descarta a anterior. */
  const atualizarSacola = (quantidade) => {
    const novo = String(quantidade);
    document.querySelectorAll('[data-contagem-sacola]').forEach((c) => {
      const atual = c.dataset.valor != null ? c.dataset.valor : c.textContent.trim();
      if (atual === novo) return;
      c.dataset.valor = novo;
      if (reduzir) { c.textContent = novo; return; }
      const sai = document.createElement('span');
      sai.className = 'contagem__sai'; sai.setAttribute('aria-hidden', 'true'); sai.textContent = atual;
      const entra = document.createElement('span');
      entra.className = 'contagem__entra'; entra.textContent = novo;
      c.replaceChildren(entra, sai);
      sai.addEventListener('animationend', () => sai.remove(), { once: true });
    });
  };
  /* confirmação da sacola: fica aberta 20 s (o tempo para em quanto o mouse ou o foco estiver nela),
     fecha no ×, com Esc ou ao trocar a cor/tamanho. Não move o foco ao abrir; ao fechar pelo teclado,
     o foco volta para onde estava (o botão de adicionar). Erros aparecem sem as ações de compra. */
  const aviso = document.querySelector('[data-aviso-sacola]');
  let avisoTempo, avisoDentro = false, avisoOrigem = null;
  /* camada superior (popover) quando o navegador tem: fica por cima de tudo mesmo estando, na ordem do teclado,
     logo depois do botão de adicionar (dentro da coluna que acompanha a rolagem). Sem popover: hidden de sempre. */
  const comPopover = !!(aviso && typeof aviso.showPopover === 'function');
  if (comPopover) { aviso.setAttribute('popover', 'manual'); aviso.hidden = false; }
  const avisoAberto = () => !!aviso && (comPopover ? aviso.matches(':popover-open') : !aviso.hidden);
  const abrirCaixa = () => { if (comPopover) { if (!avisoAberto()) aviso.showPopover(); } else aviso.hidden = false; };
  const fecharCaixa = () => { if (comPopover) { if (avisoAberto()) aviso.hidePopover(); } else aviso.hidden = true; };
  const fecharAviso = () => {
    if (!avisoAberto()) return;
    const focoDentro = aviso.contains(document.activeElement);
    fecharCaixa();
    document.body.classList.remove('aviso-aberto');
    clearTimeout(avisoTempo);
    avisoDentro = false;
    if (focoDentro && avisoOrigem && document.contains(avisoOrigem)) avisoOrigem.focus({ preventScroll: true });
  };
  const agendarAviso = (ms) => {
    clearTimeout(avisoTempo);
    avisoTempo = setTimeout(() => (avisoDentro ? agendarAviso(4000) : fecharAviso()), ms);
  };
  const mostrarAviso = (texto, detalhe = '', sucesso = false, ancora = null) => {
    if (!aviso) return;
    avisoOrigem = document.activeElement;
    // na ordem do teclado, a confirmação vem logo depois do formulário da peça (na tela continua fixa no canto);
    // sem popover ela fica no fim da página, para nunca ficar por baixo de outra seção
    if (comPopover && ancora && ancora.nextElementSibling !== aviso) { fecharCaixa(); ancora.after(aviso); }
    aviso.classList.toggle('erro', !sucesso);
    aviso.querySelector('[data-aviso-peca]').textContent = detalhe;
    const t = aviso.querySelector('[data-aviso-texto]');
    t.textContent = '';
    abrirCaixa();
    document.body.classList.add('aviso-aberto');
    setTimeout(() => { t.textContent = texto; }, 60); // a região já visível anuncia a frase
    agendarAviso(sucesso ? 20000 : 7000);
  };
  if (aviso) {
    aviso.querySelector('[data-aviso-fechar]').addEventListener('click', fecharAviso);
    aviso.addEventListener('mouseenter', () => { avisoDentro = true; });
    aviso.addEventListener('mouseleave', () => { avisoDentro = aviso.contains(document.activeElement); });
    aviso.addEventListener('focusin', () => { avisoDentro = true; });
    aviso.addEventListener('focusout', (e) => { if (!aviso.contains(e.relatedTarget)) avisoDentro = aviso.matches(':hover'); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && avisoAberto() && !document.querySelector('dialog[open]')) fecharAviso();
    });
  }

  /* ---------- página da peça: tamanho, preço e adicionar ---------- */
  const moeda = (centavos) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: window.LOMODE_MOEDA || 'BRL' });
  document.querySelectorAll('[data-peca]').forEach((peca) => {
    const dados = peca.querySelector('[data-variantes]');
    if (!dados) return;
    const form = peca.querySelector('[data-form-peca]');
    if (!form) return;
    const variantes = JSON.parse(dados.textContent);
    const idInput = form.querySelector('input[name="id"]');
    const botoes = peca.querySelectorAll('[data-adicionar]');
    const preco = peca.querySelector('[data-preco]');
    const restantes = peca.querySelector('[data-restantes]');

    // grupos na ordem das opções da Shopify (a cor pode aparecer antes do tamanho na tela)
    const gruposEmOrdem = () => [...peca.querySelectorAll('[data-opcao-grupo]')]
      .sort((a, b) => (+a.dataset.posicao || 0) - (+b.dataset.posicao || 0));
    const selecionadas = () => gruposEmOrdem().map((g) => {
      const marcado = g.querySelector('input:checked');
      return marcado ? marcado.value : null;
    });
    const semOpcoes = !peca.querySelector('[data-opcao-grupo]');
    const atual = () => {
      // peça sem tamanhos/cores: só existe a variante padrão
      if (semOpcoes) return variantes.find((v) => v.available) || variantes[0] || null;
      const opcoes = selecionadas();
      if (opcoes.includes(null)) return null;
      return variantes.find((v) => v.options.every((o, i) => o === opcoes[i])) || null;
    };
    const marcarIndisponiveis = () => {
      // risca os tamanhos esgotados considerando as outras opções já escolhidas
      const grupos = gruposEmOrdem();
      const opcoes = selecionadas();
      grupos.forEach((g, gi) => {
        g.querySelectorAll('.tamanho').forEach((t) => {
          const valor = t.querySelector('input').value;
          const existe = variantes.some((v) => v.available && v.options[gi] === valor &&
            v.options.every((o, i) => i === gi || opcoes[i] === null || o === opcoes[i]));
          t.classList.toggle('indisponivel', !existe);
          // leitores de tela ouvem o estado junto com o nome (a opção continua selecionável para ver a cor/foto)
          const estado = t.querySelector('[data-opcao-estado]');
          if (estado) estado.textContent = existe ? '' : ', esgotado';
        });
      });
    };
    // cor escolhida sem nenhum tamanho em estoque: dá para ver a cor e a foto, mas não comprar
    const corEsgotada = () => {
      const grupos = gruposEmOrdem();
      const opcoes = selecionadas();
      return grupos.some((g, gi) => g.classList.contains('peca__opcao--cor') && opcoes[gi] !== null &&
        !variantes.some((v) => v.available && v.options[gi] === opcoes[gi]));
    };
    const atualizar = () => {
      marcarIndisponiveis();
      const v = atual();
      const semCor = !semOpcoes && corEsgotada();
      // nome da cor escolhida ao lado de "Cor", com o aviso quando ela está esgotada
      gruposEmOrdem().forEach((g) => {
        const rotulo = g.querySelector('[data-opcao-valor]');
        const marcado = g.querySelector('input:checked');
        if (rotulo) rotulo.textContent = marcado ? `: ${marcado.value}${semCor ? ' — esgotada' : ''}` : '';
      });
      botoes.forEach((b) => {
        b.classList.remove('adicionado');
        b.removeAttribute('aria-disabled');
        if (semCor) { b.disabled = true; b.textContent = 'Esgotado nesta cor'; }
        else if (!v) { b.disabled = true; b.textContent = b.dataset.textoEscolher; }
        else if (!v.available) { b.disabled = true; b.textContent = semOpcoes ? 'Esgotado' : 'Tamanho esgotado'; }
        else { b.disabled = false; b.textContent = b.dataset.textoAdicionar; }
      });
      if (semCor && restantes) restantes.textContent = 'Esgotado nesta cor';
      if (!v) return;
      idInput.value = v.id;
      if (preco) preco.innerHTML = (v.compare_at_price > v.price ? `<s>${moeda(v.compare_at_price)}</s>` : '') + moeda(v.price);
      if (restantes && v.inventory_management === 'shopify' && !semCor) {
        const onde = semOpcoes ? '' : ' neste tamanho';
        restantes.textContent = v.available ? `${v.inventory_quantity > 0 ? v.inventory_quantity : ''} ${v.inventory_quantity === 1 ? 'unidade' : 'unidades'}${onde}`.trim() : `Esgotado${onde}`;
      }
      if (semOpcoes) return;
      const url = new URL(window.location.href);
      url.searchParams.set('variant', v.id);
      window.history.replaceState({}, '', url);
    };
    peca.querySelectorAll('[data-opcao-grupo] input').forEach((i) => i.addEventListener('change', atualizar));
    atualizar();

    let enviando = false; // cliques repetidos durante o envio não geram adições duplicadas
    const adicionar = async (botao) => {
      const v = atual();
      if (!v || !v.available || enviando) return;
      enviando = true;
      // bloqueado sem "disabled": o botão continua com o foco (desabilitar jogaria o foco para o início da página)
      botoes.forEach((b) => { b.setAttribute('aria-disabled', 'true'); });
      try {
        const r = await fetch(`${window.Shopify && Shopify.routes ? Shopify.routes.root : '/'}cart/add.js`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items: [{ id: v.id, quantity: 1 }] })
        });
        const resposta = await r.json();
        if (!r.ok) throw new Error(resposta.description || 'Não foi possível adicionar.');
        const sacola = await fetch(`${window.Shopify && Shopify.routes ? Shopify.routes.root : '/'}cart.js`).then((x) => x.json());
        atualizarSacola(sacola.item_count);
        botoes.forEach((b) => { b.classList.add('adicionado'); b.textContent = 'Adicionado ✓'; });
        const escolhas = [...peca.querySelectorAll('[data-opcao-grupo] input:checked')].map((i) => i.value).join(', ');
        mostrarAviso('Peça adicionada à sacola.', `${peca.dataset.nome}${escolhas ? ` — ${escolhas}` : ''}`, true, form);
        setTimeout(() => { enviando = false; atualizar(); }, 2600);
      } catch (e) {
        enviando = false;
        mostrarAviso(e.message);
        atualizar();
      }
    };
    // trocar cor ou tamanho é seguir explorando: a confirmação anterior sai de cena
    peca.querySelectorAll('[data-opcao-grupo] input').forEach((i) => i.addEventListener('change', fecharAviso));
    form.addEventListener('submit', (ev) => { ev.preventDefault(); adicionar(); });
    const botaoCelular = peca.querySelector('.peca__barra-celular [data-adicionar]');
    botaoCelular && botaoCelular.addEventListener('click', () => adicionar());

    // barra fixa no celular aparece quando o botão principal sai da tela
    const barra = peca.querySelector('.peca__barra-celular');
    const principal = form.querySelector('[data-adicionar]');
    if (barra && principal && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => barra.classList.toggle('visivel', !e.isIntersecting && e.boundingClientRect.top < 0))
        .observe(principal);
    }
  });

  /* ---------- página da peça: galeria, ampliação e cor escolhida ---------- */
  document.querySelectorAll('[data-galeria]').forEach((galeria) => {
    const peca = galeria.closest('[data-peca]');
    const lista = galeria.querySelector('[data-galeria-lista]');
    const fotos = [...galeria.querySelectorAll('.galeria__foto[data-indice]')];
    const miniaturas = [...galeria.querySelectorAll('[data-miniatura]')];
    const contador = galeria.querySelector('[data-galeria-atual]');
    if (!fotos.length) return;
    const computador = () => window.matchMedia('(min-width: 990px)').matches;
    let atual = Math.max(0, fotos.findIndex((f) => f.classList.contains('ativa')));

    const marcar = (i) => {
      atual = i;
      fotos.forEach((f, k) => f.classList.toggle('ativa', k === i));
      miniaturas.forEach((m, k) => (k === i ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current')));
      if (contador) contador.textContent = i + 1;
      const m = miniaturas[i];
      if (m && computador()) m.scrollIntoView({ block: 'nearest' });
    };
    // computador: troca a foto principal; tablet e celular: rola a galeria até a foto
    const ir = (i) => {
      i = (i + fotos.length) % fotos.length;
      if (computador()) marcar(i);
      else lista.scrollTo({ left: fotos[i].offsetLeft - lista.offsetLeft - parseFloat(getComputedStyle(lista).paddingLeft), behavior: reduzir ? 'auto' : 'smooth' });
    };
    miniaturas.forEach((m, k) => m.addEventListener('click', () => ir(k)));
    galeria.querySelectorAll('[data-galeria-ir]').forEach((b) => b.addEventListener('click', () => ir(atual + Number(b.dataset.galeriaIr))));
    galeria.addEventListener('keydown', (e) => {
      if (!computador() || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.closest('input')) return;
      e.preventDefault(); ir(atual + (e.key === 'ArrowRight' ? 1 : -1));
    });
    // tablet e celular: o contador acompanha a foto encaixada no início da galeria
    let rolando, ajustando = false, alvo = 0, relogioTela;
    const posicao = (i) => fotos[i].offsetLeft - lista.offsetLeft - parseFloat(getComputedStyle(lista).paddingLeft);
    /* redimensionar ou girar o aparelho: a foto que estava à vista continua à vista e o contador não se perde.
       Durante o ajuste a rolagem não recalcula o contador; no fim, a galeria volta para a mesma foto, sem animação. */
    const reencaixar = () => {
      if (!ajustando) { ajustando = true; alvo = atual; }
      clearTimeout(relogioTela);
      relogioTela = setTimeout(() => {
        if (!computador()) lista.scrollTo({ left: posicao(alvo), behavior: 'auto' });
        marcar(alvo);
        requestAnimationFrame(() => { ajustando = false; });
      }, 160);
    };
    window.addEventListener('resize', reencaixar, { passive: true });
    window.addEventListener('orientationchange', reencaixar);
    lista.addEventListener('scroll', () => {
      if (computador() || ajustando) return;
      cancelAnimationFrame(rolando);
      rolando = requestAnimationFrame(() => {
        const passo = fotos.length > 1 ? fotos[1].offsetLeft - fotos[0].offsetLeft : 1;
        const fim = lista.scrollLeft + lista.clientWidth >= lista.scrollWidth - 2;
        marcar(fim ? fotos.length - 1 : Math.min(fotos.length - 1, Math.max(0, Math.round(lista.scrollLeft / passo))));
      });
    }, { passive: true });

    // a variante com foto própria (ex.: cor) mostra essa foto
    peca && peca.addEventListener('change', (e) => {
      if (!e.target.closest('[data-opcao-grupo]')) return;
      const grupo = e.target.closest('[data-opcao-grupo]');
      const dados = peca.querySelector('[data-variantes]');
      if (!dados) return;
      // com opção de cor, só a troca de cor muda a foto (escolher o tamanho não tira a cliente da foto que ela vê)
      if (peca.querySelector('.peca__opcao--cor') && !grupo.classList.contains('peca__opcao--cor')) return;
      const escolhidas = [...peca.querySelectorAll('[data-opcao-grupo]')]
        .sort((a, b) => (+a.dataset.posicao || 0) - (+b.dataset.posicao || 0))
        .map((g) => (g.querySelector('input:checked') || {}).value);
      const v = JSON.parse(dados.textContent).find((x) => x.options.every((o, i) => o === escolhidas[i] || escolhidas[i] === undefined));
      if (v && v.featured_media) {
        const k = fotos.findIndex((f) => f.dataset.foto === String(v.featured_media));
        if (k >= 0) ir(k);
      }
    });

    // ampliar: tela cheia na proporção original; um clique (ou toque) amplia para o tamanho real
    const zoom = peca && peca.querySelector('[data-zoom]');
    if (!zoom || typeof zoom.showModal !== 'function') return;
    const area = zoom.querySelector('[data-zoom-area]');
    const img = zoom.querySelector('[data-zoom-img]');
    const zAtual = zoom.querySelector('[data-zoom-atual]');
    let zi = 0;
    const mostrar = (i) => {
      zi = (i + fotos.length) % fotos.length;
      const b = fotos[zi].querySelector('[data-ampliar]');
      const pequena = fotos[zi].querySelector('img');
      area.classList.remove('ampliada');
      img.src = b.dataset.grande;
      img.alt = pequena ? pequena.alt : '';
      if (zAtual) zAtual.textContent = zi + 1;
    };
    fotos.forEach((f, k) => {
      const b = f.querySelector('[data-ampliar]');
      b && b.addEventListener('click', () => { mostrar(k); zoom.showModal(); });
    });
    zoom.querySelectorAll('[data-zoom-ir]').forEach((b) => b.addEventListener('click', () => mostrar(zi + Number(b.dataset.zoomIr))));
    area.addEventListener('click', (e) => {
      const r = img.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      const ampliando = !area.classList.contains('ampliada');
      area.classList.toggle('ampliada', ampliando);
      if (ampliando) requestAnimationFrame(() => {
        area.scrollLeft = Math.max(0, img.offsetWidth * fx - area.clientWidth / 2);
        area.scrollTop = Math.max(0, img.offsetHeight * fy - area.clientHeight / 2);
      });
    });
    zoom.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') mostrar(zi + 1);
      if (e.key === 'ArrowLeft') mostrar(zi - 1);
    });
    zoom.addEventListener('close', () => { area.classList.remove('ampliada'); if (computador()) marcar(zi); });
  });

  /* ---------- guia de medidas ---------- */
  document.querySelectorAll('[data-abre-janela]').forEach((b) => {
    const janela = document.getElementById(b.dataset.abreJanela);
    if (!janela) return;
    b.addEventListener('click', () => janela.showModal());
    janela.addEventListener('click', (ev) => { if (ev.target === janela) janela.close(); });
  });

  /* ---------- sacola: quantidade e remoção sem recarregar ----------
     Cada mudança vai para cart/change.js pedindo a própria seção já renderizada (Section Rendering API):
     a lista, os preços, o resumo e a barra do celular trocam juntos, com os números calculados pela Shopify.
     A quantidade nunca passa do estoque (max do campo; a Shopify também recusa). Se a rede falhar,
     o formulário envia do jeito tradicional (página recarrega) — a compra nunca trava. */
  const raizSacola = () => document.querySelector('[data-sacola]');
  if (raizSacola()) {
    const rota = window.Shopify && Shopify.routes ? Shopify.routes.root : '/';
    let fila = Promise.resolve();
    const anunciar = (t) => { const a = document.querySelector('[data-sacola-anuncio]'); if (a) { a.textContent = ''; setTimeout(() => { a.textContent = t; }, 50); } };

    const barraSacola = () => {
      const barra = document.querySelector('[data-sacola-barra]');
      const botao = document.querySelector('[data-finalizar]');
      if (!barra || !botao || !('IntersectionObserver' in window)) return;
      const obs = new IntersectionObserver(([e]) => {
        // a barra aparece só enquanto o resumo está abaixo da tela (nunca cobre o resumo nem o rodapé)
        barra.classList.toggle('visivel', !e.isIntersecting && e.boundingClientRect.top > 0);
      });
      obs.observe(botao);
      raizSacola()._obs = obs;
    };
    barraSacola();

    const mudar = (linha, quantidade, origem) => {
      fila = fila.then(async () => {
        const raiz = raizSacola();
        const secao = raiz.dataset.secao;
        const nome = (origem && origem.closest('.sacola__item')?.querySelector('.sacola__nome')?.textContent.trim()) || 'Peça';
        const foco = origem ? { linha, papel: origem.matches('[data-remover]') ? 'remover' : (origem.dataset.passo || 'input') } : null;
        raiz.classList.add('atualizando');
        try {
          const r = await fetch(`${rota}cart/change.js`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ line: linha, quantity: quantidade, sections: [secao], sections_url: window.location.pathname }),
          });
          const dados = await r.json();
          if (!r.ok) {
            // ex.: pediu mais do que o estoque — mostra o aviso na própria linha e volta ao número válido
            raiz.classList.remove('atualizando');
            const item = raiz.querySelector(`[data-linha="${linha}"]`);
            const aviso = item && item.querySelector('[data-aviso-linha]');
            const campo = item && item.querySelector('input');
            if (campo) campo.value = campo.defaultValue;
            if (aviso) aviso.textContent = 'Quantidade máxima disponível.';
            anunciar(dados.description || 'Quantidade máxima disponível.');
            return;
          }
          const html = dados.sections && dados.sections[secao];
          if (!html) { window.location.reload(); return; }
          const novo = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-sacola]');
          if (raiz._obs) raiz._obs.disconnect();
          raiz.replaceWith(novo);
          barraSacola();
          atualizarSacola(dados.item_count);
          if (quantidade === 0) anunciar(`${nome} removido da sacola.`);
          else anunciar(`Quantidade atualizada: ${quantidade}.`);
          // o foco volta para o mesmo controle (ou para o título, se a peça saiu da sacola)
          const item = novo.querySelector(`[data-linha="${foco ? foco.linha : 0}"]`);
          let alvo = null;
          if (item && foco) {
            if (foco.papel === 'remover') alvo = item.querySelector('[data-remover]');
            else if (foco.papel === 'input') alvo = item.querySelector('input');
            else alvo = item.querySelector(`[data-passo="${foco.papel}"]:not([disabled])`) || item.querySelector('input');
          }
          if (!alvo && foco) { alvo = novo.querySelector('h1'); if (alvo) alvo.setAttribute('tabindex', '-1'); }
          if (alvo) alvo.focus({ preventScroll: true });
        } catch (erro) {
          // sem rede ou resposta inesperada: envia o formulário do jeito tradicional
          const form = raiz.querySelector('[data-sacola-form]');
          const campo = raiz.querySelector(`[data-linha="${linha}"] input`);
          if (form && campo) { campo.value = quantidade; form.submit(); } else window.location.reload();
        }
      });
      return fila;
    };

    document.addEventListener('click', (e) => {
      const passo = e.target.closest('[data-sacola] [data-qtd] button');
      const remover = e.target.closest('[data-sacola] [data-remover]');
      if (passo) {
        const item = passo.closest('[data-linha]');
        const campo = item.querySelector('input');
        const max = campo.max ? Number(campo.max) : Infinity;
        const alvo = Math.min(max, Math.max(0, Number(campo.value) + Number(passo.dataset.passo)));
        if (alvo === Number(campo.value)) return;
        campo.value = alvo;
        mudar(Number(item.dataset.linha), alvo, passo);
      } else if (remover) {
        e.preventDefault();
        mudar(Number(remover.closest('[data-linha]').dataset.linha), 0, remover);
      }
    });
    // digitar a quantidade: vale ao sair do campo ou com Enter (Enter não envia para o checkout)
    document.addEventListener('change', (e) => {
      const campo = e.target.closest('[data-sacola] [data-qtd] input');
      if (!campo) return;
      const max = campo.max ? Number(campo.max) : Infinity;
      let alvo = Math.floor(Number(campo.value));
      if (!Number.isFinite(alvo) || alvo < 0) alvo = Number(campo.defaultValue);
      if (alvo > max) { alvo = max; const aviso = campo.closest('[data-linha]').querySelector('[data-aviso-linha]'); if (aviso) aviso.textContent = 'Quantidade máxima disponível.'; }
      campo.value = alvo;
      if (alvo !== Number(campo.defaultValue)) mudar(Number(campo.closest('[data-linha]').dataset.linha), alvo, campo);
    });
    document.addEventListener('keydown', (e) => {
      const campo = e.target.closest && e.target.closest('[data-sacola] [data-qtd] input');
      if (campo && e.key === 'Enter') { e.preventDefault(); campo.dispatchEvent(new Event('change', { bubbles: true })); }
    });
  }
})();
