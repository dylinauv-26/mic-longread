
/* МИК · лендинг — поведение и анимации */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. «Слипшиеся» формы блоков (clip-path) ---------- */
  // Точки многоугольника со ступеньками; углы скругляются в roundedPath().
  const SHAPES = {
    hero: (w, h, m, t) => { const s = m ? 30 : t ? 56 : 96, l = m ? 30 : t ? 56 : 34, a = m ? .76 : .78, c = m ? .22 : .22;
      return [[0, 0], [w, 0], [w, h - s], [a * w, h - s], [a * w, h], [c * w, h], [c * w, h - l], [0, h - l]]; },
    problem: (w, h) => { const k = h / 400, t = [60, 0, 90, 30].map(v => v * k), b = [20, 80, 0, 60].map(v => h - v * k), q = w / 4, p = [];
      for (let i = 0; i < 4; i++) p.push([q * i, t[i]], [q * (i + 1), t[i]]);
      for (let i = 3; i >= 0; i--) p.push([q * (i + 1), b[i]], [q * i, b[i]]);
      return p; },
    solA: (w, h, m, t) => { const s = m ? 44 : t ? 60 : 84, a = m ? .36 : t ? .38 : .3; return [[0, 0], [w, 0], [w, h], [a * w, h], [a * w, h - s], [0, h - s]]; },
    // Карточки Б и В сцеплены: у верхней вырез справа снизу, нижняя заходит в него выступом (зазор 12 / 24 px)
    solB: (w, h, m, t) => { const s = m ? 48 : 60, a = (m || t ? .68 : .66) * w; return [[0, 0], [w, 0], [w, h - s], [a, h - s], [a, h], [0, h]]; },
    solC: (w, h, m, t) => { const s = m ? 48 : 60, a = (m || t ? .68 : .66) * w + (m ? 12 : 24); return [[0, s], [a, s], [a, 0], [w, 0], [w, h], [0, h]]; },
    panel: (w, h, m, t) => { const s = m || t ? 28 : 70, a = m ? .66 : t ? .627 : .735, c = m ? .55 : t ? .59 : .265;
      return [[0, 0], [a * w, 0], [a * w, s], [w, s], [w, h], [c * w, h], [c * w, h - s], [0, h - s]]; },
    beta: (w, h, m, t) => { const s = m ? 36 : t ? 56 : 96, a = m ? .62 : t ? .68 : .7; return [[0, 0], [w, 0], [w, h - s], [a * w, h - s], [a * w, h], [0, h]]; },
  };
  function roundedPath(pts, r) {
    const n = pts.length; let d = '';
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], v = pts[i], b = pts[(i + 1) % n];
      const di = [Math.sign(v[0] - a[0]), Math.sign(v[1] - a[1])], dq = [Math.sign(b[0] - v[0]), Math.sign(b[1] - v[1])];
      // Limit each fillet to adjacent edge lengths so narrow steps cannot self-intersect.
      const rr = Math.max(.1, Math.min(r, Math.hypot(v[0]-a[0],v[1]-a[1])/2, Math.hypot(b[0]-v[0],b[1]-v[1])/2));
      const p1 = [v[0] - di[0] * rr, v[1] - di[1] * rr], p2 = [v[0] + dq[0] * rr, v[1] + dq[1] * rr];
      const sweep = di[0] * dq[1] - di[1] * dq[0] > 0 ? 1 : 0;
      d += `${i ? 'L' : 'M'}${p1[0].toFixed(1)} ${p1[1].toFixed(1)}A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 ${sweep} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }
  function panelPath(w, h, m, t, e) {
    const s = (m || t ? 28 : 70) * (1 - e);
    const r = Math.min(m ? 22 : t ? 28 : 30, w / 8, h / 8) * (1 - e);
    const a = (m ? .66 : t ? .627 : .735) * w;
    const c = (m ? .55 : t ? .59 : .265) * w;
    const b = Math.min((m ? 42 : t ? 56 : 82) * (1 - e), a / 3, (w-a) / 3, c / 3, (w-c) / 3);
    if (e >= .9999) return `M0 0H${w}V${h}H0Z`;
    const k = .55228475, q = r * k;
    return `M${r} 0 H${a-b}
      C${a-b/3} 0 ${a+b/3} ${s} ${a+b} ${s}
      H${w-r} C${w-r+q} ${s} ${w} ${s+r-q} ${w} ${s+r}
      V${h-r} C${w} ${h-r+q} ${w-r+q} ${h} ${w-r} ${h}
      H${c+b} C${c+b/3} ${h} ${c-b/3} ${h-s} ${c-b} ${h-s}
      H${r} C${r-q} ${h-s} 0 ${h-s-r+q} 0 ${h-s-r}
      V${r} C0 ${r-q} ${r-q} 0 ${r} 0 Z`;
  }
  function applyCell(el) {
    const vw = innerWidth, w = el.offsetWidth, h = el.offsetHeight, m = vw < 768, t = !m && vw < 1024;
    if (!w || !h) return;
    const R = m ? 22 : t ? 28 : 30;
    el.style.borderRadius = '0';
    const d = el.dataset.cell === "panel" ? panelPath(w, h, m, t, Number(el.style.getPropertyValue("--e")) || 0) : roundedPath(SHAPES[el.dataset.cell](w, h, m, t), R);
    const path = `path("${d.replace(/\s+/g, ' ')}")`;
    if (el.dataset.cell === "hero") el.style.setProperty("--hero-path",path);
    else el.style.clipPath = path;
  }
  const cells = $$('[data-cell]');
  const ro = new ResizeObserver(es => es.forEach(en => applyCell(en.target)));
  cells.forEach(c => ro.observe(c));
  addEventListener('resize', () => cells.forEach(applyCell));

  /* ---------- 2. Масштаб сцен с карточками ---------- */
  const stages = $$('[data-stage]');
  // Размер сцены задаётся в CSS (.stage), поэтому на телефоне, планшете и десктопе раскладка карточек своя
  const fitStage = el => { const st = el.firstElementChild, w = st.offsetWidth, h = st.offsetHeight; if (!w || !h) return;
    el.style.setProperty('--k', Math.min(el.clientWidth / w, el.clientHeight / h, 1.15).toFixed(4)); };
  const so = new ResizeObserver(es => es.forEach(en => fitStage(en.target)));
  stages.forEach(s => so.observe(s));
  addEventListener('resize', () => stages.forEach(fitStage));

  /* ---------- 3. Проявление заголовков по словам и блоков ---------- */
  $$('[data-words]').forEach(el => {
    let n = 0;
    const wrap = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          // A non-breaking space connects words without resetting their individual animations.
          ch.textContent.split(/([ \t\r\n\f]+)/).forEach(part => {
            if (!part) return;
            if (/^[ \t\r\n\f]+$/.test(part)) { frag.append(' '); return; }
            const pieces = part.split(/(\u00a0+)/);
            const group = pieces.length > 1 ? document.createElement('span') : frag;
            if (group !== frag) group.className = 'keep-words';
            pieces.forEach(word => {
              if (!word) return;
              if (/^\u00a0+$/.test(word)) { group.append(word); return; }
              const w = document.createElement('span'); w.className = 'w';
              const i = document.createElement('span'); i.textContent = word; i.style.setProperty('--n', n++);
              w.append(i); group.append(w);
            });
            if (group !== frag) frag.append(group);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') wrap(ch);
      });
    };
    wrap(el);
  });
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .2, rootMargin: '0px 0px -8% 0px' });
  $$('[data-words],[data-reveal]').forEach(el => io.observe(el));
  // Серый блок с четырьмя местами: клетки и текст в них проявляются по очереди, когда блок уже хорошо виден
  const prob = $('.problem');
  if (prob) {
    // Keep the existing shape entrance, but reveal the content only once it is visibly on screen.
    new IntersectionObserver((es, o) => es.forEach(en => { if (en.isIntersecting) { prob.classList.add('in'); o.disconnect(); } }), { threshold: .45 }).observe(prob);
    if (innerWidth >= 1024) {
      const visibleRatio = Math.min(.75, innerHeight / Math.max(prob.clientHeight, 1) * .9);
      new IntersectionObserver((entries, watcher) => entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio >= visibleRatio - .001) {
          prob.classList.add('text-in'); watcher.disconnect();
        }
      }), { threshold: visibleRatio }).observe(prob);
    } else {
      // Horizontal scrolling on smaller screens: each card reveals when its text enters the viewport.
      const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio >= .4) {
          entry.target.closest('.pcell').classList.add('text-in'); watcher.unobserve(entry.target);
        }
      }), { threshold: .4 });
      $$('.pcell>div:not(.pcell__top)', prob).forEach(content => watcher.observe(content));
    }
  }

  /* ---------- 4. Сканер: неразборчивый бланк → понятный текст ---------- */
  const scan = $('[data-scan]');
  if (scan) {
    const raw = $('.doc__raw', scan), status = $('[data-scan-status]', scan), doc = $('.doc', scan);
    const scanText = $('.scan__text', scan), chip = $('.chip-status', scan);
    let scanPhase = 'raw', compactStatus = innerWidth < 768;
    const updateScanStatus = () => {
      status.textContent = scanPhase === 'raw' ? 'Фото бланка'
        : scanPhase === 'reading' ? (compactStatus ? 'Читаю…' : 'Читаю · на устройстве')
        : (compactStatus ? 'Готово' : 'Готово · 2 вне нормы');
    };
    // Measure the real space inside this panel rather than selecting a scale
    // per screen breakpoint. Keep the document clear of actual rendered text
    // lines and the longest scanning-status label, also when the browser is zoomed.
    const fitDocument = () => {
      const w = scan.clientWidth, h = scan.clientHeight;
      if (!w || !h) return;
      const mobile = innerWidth < 768, tablet = !mobile && innerWidth < 1024;
      const pad = parseFloat(getComputedStyle(scan).paddingLeft) || 20;
      const right = mobile ? clamp(w * .06, 20, 32) : tablet ? clamp(w * .08, 40, 80) : clamp(w * .055, 28, 61);
      const bottom = mobile ? 46 : tablet ? 42 : 26;
      const textBottom = scanText.offsetTop + scanText.offsetHeight;
      const chipHeight = chip.offsetHeight || (mobile ? 32 : 36);
      const r = 290 / 354, docRight = w - right;
      const desired = Math.min(w * (mobile ? .70 : .65), w * .36 + 120, h * .73 * r, docRight - pad);
      const left = docRight - desired;
      const textRange = document.createRange();
      textRange.selectNodeContents(scanText);
      const panelRect = scan.getBoundingClientRect();
      const textRects = [...textRange.getClientRects()]
        .filter(rect => rect.width && rect.height);
      // Ranges that cover a block element can include its full width; use
      // the actual text nodes instead, so the shorter last line frees space.
      const lines = [];
      const walker = document.createTreeWalker(scanText, NodeFilter.SHOW_TEXT);
      for(let node=walker.nextNode();node;node=walker.nextNode()){
        if (!node.textContent.trim()) continue;
        const range = document.createRange(); range.selectNodeContents(node);
        for(const rect of range.getClientRects()) lines.push(rect);
      }
      const lineBottom = x => (lines.length ? lines : textRects)
        .filter(rect => rect.right - panelRect.left > x - 10)
        .reduce((max,rect) => Math.max(max,rect.bottom - panelRect.top),pad);
      // Reuse the existing short mobile labels where a full pill cannot
      // fit beside the enlarged artwork. This avoids shrinking the artwork.
      const short = mobile || left < pad + 205 + 12;
      const chipWidth = short ? 136 : 205;
      const chipAbove = left < pad + chipWidth + 12;
      const minTop = Math.max(lineBottom(left) + 10, chipAbove ? textBottom + chipHeight + 28 : pad);
      const fitted = Math.min(desired, Math.max(1, (h - bottom - minTop) * r));
      const docTop = h - bottom - fitted / r;
      const actualLeft = docRight - fitted;
      const dockAbove = actualLeft < pad + chipWidth + 12;
      scan.style.setProperty('--doc-scale', (fitted / 290).toFixed(4));
      scan.style.setProperty('--doc-right', right.toFixed(2) + 'px');
      scan.style.setProperty('--doc-bottom', bottom + 'px');
      scan.style.setProperty('--chip-left', pad + 'px');
      scan.style.setProperty('--chip-top', dockAbove ? Math.max(textBottom + 12, docTop - chipHeight - 14).toFixed(2) + 'px' : 'auto');
      scan.style.setProperty('--chip-bottom', dockAbove ? 'auto' : (mobile ? '73px' : '153px'));
      if (short !== compactStatus) { compactStatus = short; updateScanStatus(); }
    };
    const scanLayoutObserver = new ResizeObserver(fitDocument);
    scanLayoutObserver.observe(scan);
    scanLayoutObserver.observe(scanText);
    addEventListener('resize', fitDocument);
    fitDocument();
    let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const squig = (x0, y, w) => { let d = `M${x0} ${y}`, x = x0; while (x < x0 + w) { const dx = 7 + rnd() * 9; d += ` q${(dx / 2).toFixed(1)} ${((rnd() - .5) * 18).toFixed(1)} ${dx.toFixed(1)} ${((rnd() - .5) * 6).toFixed(1)}`; x += dx; } return `<path d="${d}"/>`; };
    let s = squig(2, 14, 150) + squig(2, 36, 96);
    for (let i = 0; i < 4; i++) { const y = 58 + i * 62; s += `<path d="M0 ${y}H242" stroke-opacity=".1" stroke-width="1"/>` + squig(2, y + 24, 96 + rnd() * 30) + squig(2, y + 44, 50 + rnd() * 30) + squig(170, y + 30, 58); }
    raw.innerHTML = `<svg viewBox="0 0 242 306" preserveAspectRatio="xMinYMin meet" fill="none" stroke="#2A3550" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
    let playing = false;
    const play = () => {
      if (playing) return; playing = true;
      doc.style.setProperty('--scan', '0%'); scanPhase = 'raw'; updateScanStatus();
      if (reduce) { doc.style.setProperty('--scan', '100%'); scanPhase = 'done'; updateScanStatus(); return; }
      setTimeout(() => {
        scanPhase = 'reading'; updateScanStatus(); doc.style.setProperty('--line', 1);
        const t0 = performance.now(), dur = 2200;
        const tick = t => { const p = clamp((t - t0) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          doc.style.setProperty('--scan', (e * 100).toFixed(2) + '%');
          if (p < 1) requestAnimationFrame(tick);
          else { doc.style.setProperty('--line', 0); scanPhase = 'done'; updateScanStatus(); setTimeout(() => { playing = false; }, 600); } };
        requestAnimationFrame(tick);
      }, 900);
    };
    new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) play(); }), { threshold: .45 }).observe(scan);
  }

  /* ---------- 5. «Что вы сможете»: блок расширяется, фиксируется, листает 6 состояний ---------- */
  // Непрерывная форма: вырезы и внешние радиусы исчезают вместе с полями.
  const fs = $('.fscroll'), panel = $('.panel');
  if (fs && panel) {
    const sticky = $('.fsticky', fs), texts = $$('.fstate', panel), pics = $$('.sstate', panel), count = $('[data-count]', panel), skip = $('[data-skip]', panel), stage = $('.panel__stage', panel);
    let cur = -1, desired = 0, level = 1, eT = 0, eC = 0, raf = 0, prev = 0, lastY = scrollY, dir = 1, initialized = false;
    const ease = t => t*t*(3-2*t);
    const metrics = () => { const vh = sticky.clientHeight; return { vh, total: Math.max(1, fs.offsetHeight-vh), lead: vh*.72, tail: vh*.78 }; };
    // Only one scene may be visible. Fade out as a pair, switch at zero,
    // then fade in as a pair. This completes even when scrolling stops.
    const selectScene = i => {
      cur=i; count.textContent=String(i+1).padStart(2,'0');
      texts.forEach((el,k)=>{
        const active=k===i, pic=pics[k];
        for (const layer of [el,pic]) {
          layer.classList.toggle('on',active);
          layer.setAttribute('aria-hidden',String(!active));
          layer.style.visibility=active?'visible':'hidden';
          layer.style.opacity=0;
        }
      });
      fitStage(stage);
    };
    const showScenes = dt => {
      if(cur<0 || reduce){ selectScene(desired); level=1; }
      else if(cur!==desired){
        level=Math.max(0,level-dt/165);
        if(level===0) selectScene(desired);
      } else {
        level=Math.min(1,level+dt/240);
      }
      const alpha=ease(level), text=texts[cur], pic=pics[cur];
      text.style.opacity=alpha; pic.style.opacity=alpha;
      text.style.transform=`translateY(${(1-alpha)*14}px)`;
      pic.style.transform=`translateY(${(1-alpha)*24}px) scale(${.985+.015*alpha})`;
    };
    let lastW=0,lastH=0,lastE=-1;
    const render = () => {
      const vh=sticky.clientHeight, vw=sticky.clientWidth;
      const pad=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad'));
      const e=ease(eC), w=lerp(vw-2*pad,vw,e), h=lerp(Math.min(900,vh-32),vh,e);
      if (Math.abs(w-lastW)>.02 || Math.abs(h-lastH)>.02 || Math.abs(e-lastE)>.00001) {
        panel.style.width=w+'px'; panel.style.height=h+'px';
        panel.style.setProperty('--o','0px'); panel.style.setProperty('--e',e.toFixed(6));
        applyCell(panel); fitStage(stage); lastW=w; lastH=h; lastE=e;
      }
    };
    const loop = now => {
      raf=0;
      const dt=prev?Math.min(64,now-prev):16.67; prev=now;
      const catchup=(current,target,tau)=>reduce||Math.abs(target-current)<.0008?target:current+(target-current)*(1-Math.exp(-dt/tau));
      eC=catchup(eC,eT,95);
      render(); showScenes(dt);
      if(eC!==eT||cur!==desired||level<1) raf=requestAnimationFrame(loop); else prev=0;
    };
    const update = () => {
      const r=fs.getBoundingClientRect(), {vh,total,lead,tail}=metrics();
      eT=r.top>0?1-clamp(r.top/lead):clamp((r.bottom-vh)/tail);
      const distance=Math.max(1,total-tail);
      // Keep six equally spaced scenes with a hold at the beginning and end.
      const progress=clamp((-r.top/distance)*6-.5,0,5);
      // Hysteresis prevents rapid switching near the scene boundary.
      if(!initialized || progress>desired+.57 || progress<desired-.57)
        desired=Math.round(progress);
      if (!initialized || reduce) { eC=eT; selectScene(desired); level=1; showScenes(0); initialized=true; }
      const y=scrollY;
      if(Math.abs(y-lastY)>6){dir=y>lastY?1:-1;lastY=y;skip.classList.toggle('up',dir<0);}
      if(!raf)raf=requestAnimationFrame(loop);
    };
    addEventListener('scroll',update,{passive:true});addEventListener('resize',()=>{lastW=0;update();});update();
    skip.addEventListener('click',()=> (dir<0?$('#features'):$('#faq')).scrollIntoView({behavior:reduce?'auto':'smooth'}));
  }

  /* ---------- 6. Вопросы: раскрытие, первый открыт по умолчанию ---------- */
  const items = $$('.faq__item');
  items.forEach(it => $('button', it).addEventListener('click', () => {
    const open = !it.classList.contains('open');
    items.forEach(o => { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
    if (open) { it.classList.add('open'); $('button', it).setAttribute('aria-expanded', 'true'); }
  }));

  /* ---------- 7. Форма беты и цели Метрики ---------- */
  // Record anonymous conversion events, never the email itself.
  const reachGoal = name => {
    try { if (typeof window.ym === 'function') window.ym(115173435, 'reachGoal', name); }
    catch (_) { /* Analytics must not block navigation or the demo form. */ }
  };
  // Count channel clicks in the header, menu and footer, including keyboard
  // activation and middle-button navigation, without changing the link behavior.
  $$('a[href^="https://dzen.ru/id/6ad6847a8cbaed4f2649ca49"]').forEach(link => {
    link.addEventListener('click', () => reachGoal('dzen_channel_click'));
    link.addEventListener('auxclick', e => {
      if (e.button === 1) reachGoal('dzen_channel_click');
    });
  });
  // Measure intent to download on the three call-to-action links, not on submit.
  $$('[data-beta-download]').forEach(link => {
    link.addEventListener('click', () => reachGoal('beta_download_click'));
    link.addEventListener('auxclick', e => {
      if (e.button === 1) reachGoal('beta_download_click');
    });
  });
  const form = $('.form');
  if (form) {
    const input = $('input', form), err = $('.form__err', form), ok = $('.success');
    input.addEventListener('input', () => { form.classList.remove('bad'); err.hidden = true; });
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      if (form.hidden) return; // Only one successful submission per displayed form.
      const v = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { form.classList.add('bad'); err.hidden = false; input.focus(); return; }
      $('[data-mail]', ok).textContent = v;
      form.hidden = true; ok.hidden = false;
      reachGoal('beta_submit_success');
    });
  }

  /* ---------- 8. Мобильное меню ---------- */
  const menu = $('#menu'), burger = $('.burger');
  const toggle = on => { menu.classList.toggle('open', on); menu.setAttribute('aria-hidden', String(!on)); burger.setAttribute('aria-expanded', String(on)); document.body.classList.toggle('lock', on); };
  burger.addEventListener('click', () => toggle(true));
  $('.menu__close').addEventListener('click', () => toggle(false));
  $$('a', menu).forEach(a => a.addEventListener('click', () => toggle(false)));
  // Keep in-page navigation within this preview and unlock the mobile menu before scrolling.
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    toggle(false);
    requestAnimationFrame(() => {
      try { if (location.hash !== hash) history.pushState(null, '', hash); } catch (_) {}
      target.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start', inline: 'nearest'});
    });
  });
  addEventListener('keydown', e => e.key === 'Escape' && toggle(false));
  addEventListener('resize', () => innerWidth >= 1024 && toggle(false));
  /* ---------- 9. Закреплённое уведомление ---------- */
  const notice = $('.privacy-notice');
  if (notice) {
    const noticeKey = 'mik-privacy-notice-v4-dismissed';
    const dismiss = () => {
      notice.hidden = true;
      try { sessionStorage.setItem(noticeKey, '1'); } catch (_) {}
    };
    try { if (sessionStorage.getItem(noticeKey) === '1') notice.hidden = true; } catch (_) {}
    $('.privacy-notice__close', notice).addEventListener('click', dismiss);
    $('.privacy-notice__accept', notice).addEventListener('click', dismiss);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        const clearance = notice.hidden ? 0 : Math.ceil(notice.getBoundingClientRect().height + 44);
        document.body.style.setProperty('--notice-clearance', clearance + 'px');
      }).observe(notice);
    }
  }
})();

