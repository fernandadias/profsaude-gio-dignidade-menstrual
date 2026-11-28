/* Dignidade Menstrual · landing (esqueleto)

   Sem GSAP a página funciona inteira: o conteúdo nasce visível, sanfona é <details>,
   o caminho aparece desenhado. Com GSAP + ScrollTrigger + Lenis entra a camada de motion:

   - momento principal: a jornada ganha tinta conforme a leitura, cada parada vira um
     marco que acende quando a tinta chega, e no ciclo a faixa fecha a volta enquanto
     a roda gira até o lugar;
   - continuidade: fases da roda, sanfonas, sumário e âncoras com transição;
   - profundidade: ilustrações, território e a pilha do Programa.

   Com "reduzir movimento": sem rolagem suave e sem deslocamento; o caminho já vem
   desenhado e as trocas de estado viram fades curtos. */

(() => {
  const raiz = document.documentElement;
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const temMotion = !!(G && ST);
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animar = temMotion && !reduzido;
  const SAIDA = 'expo.out';
  const NS = 'http://www.w3.org/2000/svg';
  const consultaCelular = window.matchMedia('(max-width: 899px)');
  let celular = consultaCelular.matches;
  if (temMotion) G.registerPlugin(ST);

  // se a rede demorou e a trava de 1,5 s já mostrou a abertura, ela não some pra animar de novo
  const aberturaJaVisivel = !raiz.classList.contains('js-espera');
  const liberarAbertura = () => raiz.classList.remove('js-espera');
  if (!temMotion) liberarAbertura();

  /* ---------- 0. Rolagem suave e âncoras ---------- */
  let lenis = null;
  if (animar && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1 });
    lenis.on('scroll', ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
  const irPara = (alvo) => {
    if (lenis) lenis.scrollTo(alvo, { offset: -100, duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else alvo.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const alvo = document.getElementById(id.slice(1));
    if (!alvo) return;
    e.preventDefault();
    irPara(alvo);
    history.replaceState(null, '', id);
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
    alvo.focus({ preventScroll: true });
    if (alvo.matches('.referencias li')) {
      alvo.classList.add('is-alvo');
      setTimeout(() => alvo.classList.remove('is-alvo'), 2400);
    }
  });

  /* ---------- 1. Marcadores de ilustração ---------- */
  const marcadores = [...document.querySelectorAll('.ilu')];
  marcadores.forEach((el) => {
    const rotulo = document.createElement('span');
    rotulo.className = 'ilu__rotulo';
    rotulo.setAttribute('aria-hidden', 'true');
    const quando = el.dataset.quando || '';
    const origem = el.dataset.origem ? ` · ${el.dataset.origem}` : '';
    rotulo.innerHTML = `<b>${el.dataset.num}</b>${el.dataset.nome}<small><span class="medida"></span> · <span class="quando ${quando === 'depois' ? 'quando--depois' : ''}">${quando}</span>${origem}</small>`;
    el.appendChild(rotulo);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `Espaço reservado para ilustração: ${el.dataset.nome}`);
  });
  const atualizarMedidas = () => {
    marcadores.forEach((el) => {
      const alvo = el.querySelector('.medida');
      if (alvo) alvo.textContent = `${el.offsetWidth} × ${el.offsetHeight} px`;
    });
  };
  // a paleta é a do livro da Rede UNIDA (data-paleta="livro" no <html>)

  /* ---------- 1b. Gotas no clique ---------- */
  // cada clique com mouse solta duas ou três gotinhas da ponta da seta, que caem e somem.
  // Só no clique (nunca com o mouse parado: pingar sozinho lembraria vazamento), sem toque
  // e sem "reduzir movimento". A gota é a mesma do logo.
  if (!reduzido && window.matchMedia('(pointer: fine)').matches) {
    const GOTA = '<svg viewBox="0 0 12 21" aria-hidden="true"><path d="M6 1C6 1 1 9.8 1 14.6A5 5 0 0 0 11 14.6C11 9.8 6 1 6 1Z"/></svg>';
    let vivas = 0;
    document.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'touch' || ev.button !== 0 || vivas > 9) return;
      const n = 2 + Math.round(Math.random());
      for (let k = 0; k < n; k++) {
        const g = document.createElement('span');
        g.className = 'gota-clique';
        g.innerHTML = GOTA;
        const w = 7 + Math.random() * 4;
        g.style.width = `${w}px`;
        g.style.left = `${ev.clientX + 2 + (k - (n - 1) / 2) * 7}px`;
        g.style.top = `${ev.clientY + 4}px`;
        document.body.appendChild(g);
        vivas++;
        const desvio = (k - (n - 1) / 2) * 10 + (Math.random() - 0.5) * 8;
        const queda = 46 + Math.random() * 40;
        const a = g.animate([
          { transform: 'translate(-50%, -20%) scale(.4)', opacity: 0 },
          { transform: 'translate(-50%, 0) scale(1)', opacity: 1, offset: 0.18 },
          { transform: `translate(calc(-50% + ${desvio}px), ${queda}px) scale(.75)`, opacity: 0 },
        ], { duration: 820 + Math.random() * 260, delay: k * 70, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'both' });
        a.onfinish = () => { g.remove(); vivas--; };
      }
    });
  }

  /* ---------- 1c. Títulos que cabem ---------- */
  // a palavra mais longa de cada título nunca passa da largura disponível (no celular,
  // "interseccionalidades" não cabia). Mede na própria fonte, em caixa alta, e só encolhe quando precisa.
  const SEL_TITULOS = '.cartao__titulo, .secao__titulo, .programa__titulo, .rodape__titulo, .pilha__cartao h3, .pilha__resposta--grande';
  const medidor = document.createElement('canvas').getContext('2d');
  const ajustarTitulos = () => {
    document.querySelectorAll(SEL_TITULOS).forEach((t) => {
      t.style.fontSize = '';
      const cs = getComputedStyle(t);
      const tam = parseFloat(cs.fontSize);
      const cabe = t.clientWidth;
      if (!tam || !cabe) return;
      medidor.font = `${cs.fontWeight} ${tam}px ${cs.fontFamily}`;
      const ls = parseFloat(cs.letterSpacing) || 0;
      const caixaAlta = cs.textTransform === 'uppercase';
      const maior = Math.max(0, ...t.textContent.trim().split(/\s+/).map((p) => {
        const w = caixaAlta ? p.toLocaleUpperCase('pt-BR') : p;
        return medidor.measureText(w).width + ls * w.length;
      }));
      if (maior > cabe) t.style.fontSize = `${Math.floor(tam * (cabe / maior) * 0.97)}px`;
    });
  };
  ajustarTitulos();
  document.fonts?.ready.then(() => { ajustarTitulos(); window.ScrollTrigger?.refresh(); });

  /* ---------- 2. Roda do ciclo e fases ---------- */
  // a cor de cada fase vem da paleta (--fase-*, no CSS); "claro" = desenho claro sobre a fatia ativa
  const FASES = [
    { id: 'folicular', nome: 'Folicular' },
    { id: 'ovulacao', nome: 'Ovulação' },
    { id: 'lutea', nome: 'Lútea' },
    { id: 'menstruacao', nome: 'Menstruação', claro: true },
  ];
  // ilustração de cada fase (com textura, como as outras da página), centrada em 0,0 numa caixa
  // de ~46 na roda de 400. Contam o que acontece no corpo, na ordem do texto:
  //  folicular: o folículo amadurece (a bolsa com o óvulo dentro);
  //  ovulação: o óvulo liberado (com a coroa de células em volta);
  //  lútea: o endométrio fica espesso no útero, esperando um possível embrião;
  //  menstruação: a gota.
  const ICONES = {
    folicular: [44, 44.6],
    ovulacao: [44, 44.6],
    lutea: [50, 37.4],
    menstruacao: [32.5, 46],
  };
  const svgRoda = document.querySelector('.roda__svg');
  const nomeRoda = document.querySelector('.roda__nome');
  const corpoFases = document.querySelector('.fases__corpo');
  const ponto = (r, ang) => [200 + r * Math.cos(ang), 200 + r * Math.sin(ang)];
  const fatia = (a0, a1, rExt, rInt) => {
    const [x0, y0] = ponto(rExt, a0); const [x1, y1] = ponto(rExt, a1);
    const [x2, y2] = ponto(rInt, a1); const [x3, y3] = ponto(rInt, a0);
    return `M${x0} ${y0} A${rExt} ${rExt} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${rInt} ${rInt} 0 0 0 ${x3} ${y3} Z`;
  };
  if (svgRoda) {
    const folga = 0.03;
    FASES.forEach((f, i) => {
      const a0 = -Math.PI / 2 + i * (Math.PI / 2) + folga;
      const a1 = a0 + Math.PI / 2 - 2 * folga;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', fatia(a0, a1, 196, 122));
      p.style.setProperty('--cor', `var(--fase-${f.id})`);   // cor vem da paleta (CSS); o tom claro da inativa também
      p.setAttribute('class', 'roda__fatia');
      p.dataset.fase = f.id;
      svgRoda.appendChild(p);
      // no lugar do nome, um desenho por fase (o nome fica só no centro da roda)
      const [tx, ty] = ponto(159, (a0 + a1) / 2);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'roda__icone');
      g.dataset.fase = f.id;
      if (f.claro) g.dataset.claro = '';
      const [w, h] = ICONES[f.id];
      g.innerHTML = `<g transform="translate(${tx} ${ty}) scale(1.35)"><g class="roda__desenho"><image href="imagens/ciclo/${f.id}.webp" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/></g></g>`;
      svgRoda.appendChild(g);
    });
  }

  const abas = [...document.querySelectorAll('.fases [role="tab"]')];
  // os quatro painéis dividem a mesma célula do grid: o corpo fica com a altura do maior
  // e trocar de fase não mexe em nada ao redor (nem na roda, nem no caminho)
  if (corpoFases) {
    corpoFases.classList.add('fases__corpo--empilhado');
    corpoFases.querySelectorAll('.fase').forEach((p) => p.removeAttribute('hidden'));
  }
  const selecionarFase = (id, { focar = false, transicao = true } = {}) => {
    let painel = null;
    abas.forEach((aba) => {
      const ativa = aba.dataset.fase === id;
      aba.setAttribute('aria-selected', String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
      const p = document.getElementById(aba.getAttribute('aria-controls'));
      p.classList.toggle('is-oculta', !ativa);
      if (ativa) painel = p;
      if (ativa && focar) aba.focus();
    });
    document.querySelectorAll('.roda__fatia').forEach((p) => {
      p.classList.toggle('is-ativa', p.dataset.fase === id);
      p.classList.toggle('is-inativa', p.dataset.fase !== id);
    });
    document.querySelectorAll('.roda__icone').forEach((g) => {
      const ativa = g.dataset.fase === id;
      g.classList.toggle('is-ativa', ativa);
      g.classList.toggle('is-inativa', !ativa);
      g.classList.toggle('is-claro', ativa && g.hasAttribute('data-claro'));
      // o desenho da fase escolhida dá um pulinho (a classe reinicia a animação do CSS)
      const d = g.querySelector('.roda__desenho');
      d.classList.remove('is-pulo');
      if (ativa && transicao) { void d.getBBox(); d.classList.add('is-pulo'); }
    });
    const fase = FASES.find((f) => f.id === id);
    if (nomeRoda && fase) nomeRoda.textContent = fase.nome;

    if (!temMotion || !transicao || !painel) return;
    // cliques rápidos: mata o que estiver em curso e esconde os outros com autoAlpha,
    // porque o GSAP deixa visibility inline e isso venceria a classe .is-oculta
    const outros = [...corpoFases.querySelectorAll('.fase')].filter((p) => p !== painel);
    G.killTweensOf(outros);
    G.set(outros, { autoAlpha: 0, clearProps: 'filter,transform' });
    G.fromTo(painel,
      { autoAlpha: 0, y: animar ? 10 : 0, filter: animar ? 'blur(6px)' : 'blur(0px)' },
      { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: animar ? 0.5 : 0.2, ease: SAIDA, overwrite: true, clearProps: 'filter,transform' });
    if (nomeRoda) {
      G.fromTo(nomeRoda, { autoAlpha: 0, yPercent: animar ? 45 : 0 }, { autoAlpha: 1, yPercent: 0, duration: animar ? 0.45 : 0.2, ease: SAIDA, overwrite: true });
    }
  };
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => selecionarFase(aba.dataset.fase));
    aba.addEventListener('keydown', (e) => {
      const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!passo) return;
      e.preventDefault();
      selecionarFase(abas[(i + passo + abas.length) % abas.length].dataset.fase, { focar: true });
    });
  });
  svgRoda?.addEventListener('click', (e) => {
    const p = e.target.closest('.roda__fatia');
    if (p) selecionarFase(p.dataset.fase);
  });
  selecionarFase('folicular', { transicao: false });

  /* ---------- 3. Sanfonas que abrem de verdade ---------- */
  document.querySelectorAll('.sanfonas details').forEach((d) => {
    const resumo = d.querySelector('summary');
    const corpo = document.createElement('div');
    corpo.className = 'sanfona__corpo';
    [...d.children].filter((c) => c !== resumo).forEach((c) => corpo.appendChild(c));
    d.appendChild(corpo);
    d.addEventListener('toggle', remontar);
    if (!temMotion) return;   // sem GSAP fica o comportamento nativo
    resumo.addEventListener('click', (e) => {
      e.preventDefault();
      const abrindo = !d.open || d.classList.contains('is-fechando');
      G.killTweensOf(corpo);
      // o caminho acompanha a altura quadro a quadro (versão leve) e se refaz inteiro no fim
      if (!animar) {
        // movimento reduzido: a altura muda na hora, só o texto ganha um fade curto
        d.classList.remove('is-fechando');
        if (abrindo) { d.open = true; G.fromTo(corpo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'none' }); }
        else { d.open = false; G.set(corpo, { clearProps: 'opacity,visibility' }); }
        caminhoAcompanha();
        remontar();
        return;
      }
      if (abrindo) {
        d.classList.remove('is-fechando');
        d.open = true;
        G.fromTo(corpo, { height: 0, autoAlpha: 0 },
          { height: 'auto', autoAlpha: 1, duration: 0.5, ease: SAIDA, clearProps: 'height', onUpdate: caminhoAcompanha, onComplete: remontar });
      } else {
        d.classList.add('is-fechando');
        G.to(corpo, {
          height: 0, autoAlpha: 0, duration: 0.32, ease: 'power3.inOut', onUpdate: caminhoAcompanha,
          onComplete: () => { d.open = false; d.classList.remove('is-fechando'); G.set(corpo, { clearProps: 'height,opacity,visibility' }); remontar(); },
        });
      }
    });
  });

  /* ---------- 4. O caminho ---------- */
  const caminho = document.querySelector('.caminho');
  const svg = document.querySelector('.caminho__svg');
  const linha = document.querySelector('.caminho__linha');
  const anel = document.querySelector('.caminho__anel');
  const grupoMarcos = document.querySelector('.caminho__marcos');
  const paradas = [...document.querySelectorAll('.parada')];
  let amostras = [];       // {c, y, yMax}: casa a rolagem com o comprimento desenhado
  let total = 0;
  let laco = null;         // {cx, cy, r, comprimento}
  let marcos = [];
  const tinta = { c: 0, a: 0 };
  let ultimaTinta = { c: -1, a: -1 };

  // posição pelo layout, sem contar transformações (o parallax não desloca o caminho)
  const posRel = (el, ate) => {
    let x = 0; let y = 0; let n = el;
    while (n && n !== ate) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };

  const montarCaminho = (rapido = false) => {
    if (!caminho) return;
    celular = consultaCelular.matches;
    if (celular) { total = 0; return; }
    const W = caminho.clientWidth;
    const H = caminho.offsetHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const espessura = Math.max(90, Math.min(150, W * 0.095));
    linha.setAttribute('stroke-width', espessura);
    anel.setAttribute('stroke-width', espessura);

    // a linha nasce embaixo do "Começar a jornada" (ou no meio, se o botão não estiver lá),
    // dentro da área desenhada: a ponta redonda e o marco 1 aparecem inteiros
    const cta = document.querySelector('.intro__acoes .botao');
    const caixa = caminho.getBoundingClientRect();
    let x0 = W / 2;
    if (cta) { const b = cta.getBoundingClientRect(); x0 = Math.min(W - espessura, Math.max(espessura, b.left + b.width / 2 - caixa.left)); }
    const inicio = { x: x0, y: espessura / 2 + 18 };
    const pontos = [inicio];
    paradas.forEach((p) => {
      const a = p.querySelector('[data-ancora]');
      const r = posRel(a, caminho);
      const fx = a.dataset.ancoraX ? parseFloat(a.dataset.ancoraX) : 0.5;
      const roda = a.hasAttribute('data-laco') ? a.querySelector('.roda') : null;
      // coluna que acompanha a leitura (lado--fixa): o caminho mira o meio da ilustração no lugar
      // de partida, não o meio da coluna esticada
      const fixa = a.dataset.ancoraAltura ? a.querySelector(a.dataset.ancoraAltura) : null;
      const yAncora = fixa ? r.y + fixa.offsetHeight / 2 : r.y + r.h / 2;   // sem offsetTop: ele muda quando a peça está presa
      pontos.push({ x: r.x + r.w * fx, y: yAncora, laco: roda ? roda.offsetWidth / 2 + espessura * 0.25 : 0 });
    });
    pontos.push({ x: W / 2, y: H + 320 });   // segue por trás dos morros do território

    let d = `M${pontos[0].x} ${pontos[0].y}`;
    laco = null;
    for (let i = 1; i < pontos.length; i++) {
      const A = pontos[i - 1];
      const B = pontos[i];
      if (B.laco) {
        // chega no topo da roda na horizontal, contorna pelo lado de fora e sai por baixo
        const R = B.laco;
        const vemDaDireita = A.x >= B.x;
        const topo = { x: B.x, y: B.y - R };
        const base = { x: B.x, y: B.y + R };
        const dy = topo.y - A.y;
        d += ` C${A.x} ${A.y + dy * 0.6}, ${topo.x + (A.x - topo.x) * 0.6} ${topo.y}, ${topo.x} ${topo.y}`;
        d += ` A${R} ${R} 0 0 ${vemDaDireita ? 0 : 1} ${base.x} ${base.y}`;
        laco = { cx: B.x, cy: B.y, r: R };
        B.saida = base;
        continue;
      }
      const origem = A.saida || A;
      const dy = B.y - origem.y;
      if (A.saida) d += ` C${origem.x + (B.x - origem.x) * 0.6} ${origem.y}, ${B.x} ${B.y - dy * 0.6}, ${B.x} ${B.y}`;
      else d += ` C${origem.x} ${origem.y + dy * 0.55}, ${B.x} ${B.y - dy * 0.55}, ${B.x} ${B.y}`;
    }
    linha.setAttribute('d', d);

    if (laco) {
      anel.setAttribute('cx', laco.cx); anel.setAttribute('cy', laco.cy); anel.setAttribute('r', laco.r);
      laco.comprimento = 2 * Math.PI * laco.r;
      anel.style.strokeDasharray = laco.comprimento;
      anel.style.display = '';
    } else {
      anel.style.display = 'none';
    }

    total = linha.getTotalLength();
    linha.style.strokeDasharray = total;
    amostras = [];
    let yMax = -Infinity;
    const passos = rapido ? 160 : 500;
    for (let k = 0; k <= passos; k++) {
      const c = (total * k) / passos;
      const y = linha.getPointAtLength(c).y;
      yMax = Math.max(yMax, y);
      amostras.push({ c, y, yMax });
    }

    // um marco por parada, no vão logo antes do card, em cima da faixa.
    // Criados uma vez; remontar só reposiciona, sem reiniciar o estado aceso.
    if (!marcos.length) {
      marcos = paradas.map((p, i) => {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'marco');
        g.innerHTML = `<circle class="marco__aro" r="24"></circle><circle class="marco__miolo" r="24"></circle><text text-anchor="middle" dy="0.36em">${i + 1}</text>`;
        grupoMarcos.appendChild(g);
        return { g, miolo: g.querySelector('.marco__miolo'), c: 0, on: false };
      });
    }
    marcos.forEach((m, i) => {
      if (i === 0) {
        // o primeiro marco é o começo da linha: acende assim que a tinta sai do lugar
        m.c = 0.5;
        if (temMotion) G.set(m.g, { x: inicio.x, y: inicio.y, transformOrigin: '50% 50%' });
        else m.g.setAttribute('transform', `translate(${inicio.x} ${inicio.y})`);
        return;
      }
      const alvoY = posRel(paradas[i], caminho).y - 100;
      // refina por bisseção entre duas amostras: a posição não depende da densidade da amostragem
      const k = amostras.findIndex((a) => a.y >= alvoY);
      let c = (amostras[k] || amostras[amostras.length - 1]).c;
      if (k > 0) {
        let lo = amostras[k - 1].c; let hi = amostras[k].c;
        for (let it = 0; it < 10; it++) { const meio = (lo + hi) / 2; if (linha.getPointAtLength(meio).y >= alvoY) hi = meio; else lo = meio; }
        c = hi;
      }
      const pt = linha.getPointAtLength(c);
      m.c = c;
      if (temMotion) G.set(m.g, { x: pt.x, y: pt.y, transformOrigin: '50% 50%' });
      else m.g.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
    });
    ultimaTinta = { c: -1, a: -1 };
    aplicarTinta();
  };

  const aplicarTinta = () => {
    if (!total || celular) return;
    if (tinta.c === ultimaTinta.c && tinta.a === ultimaTinta.a) return;
    ultimaTinta = { c: tinta.c, a: tinta.a };
    linha.style.strokeDashoffset = Math.max(0, total - tinta.c);
    if (laco) anel.style.strokeDashoffset = laco.comprimento * (1 - tinta.a);
    if (svgRoda && animar) svgRoda.style.transform = `rotate(${-70 * (1 - tinta.a)}deg)`;
    marcos.forEach((m) => {
      const on = tinta.c >= m.c;
      if (on === m.on) return;
      m.on = on;
      m.g.classList.toggle('is-ativo', on);
      // o aro não muda de tamanho: só o miolo cresce ao acender (e recolhe ao apagar)
      // anima o raio (atributo), não uma escala: em SVG a escala do GSAP desloca o miolo do centro
      if (animar && on) G.fromTo(m.miolo, { attr: { r: 7 }, opacity: 0 }, { attr: { r: 24 }, opacity: 1, duration: 0.55, ease: SAIDA, overwrite: true });
      else if (animar) G.to(m.miolo, { attr: { r: 7 }, opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: true });
    });
  };
  const empurrarC = animar ? G.quickTo(tinta, 'c', { duration: 0.6, ease: 'power3.out' }) : null;
  const empurrarA = animar ? G.quickTo(tinta, 'a', { duration: 0.6, ease: 'power3.out' }) : null;
  if (animar) G.ticker.add(aplicarTinta);

  // durante a sanfona: refaz o desenho no máximo uma vez por quadro, sem refresh do ScrollTrigger
  let quadroAcompanha = 0;
  function caminhoAcompanha() {
    if (quadroAcompanha || celular) return;
    quadroAcompanha = requestAnimationFrame(() => { quadroAcompanha = 0; montarCaminho(true); mirarTinta(); });
  }

  const paradaCiclo = document.getElementById('p-ciclo');
  const mirarTinta = () => {
    if (!total || celular) return;
    if (!animar) { tinta.c = total; tinta.a = 1; aplicarTinta(); return; }
    const alvo = window.innerHeight * 0.72 - caminho.getBoundingClientRect().top;   // a ponta acompanha ~72% da tela
    let feito = 0;
    for (const s of amostras) { if (s.yMax <= alvo) feito = s.c; else break; }
    // o anel fecha e a roda assenta quando o card chega na posição de leitura
    // (topo a 140 px, onde a âncora do sumário deixa), em qualquer altura de tela
    let p = 0;
    if (laco && paradaCiclo) {
      const inicio = window.innerHeight * 0.85;
      p = Math.min(1, Math.max(0, (inicio - paradaCiclo.getBoundingClientRect().top) / (inicio - 140)));
    }
    empurrarC(feito);
    empurrarA(p);
  };

  /* ---------- 5. Menu: sumário e "parada N de 10" ---------- */
  const botaoSumario = document.querySelector('.menu__sumario');
  const sumario = document.getElementById('sumario');
  const fundoSumario = sumario?.querySelector('.sumario__fundo');
  const itensSumario = sumario ? [...sumario.querySelectorAll('li')] : [];
  // a superfície (com a sombra) cresce a partir do botão; os itens entram em sequência.
  // Nada é recortado, então a sombra acompanha do começo ao fim.
  const abrirSumario = () => {
    sumario.hidden = false;
    botaoSumario.setAttribute('aria-expanded', 'true');
    if (!temMotion) return;
    G.killTweensOf([sumario, fundoSumario, ...itensSumario]);
    if (animar) {
      G.fromTo(fundoSumario, { scaleY: 0.04 }, { scaleY: 1, duration: 0.5, ease: SAIDA, clearProps: 'transform' });
      G.fromTo(itensSumario, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: SAIDA, stagger: 0.018, delay: 0.06 });
    } else {
      G.fromTo(sumario, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
    }
  };
  const fecharSumario = (devolverFoco = false) => {
    if (sumario.hidden) return;
    botaoSumario.setAttribute('aria-expanded', 'false');
    const fim = () => { sumario.hidden = true; if (temMotion) G.set([sumario, fundoSumario, ...itensSumario], { clearProps: 'transform,opacity,visibility' }); };
    if (animar) {
      G.killTweensOf([fundoSumario, ...itensSumario]);
      G.to(itensSumario, { autoAlpha: 0, duration: 0.12, ease: 'power1.in' });
      G.to(fundoSumario, { scaleY: 0.04, duration: 0.24, ease: 'power2.in', onComplete: fim });
    } else fim();
    if (devolverFoco) botaoSumario.focus();
  };
  botaoSumario?.addEventListener('click', () => (sumario.hidden ? abrirSumario() : fecharSumario()));
  sumario?.addEventListener('click', (e) => { if (e.target.closest('a')) fecharSumario(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharSumario(true); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) fecharSumario(); });

  const progresso = document.querySelector('.menu__progresso');
  let paradaAtual = null;
  const atualizarProgresso = () => {
    const meio = window.innerHeight * 0.45;
    const atual = paradas.find((p) => { const r = p.getBoundingClientRect(); return r.top <= meio && r.bottom >= meio; });
    const n = atual ? atual.dataset.parada : null;
    if (n === paradaAtual) return;
    paradaAtual = n;
    if (!n) { progresso.hidden = true; return; }
    progresso.hidden = false;
    progresso.innerHTML = `Parada <b>${n}</b> de 10`;
    if (animar) G.fromTo(progresso.querySelector('b'), { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.35, ease: SAIDA });
  };

  /* ---------- 6. Abertura ---------- */
  // título, subtítulo, listras e o grupo entram por CSS (não dependem do GSAP chegar pela rede).
  // Aqui só pausa o loop dos personagens e do padrão quando a abertura sai da tela.
  const abertura = document.querySelector('.abertura');
  if (abertura && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => abertura.classList.toggle('is-fora', !e.isIntersecting)).observe(abertura);
  }

  // setas da régua: saem da palavra (fora do card) e entram até o meio de cada período.
  // Calculadas a partir das posições reais, porque a palavra muda de lugar com a margem da tela.
  const notasRegua = [...document.querySelectorAll('.regua__nota')];
  const desenharSetas = () => {
    notasRegua.forEach((nota) => {
      const caixa = nota.getBoundingClientRect();
      const palavra = nota.querySelector('.regua__escrita').getBoundingClientRect();
      const esquerda = nota.classList.contains('regua__nota--curto');
      const fim = { x: caixa.width * parseFloat(nota.dataset.alvo), y: caixa.height + 3 };
      const p = { l: palavra.left - caixa.left, r: palavra.right - caixa.left, t: palavra.top - caixa.top, b: palavra.bottom - caixa.top };
      // começa logo depois da ponta da palavra que fica do lado do alvo
      let ini = { x: esquerda ? p.r + 5 : p.l - 5, y: p.t + (p.b - p.t) * 0.58 };
      let c1; let c2;
      const sentido = esquerda ? 1 : -1;
      if ((fim.x - ini.x) * sentido > 26) {
        c1 = { x: ini.x + (fim.x - ini.x) * 0.62, y: ini.y - 4 };
        c2 = { x: fim.x, y: fim.y - (fim.y - ini.y) * 0.75 };
      } else {
        // alvo embaixo da palavra (celular): a seta sai de baixo dela
        ini = { x: Math.min(Math.max(fim.x + sentido * 14, p.l + 8), p.r - 8), y: p.b + 2 };
        c1 = { x: ini.x, y: ini.y + 8 };
        c2 = { x: fim.x + sentido * 4, y: fim.y - 9 };
      }
      const f = (n) => n.toFixed(1);
      nota.querySelector('.regua__haste').setAttribute('d', `M${f(ini.x)} ${f(ini.y)}C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(fim.x)} ${f(fim.y)}`);
      // ponta: duas pernas a ±28° da direção em que a seta chega
      const dx = fim.x - c2.x; const dy = fim.y - c2.y; const n = Math.hypot(dx, dy) || 1;
      const bx = -dx / n; const by = -dy / n; const L = 9; const a = 28 * Math.PI / 180;
      const perna = (s) => ({ x: fim.x + L * (bx * Math.cos(s * a) - by * Math.sin(s * a)), y: fim.y + L * (bx * Math.sin(s * a) + by * Math.cos(s * a)) });
      const e1 = perna(1); const e2 = perna(-1);
      nota.querySelector('.regua__ponta').setAttribute('d', `M${f(fim.x)} ${f(fim.y)}L${f(e1.x)} ${f(e1.y)}M${f(fim.x)} ${f(fim.y)}L${f(e2.x)} ${f(e2.y)}`);
    });
  };
  if (notasRegua.length) {
    desenharSetas();
    (document.fonts?.ready || Promise.resolve()).then(desenharSetas);
    window.addEventListener('resize', desenharSetas);
  }

  // marca-texto no texto corrido: passa quando o parágrafo já apareceu
  const marcas = [...document.querySelectorAll('.marca--texto')];
  if (marcas.length && 'IntersectionObserver' in window && !reduzido) {
    const ioMarca = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-marcada'); ioMarca.unobserve(e.target);
    }), { rootMargin: '0px 0px -28% 0px' });
    marcas.forEach((m) => ioMarca.observe(m));
  } else marcas.forEach((m) => m.classList.add('is-marcada'));

  // território vivo: plantas no vento, pássaros de vez em quando e a bandeira (só com movimento liberado)
  const chegada = document.querySelector('.chegada');
  if (chegada && !reduzido) {
    // plantas: cada plano vira N faixas com a mesma imagem de fundo, cada uma inclinando com um atraso
    const faixasVento = [];
    document.querySelectorAll('img[data-vento]').forEach((img) => {
      const n = parseInt(img.dataset.vento, 10);
      const caixa = document.createElement('div');
      caixa.className = img.className + ' vento';
      caixa.dataset.camada = img.dataset.camada;
      caixa.setAttribute('style', img.getAttribute('style') || '');
      img.removeAttribute('data-camada'); img.className = 'vento__ref';
      img.replaceWith(caixa); caixa.appendChild(img);
      const t = parseFloat(getComputedStyle(caixa).getPropertyValue('--vento-t')) || 5;
      for (let i = 0; i < n; i++) {
        const f = document.createElement('span');
        f.className = 'vento__faixa';
        f.style.setProperty('--atraso', `${(-i * t * 0.7 / n).toFixed(3)}s`);
        caixa.appendChild(f);
        faixasVento.push({ f, i, n, caixa, img });
      }
    });
    const medirVento = () => faixasVento.forEach(({ f, i, n, caixa, img }) => {
      const W = caixa.clientWidth; const w = W / n; const sobra = 3;
      const esq = Math.max(0, i * w - sobra);
      f.style.left = `${esq}px`;
      f.style.width = `${Math.min(W - esq, w + 2 * sobra)}px`;
      f.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      f.style.backgroundSize = `${W}px 100%`;
      f.style.backgroundPosition = `${-esq}px 0`;
    });
    faixasVento.forEach(({ img }) => img.addEventListener('load', medirVento));
    medirVento();
    window.addEventListener('resize', medirVento);

    // pássaros: o primeiro voo logo que a seção aparece; depois, de 30 a 55 s, alternando os bandos
    const bandos = [...chegada.querySelectorAll('.bando')];
    let proximo = 0; let visivel = false; let espera = null;
    const voar = () => {
      espera = null;
      if (!visivel) return;
      const b = bandos[proximo % bandos.length]; proximo++;
      b.classList.remove('is-voando'); void b.offsetWidth; b.classList.add('is-voando');
      espera = setTimeout(voar, 30000 + Math.random() * 25000);
    };
    bandos.forEach((b) => b.addEventListener('animationend', (e) => { if (e.target === b) b.classList.remove('is-voando'); }));

    // porta da UBS: abre, uma pessoa da equipe passa atrás do balcão, fecha; cada vez passa a próxima
    const porta = chegada.querySelector('.porta');
    const passantes = porta ? [...porta.querySelectorAll('.passante')] : [];
    let vez = 0; let portaEspera = null;
    const abrirPorta = () => {
      portaEspera = null;
      if (!visivel || !passantes.length) return;
      const p = passantes[vez % passantes.length]; vez++;
      porta.classList.add('is-aberta');
      setTimeout(() => p.classList.add('is-passando'), 650);
      p.addEventListener('animationend', function fim(e) {
        if (e.target !== p) return;
        p.removeEventListener('animationend', fim);
        p.classList.remove('is-passando');
        porta.classList.remove('is-aberta');
        portaEspera = setTimeout(abrirPorta, 5000 + Math.random() * 7000);
      });
    };

    chegada.classList.add('is-viva');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        visivel = e.isIntersecting;
        chegada.classList.toggle('is-fora', !visivel);
        if (visivel && !espera) espera = setTimeout(voar, proximo ? 8000 : 1400);
        if (visivel && !portaEspera && !porta?.classList.contains('is-aberta')) portaEspera = setTimeout(abrirPorta, vez ? 3000 : 2200);
      }).observe(chegada);
    }
  }

  // cena da parada 3: os selos esperam a cena entrar na tela; fora dela, o loop pausa
  const cenas = [...document.querySelectorAll('.cena-atencao')];
  if (cenas.length && 'IntersectionObserver' in window && !reduzido) {
    cenas.forEach((c) => c.classList.add('is-espera'));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visivel'); e.target.classList.remove('is-espera'); }
      e.target.classList.toggle('is-fora', !e.isIntersecting);
    }), { rootMargin: '0px 0px -15% 0px' });
    cenas.forEach((c) => io.observe(c));
  } else cenas.forEach((c) => c.classList.add('is-visivel'));

  // ilustrações de apoio: cada uma fica presa à sua parada (a altura do caminho muda com a sanfona)
  const caminhoSecao = document.querySelector('.caminho');
  const pecasApoio = [...document.querySelectorAll('.apoio__peca[data-ancora]')];
  const posicionarApoio = () => {
    if (!caminhoSecao) return;
    const base = caminhoSecao.getBoundingClientRect().top;
    pecasApoio.forEach((el) => {
      const a = document.getElementById(el.dataset.ancora);
      if (!a) return;
      const dy = parseFloat(getComputedStyle(el).getPropertyValue('--dy')) || 0;
      el.style.top = `${Math.round(a.getBoundingClientRect().top - base + dy)}px`;
    });
  };
  posicionarApoio();
  window.addEventListener('load', posicionarApoio);
  if (window.ScrollTrigger) ScrollTrigger.addEventListener('refreshInit', posicionarApoio);
  else window.addEventListener('resize', posicionarApoio);

  /* ---------- 7. Profundidade ---------- */
  if (animar) {
    const mm = G.matchMedia();
    mm.add('(min-width: 900px)', () => {
      // apoio: o fundo anda menos que a página (fica para trás); a frente anda mais (passa por cima).
      // giro e espelho vão explícitos para o GSAP: deixados no CSS (rotate/scale), ele junta tudo numa
      // matriz e um espelho horizontal com giro volta como espelho vertical (a gota ficava de ponta para baixo)
      const pose = (el) => {
        const cs = getComputedStyle(el);
        const r = parseFloat(cs.getPropertyValue('--r')) || 0;
        const e = parseFloat(cs.getPropertyValue('--e')) || 1;
        el.style.rotate = 'none'; el.style.scale = 'none';
        return { r, e };
      };
      G.utils.toArray('.apoio--fundo .apoio__peca').forEach((el, i) => {
        const { r, e } = pose(el); const d = i % 2 ? 6 : -6;
        G.fromTo(el, { y: -150, rotation: r - d, scaleX: e, scaleY: 1 }, { y: 150, rotation: r + d, scaleX: e, scaleY: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      });
      G.utils.toArray('.apoio--frente .apoio__peca').forEach((el, i) => {
        const { r, e } = pose(el); const d = i % 2 ? -12 : 12;
        G.fromTo(el, { y: 440, rotation: r - d, scaleX: e, scaleY: 1 }, { y: -440, rotation: r + d, scaleX: e, scaleY: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
      });
      const daAbertura = { trigger: '.abertura', start: 'top top', end: 'bottom top', scrub: true };
      G.to('.abertura__titulo', { yPercent: -14, ease: 'none', scrollTrigger: daAbertura });
      // o grupo afunda atrás da folha creme (subir mostraria o corte das figuras)
      G.to('.abertura__grupo', { y: 60, ease: 'none', scrollTrigger: { ...daAbertura } });
      // ilustrações flutuam um pouco mais devagar que os cards (a roda fica presa ao anel)
      // gatilho na própria coluna (que não cresce com o card) e scrub suavizado:
      // um refresh depois da sanfona vira um ajuste macio, não um salto
      G.utils.toArray('.parada .lado:not(.lado--roda):not(.lado--fixa)').forEach((el) => {
        G.fromTo(el, { yPercent: 7 }, { yPercent: -7, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
      });
      G.utils.toArray('.ilu--forma, .forma').forEach((el, i) => {
        G.fromTo(el, { y: 50, rotate: i % 2 ? 14 : -14 }, { y: -50, rotate: i % 2 ? -10 : 10, ease: 'none', scrollTrigger: { trigger: el.closest('.lado'), start: 'top bottom', end: 'bottom top', scrub: 1 } });
      });
    });

    // território: a frente sobe mais rápido que o fundo
    G.utils.toArray('[data-camada]').forEach((el) => {
      const f = parseFloat(el.dataset.camada);
      G.fromTo(el, { y: 700 * f }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.chegada', start: 'top bottom', end: 'bottom 85%', scrub: true } });
    });

    // Programa: o card de baixo recua quando o próximo encosta
    const pilha = document.querySelector('.pilha');
    const cartoes = G.utils.toArray('.pilha__cartao');
    const vao = () => parseFloat(getComputedStyle(pilha).rowGap) || 28;
    const topoNatural = (k) => cartoes.slice(0, k).reduce((s, el) => s + el.offsetHeight + vao(), 0);
    // cada card chega de leve na diagonal (alternando o lado) e assenta reto quando encosta no topo
    cartoes.forEach((c, i) => {
      const lado = i % 2 ? 1 : -1;
      G.fromTo(c, { rotation: 3.2 * lado, xPercent: 7 * lado }, {
        rotation: 0, xPercent: 0, ease: 'none',
        scrollTrigger: {
          trigger: pilha,
          start: () => `top+=${topoNatural(i)} bottom`,
          end: () => `top+=${topoNatural(i)} ${parseFloat(getComputedStyle(c).top) || 130}px`,
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });
    });
    cartoes.forEach((c, i) => {
      const prox = cartoes[i + 1];
      G.set(c, { '--escurece': 0 });
      if (!prox) return;
      G.to(c, {
        scale: 0.94, '--escurece': 0.18, ease: 'none',
        scrollTrigger: {
          trigger: pilha,
          start: () => `top+=${topoNatural(i + 1)} bottom`,
          end: () => `top+=${topoNatural(i + 1)} ${parseFloat(getComputedStyle(prox).top) || 130}px`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    });

    // régua: o comum aparece, as pontas crescem para fora, e a anotação à mão entra:
    // cada seta se desenha e "aprofundar a atenção" se escreve ao lado dela
    const daRegua = { trigger: '.regua', start: 'top 80%', once: true };
    const tlRegua = G.timeline({ scrollTrigger: daRegua, defaults: { ease: SAIDA } });
    tlRegua.from('.regua__faixa', { scaleX: 0.6, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.7 })
      .from('.regua__faixa b, .regua__faixa small', { autoAlpha: 0, duration: 0.4, stagger: 0.08 }, 0.25)
      .from('.regua__fora', { scaleX: 0, duration: 0.8, stagger: 0.12 }, 0.45);
    G.utils.toArray('.regua__nota').forEach((nota, i) => {
      const t = 1.25 + i * 1.05;
      const haste = nota.querySelector('.regua__haste'); const ponta = nota.querySelector('.regua__ponta');
      tlRegua.fromTo(haste, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, t)
        .fromTo(ponta, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.18, ease: 'power1.out' }, t + 0.42)
        // escrever: a palavra aparece da esquerda para a direita, no ritmo de uma caneta
        .fromTo(nota.querySelector('.regua__escrita'), { clipPath: 'inset(-25% 100% -25% -6%)' }, { clipPath: 'inset(-25% -14% -25% -6%)', duration: 0.85, ease: 'none' }, t + 0.5);
    });
  }

  /* ---------- 7b. Os textos entram quando chegam na tela ---------- */
  // Três jeitos, conforme o papel do texto:
  //  - títulos: palavra por palavra, subindo de trás de uma máscara (o mesmo gesto do título da abertura);
  //  - a frase da introdução: palavra por palavra, saindo do desfoque (o gesto do subtítulo);
  //  - o resto (parágrafos, itens, botões): em bloco, em cascata com os vizinhos que entram juntos.
  // Só esconde se o JS chegou, e com opacidade (não visibility): nada sai da ordem do Tab,
  // e um link focado pelo teclado rola até a tela e aparece.
  if (animar) {
    const naTela = (el) => { const r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; };
    // a página já apareceu sem animação (rede lenta): o que está na tela fica como está
    const atrasado = aberturaJaVisivel || performance.now() > 1400;
    const deixar = (el) => atrasado && naTela(el);
    const FORA = '.abertura, .ilu, .roda, .regua, details:not([open]) .sanfona__corpo';
    const TITULOS = '.cartao__titulo, .secao__titulo, .programa__titulo, .rodape__titulo';

    // troca cada palavra por <span class="classe"><span>palavra</span></span>, sem mexer em links e negritos
    const quebrar = (el, classe) => {
      const partes = [];
      const andar = (no) => {
        [...no.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((t) => {
              if (!t) return;
              if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
              const caixa = document.createElement('span'); caixa.className = classe;
              const palavra = document.createElement('span'); palavra.textContent = t;
              caixa.appendChild(palavra); frag.appendChild(caixa); partes.push(palavra);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && !n.matches('sup, i, svg, .sr')) andar(n);
        });
      };
      andar(el);
      return partes;
    };

    G.utils.toArray(TITULOS).filter((t) => !t.closest(FORA)).forEach((t) => {
      const palavras = quebrar(t, 'mascara');
      if (deixar(t)) return;
      G.set(palavras, { yPercent: 180, rotate: 5 });
      G.to(palavras, { yPercent: 0, rotate: 0, duration: 1, ease: SAIDA, stagger: 0.06, scrollTrigger: { trigger: t, start: 'top 88%', once: true } });
    });

    const frase = document.querySelector('.intro__texto');
    if (frase) {
      const palavras = quebrar(frase, 'nevoa');
      if (!deixar(frase)) {
        G.set(palavras, { opacity: 0, y: 14, filter: 'blur(6px)' });
        G.to(palavras, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: SAIDA, stagger: 0.012, clearProps: 'filter',
          scrollTrigger: { trigger: frase, start: 'top 85%', once: true } });
      }
    }

    // blocos: só as folhas (um li com h3 e p anima o h3 e o p, não o li inteiro)
    const blocos = G.utils.toArray('main p, main li, main dt, main dd, main h3, main figcaption, main summary, main .botao, main .fases, .rodape p, .rodape .botao, .rodape__logo')
      .filter((el) => !el.closest(FORA) && !el.matches(`${TITULOS}, .intro__texto`))
      .filter((el) => !el.querySelector('p, li, dt, dd, h3, .botao'))
      .filter((el) => !deixar(el));
    G.set(blocos, { opacity: 0, y: 22, filter: 'blur(4px)' });
    ST.batch(blocos, {
      start: 'top 90%', once: true,
      onEnter: (lote) => G.to(lote, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.85, ease: SAIDA, stagger: 0.07, overwrite: true, clearProps: 'filter,transform' }),
    });
  }
  liberarAbertura();

  /* ---------- 8. Rolagem, redimensionamento e partida ---------- */
  let agendado = false;
  window.addEventListener('scroll', () => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { mirarTinta(); atualizarProgresso(); agendado = false; });
  }, { passive: true });

  let espera;
  let medidaAnterior = '';
  function remontar() {
    clearTimeout(espera);
    espera = setTimeout(() => {
      ajustarTitulos();
      // só refaz quando o tamanho mudou de verdade
      const medida = caminho ? `${caminho.clientWidth}x${caminho.offsetHeight}x${consultaCelular.matches}` : '';
      atualizarMedidas();
      if (medida === medidaAnterior) return;
      medidaAnterior = medida;
      montarCaminho();
      if (temMotion) ST.refresh();
      mirarTinta();
    }, 150);
  }
  window.addEventListener('resize', remontar);
  window.addEventListener('load', remontar);
  if (caminho) new ResizeObserver(remontar).observe(caminho);

  montarCaminho();
  atualizarMedidas();
  (document.fonts?.ready || Promise.resolve()).then(() => {
    montarCaminho();
    atualizarMedidas();
    if (temMotion) ST.refresh();
    mirarTinta();
    atualizarProgresso();
  });
})();
