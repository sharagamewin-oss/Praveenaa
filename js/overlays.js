// Full-screen DOM overlays: the vintage photo lightbox and the self-writing parchment.
const CSS = `
.mu-ov{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(3,6,16,.92);animation:muIn .5s ease both}
@keyframes muIn{from{opacity:0}to{opacity:1}}
.mu-x{position:absolute;top:max(.8rem,env(safe-area-inset-top));right:max(.8rem,env(safe-area-inset-right));width:46px;height:46px;border-radius:50%;
  border:1px solid rgba(230,195,106,.6);background:rgba(10,20,44,.7);color:#f6e3a1;font-size:1.2rem;cursor:pointer;z-index:2}
.mu-nav{position:absolute;top:50%;margin-top:-28px;width:48px;height:56px;border:0;background:rgba(10,20,44,.55);color:#f6e3a1;font-size:2.2rem;cursor:pointer;border-radius:12px;z-index:2}
.mu-prev{left:max(.5rem,env(safe-area-inset-left))}.mu-next{right:max(.5rem,env(safe-area-inset-right))}
.mu-fig{margin:0;max-width:92vw;text-align:center;animation:muZoom .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes muZoom{from{transform:scale(.86);opacity:0}to{transform:scale(1);opacity:1}}
.mu-mat{display:inline-block;padding:12px;background:#f3ecdc;border:10px solid #d9b25a;box-shadow:0 0 0 3px #7a5a1c,0 20px 70px rgba(0,0,0,.7)}
.mu-clip{overflow:hidden;line-height:0}
#mu-img{display:block;max-width:min(78vw,1100px);max-height:62vh;animation:muKb 14s ease-in-out infinite alternate}
@keyframes muKb{from{transform:scale(1)}to{transform:scale(1.07)}}
#mu-cap{margin-top:1rem;font-family:var(--serif);font-style:italic;font-size:clamp(1.2rem,3.4vw,1.7rem);color:#f6e3a1;text-shadow:0 2px 12px #000}
#mu-count{margin-top:.2rem;font-size:.8rem;letter-spacing:.14em;color:var(--light-blue)}
.mu-paper{width:min(92vw,680px);max-height:92vh;display:flex;flex-direction:column}
.mu-bar{height:26px;border-radius:13px;background:linear-gradient(#8a6a30,#d9b25a 45%,#7a5a1c);box-shadow:0 4px 12px rgba(0,0,0,.5);flex:none}
.mu-sheet{margin:0 14px;overflow:hidden;background:linear-gradient(#f3e6c4,#e8d6a8);box-shadow:inset 0 0 40px rgba(120,80,30,.25);animation:muUnroll 1.3s ease-out both}
@keyframes muUnroll{from{max-height:0}to{max-height:62vh}}
.mu-scroll{max-height:62vh;overflow-y:auto;padding:1.4rem 1.6rem 1.8rem;color:#3a2a14}
#mu-rt{font-family:var(--display);font-weight:400;font-size:clamp(1.05rem,3.2vw,1.5rem);text-align:center;margin:.2rem 0 1rem;color:#6b4a1c}
#mu-body{font-family:'Dancing Script','Segoe Script','Brush Script MT',cursive;font-weight:500;font-size:clamp(1.2rem,3.6vw,1.65rem);line-height:1.5;white-space:pre-wrap}
#mu-b{opacity:0}
.mu-actions{display:flex;justify-content:center;gap:.8rem;margin-top:1rem;flex:none}
.mu-actions .gold-btn{padding:.7rem 1.6rem;font-size:1rem}`;

function typeText(a, b, text, scroller, done) {
  let i = 0, timer = 0, stopped = false;
  const step = () => {
    if (stopped) return;
    if (i >= text.length) { done(); return; }
    const ch = text[i++];
    a.textContent = text.slice(0, i); b.textContent = text.slice(i);       // b keeps the page height stable
    const r = a.getBoundingClientRect(), s = scroller.getBoundingClientRect();
    if (r.bottom > s.bottom - 40) scroller.scrollTop += r.bottom - s.bottom + 60;
    timer = setTimeout(step, ch === '\n' ? 170 : '.!?'.includes(ch) ? 120 : ch === ',' ? 60 : 26);
  };
  step();
  return { stop() { stopped = true; clearTimeout(timer); } };
}

