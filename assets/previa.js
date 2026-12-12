/* Prévia estática da LOMODE (GitHub Pages): sem Shopify por trás.
   - "Adicionar à sacola" funciona de mentira (conta na sacola, sem compra);
   - formulários mostram um aviso em vez de enviar;
   - um selo discreto avisa que é uma prévia. */
(() => {
  const CHAVE = 'lomode-previa-sacola';
  const ler = () => { try { return parseInt(sessionStorage.getItem(CHAVE), 10) || 0; } catch (e) { return 0; } };
  const gravar = (n) => { try { sessionStorage.setItem(CHAVE, String(n)); } catch (e) {} };
  const json = (obj) => new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const original = window.fetch.bind(window);
  window.fetch = (url, opcoes) => {
    const u = String(url);
    if (/cart\/add\.js/.test(u)) { gravar(ler() + 1); return Promise.resolve(json({ items: [] })); }
    if (/cart\.js/.test(u)) return Promise.resolve(json({ item_count: ler(), items: [] }));
    if (/cart\/(change|update)\.js/.test(u)) return Promise.resolve(json({ item_count: ler(), items: [] }));
    return original(url, opcoes);
  };

  const aviso = (texto) => {
    let el = document.querySelector('.previa-aviso');
    if (!el) {
      el = document.createElement('div');
      el.className = 'previa-aviso';
      Object.assign(el.style, {
        position: 'fixed', left: '50%', bottom: '64px', transform: 'translateX(-50%)', zIndex: '200',
        background: '#1b1714', color: '#f7f4ef', padding: '12px 18px', borderRadius: '4px',
        font: '400 13px/1.4 Jost, Helvetica, Arial, sans-serif', maxWidth: '90vw', textAlign: 'center',
        opacity: '0', transition: 'opacity .3s', pointerEvents: 'none',
      });
      document.body.appendChild(el);
    }
    el.textContent = texto;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 3200);
  };

  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.closest('[data-form-edicao]') || /contact|account|cart|search/.test(f.getAttribute('action') || '') || f.matches('form')) {
      if (f.matches('[data-form-peca], .peca form, form[action*="cart/add"]')) return; // o tema já trata
      e.preventDefault();
      aviso('Esta é uma prévia do site. O cadastro funciona quando a loja estiver no ar.');
    }
  }, true);

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (/\/checkout|\/account|\/search|\/pages\/|\/policies\//.test(href)) {
      e.preventDefault();
      aviso('Esta é uma prévia do site. Essa página abre quando a loja estiver no ar.');
    }
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-contagem-sacola]').forEach((c) => { c.textContent = ler(); });
    const selo = document.createElement('div');
    selo.textContent = 'Prévia do site · compras desativadas';
    Object.assign(selo.style, {
      position: 'fixed', right: '14px', bottom: '14px', zIndex: '90', pointerEvents: 'none',
      background: 'rgba(27,23,20,.78)', color: '#f7f4ef', padding: '6px 10px', borderRadius: '3px',
      font: '500 10px/1 Jost, Helvetica, Arial, sans-serif', letterSpacing: '.14em', textTransform: 'uppercase',
    });
    document.body.appendChild(selo);
  });
})();