export function createOverlays() {
  const link = document.createElement('link'); link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@500;600&display=swap';
  document.head.appendChild(link);
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));

  const box = document.createElement('div');
  box.innerHTML = `
  <div id="mu-light" class="mu-ov hidden">
    <button class="mu-x" data-close type="button" aria-label="Close">✕</button>
    <button class="mu-nav mu-prev" type="button" aria-label="Previous">‹</button>
    <figure class="mu-fig"><div class="mu-mat"><div class="mu-clip"><img id="mu-img" alt=""></div></div>
      <figcaption id="mu-cap"></figcaption><div id="mu-count"></div></figure>
    <button class="mu-nav mu-next" type="button" aria-label="Next">›</button>
  </div>
  <div id="mu-read" class="mu-ov hidden">
    <div class="mu-paper">
      <div class="mu-bar"></div>
      <div class="mu-sheet"><div class="mu-scroll" id="mu-scroll"><h2 id="mu-rt"></h2><div id="mu-body"><span id="mu-a"></span><span id="mu-b"></span></div></div></div>
      <div class="mu-bar"></div>
      <div class="mu-actions"><button type="button" class="pill" id="mu-showall">Show it all</button><button type="button" class="gold-btn" data-close>Close</button></div>
    </div>
  </div>`;
  document.body.appendChild(box);

  const q = (s) => box.querySelector(s);
  const light = q('#mu-light'), read = q('#mu-read'), img = q('#mu-img'), cap = q('#mu-cap'), count = q('#mu-count'), fig = q('.mu-fig');
  const sheet = q('.mu-sheet'), scroller = q('#mu-scroll'), rt = q('#mu-rt'), a = q('#mu-a'), b = q('#mu-b'), showAll = q('#mu-showall');
  let mode = null, items = [], idx = 0, cbs = {}, typer = null, startTimer = 0;

  function close() {
    if (!mode) return;
    clearTimeout(startTimer); if (typer) { typer.stop(); typer = null; }
    light.classList.add('hidden'); read.classList.add('hidden');
    const cb = cbs.onClose; mode = null; cbs = {};
    if (cb) cb();
  }
  function showPhoto() {
    const it = items[idx];
    img.onerror = () => { const fb = it.fallback && it.fallback(); if (fb && img.src !== fb) img.src = fb; };
    img.src = it.src; cap.textContent = it.caption || ''; count.textContent = `${idx + 1} / ${items.length}`;
    fig.style.animation = 'none'; void fig.offsetWidth; fig.style.animation = '';          // replay the gentle zoom
    if (cbs.onView) cbs.onView(idx);
  }
  const go = (d) => { idx = (idx + d + items.length) % items.length; showPhoto(); };

  box.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-close]') || t === light || t === read) close();
    else if (t.closest('.mu-prev')) go(-1);
    else if (t.closest('.mu-next')) go(1);
  });
  window.addEventListener('keydown', (e) => {
    if (!mode) return;
    if (e.key === 'Escape') close();
    else if (mode === 'photo' && e.key === 'ArrowLeft') go(-1);
    else if (mode === 'photo' && e.key === 'ArrowRight') go(1);
  });

  return {
    isOpen: () => mode !== null,
    close,
    /** items = [{ src, caption, fallback() }] */
    openPhoto(list, index = 0, callbacks = {}) {
      if (mode || !list.length) return;
      mode = 'photo'; items = list; idx = index; cbs = callbacks;
      light.classList.remove('hidden'); showPhoto();
    },
    /** parchment that unrolls, then writes itself (set typewriter:false to show the text at once) */
    openReader({ title, text, typewriter = true, onDone, onClose } = {}) {
      if (mode) return;
      mode = 'read'; cbs = { onClose };
      rt.textContent = title || ''; a.textContent = ''; b.textContent = text || ''; scroller.scrollTop = 0;
      read.classList.remove('hidden');
      sheet.style.animation = 'none'; void sheet.offsetWidth; sheet.style.animation = '';
      let finished = false;
      const done = () => { if (finished) return; finished = true; showAll.classList.add('hidden'); if (onDone) onDone(); };
      if (!typewriter) { a.textContent = text; b.textContent = ''; showAll.classList.add('hidden'); done(); return; }
      showAll.classList.remove('hidden');
      showAll.onclick = () => { clearTimeout(startTimer); if (typer) typer.stop(); a.textContent = text; b.textContent = ''; done(); };
      startTimer = setTimeout(() => { typer = typeText(a, b, text, scroller, done); }, 1250);
    }
  };
}
