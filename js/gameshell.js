// A shared full-screen window for the mini-games: title, live HUD, result cards, close button.
const CSS = `
.gm-ov{position:fixed;inset:0;z-index:45;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 30%,#10224a,#03060f 75%);animation:gmIn .5s ease both}
@keyframes gmIn{from{opacity:0}to{opacity:1}}
.gm-top{display:flex;align-items:center;gap:.8rem;flex:none;padding:max(.6rem,env(safe-area-inset-top)) max(.8rem,env(safe-area-inset-right)) .5rem max(.8rem,env(safe-area-inset-left))}
.gm-title{font-family:var(--display);color:var(--ice);font-size:clamp(.8rem,2.6vw,1.25rem);flex:none;max-width:38vw}
.gm-hud{flex:1;display:flex;justify-content:center;gap:1rem;flex-wrap:wrap;font-family:var(--serif);font-size:clamp(1rem,3vw,1.4rem);color:#f6e3a1}
.gm-hud .off{opacity:.3;filter:grayscale(1)}
.gm-x{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid rgba(230,195,106,.6);background:rgba(10,20,44,.7);color:#f6e3a1;font-size:1.1rem;cursor:pointer}
.gm-body{position:relative;flex:1;min-height:0;overflow:hidden}
.gm-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.gm-card{position:absolute;inset:0;z-index:3;display:flex;padding:1rem;overflow:auto;background:rgba(3,6,16,.62)}
.gm-card-in{margin:auto;width:min(92vw,520px);text-align:center;padding:1.4rem 1.4rem 1.6rem;border-radius:22px;background:rgba(8,18,40,.94);border:1px solid rgba(230,195,106,.45);box-shadow:0 0 40px rgba(0,0,0,.6)}
.gm-card-in h2{margin:.1rem 0 .6rem;font-family:var(--display);font-weight:400;font-size:clamp(1.15rem,4vw,1.6rem);color:var(--ice)}
.gm-card-text{font-family:var(--serif);font-size:clamp(1.1rem,3.4vw,1.35rem);line-height:1.45;color:#f6fbff}
.gm-card-text b{color:#f6e3a1}
.gm-big{font-size:3rem;margin:.3rem 0}
.gm-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem;margin-top:1.1rem}
.gm-btns .gold-btn{padding:.8rem 1.6rem;font-size:1rem}
.gm-btns .pill{font-size:1rem;padding:.7rem 1.3rem}
.gm-bar{position:absolute;left:0;right:0;bottom:max(.8rem,env(safe-area-inset-bottom));display:flex;justify-content:center;z-index:2;pointer-events:none}
.gm-bar .pill{pointer-events:auto}
/* quiz */
.gq{position:absolute;inset:0;overflow:auto;padding:.6rem 1rem 2rem;display:flex}
.gq-in{margin:auto;width:min(94vw,640px)}
.gq-prog{text-align:center;font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;color:var(--light-blue)}
.gq-pbar{height:5px;border-radius:5px;background:rgba(191,225,255,.15);margin:.5rem 0 1.2rem;overflow:hidden}
.gq-pbar div{height:100%;background:linear-gradient(90deg,var(--light-blue),var(--gold));transition:width .4s}
.gq-q{font-family:var(--serif);font-style:italic;font-size:clamp(1.35rem,4.4vw,2rem);line-height:1.3;text-align:center;color:#fff;margin:0 0 1.2rem;text-shadow:0 2px 12px rgba(0,0,0,.8)}
.gq-opt{display:block;width:100%;margin:.55rem 0;padding:.9rem 1rem;text-align:left;font-family:var(--sans);font-size:clamp(.95rem,3vw,1.1rem);color:#f6fbff;cursor:pointer;
  background:rgba(14,28,64,.85);border:1px solid rgba(191,225,255,.35);border-radius:14px;transition:background .2s,transform .15s}
.gq-opt:hover{background:rgba(40,70,120,.85)}
.gq-opt.ok{background:rgba(40,130,90,.85);border-color:#9be7b8}
.gq-opt.bad{background:rgba(150,50,60,.85);border-color:#ffb0b8}
.gq-opt:disabled{cursor:default}
.gq-fb{min-height:1.6em;text-align:center;font-family:var(--serif);font-size:1.2rem;color:#f6e3a1;margin-top:.6rem}
.gq-chest{font-size:4.5rem;cursor:pointer;display:inline-block;animation:gqShake 1.6s ease-in-out infinite;filter:drop-shadow(0 0 18px rgba(230,195,106,.8))}
.gq-chest.open{animation:gqPop .8s ease both}
@keyframes gqShake{0%,100%{transform:rotate(0)}10%{transform:rotate(-8deg)}20%{transform:rotate(8deg)}30%{transform:rotate(-6deg)}40%{transform:rotate(4deg)}50%{transform:rotate(0)}}
@keyframes gqPop{0%{transform:scale(.6)}60%{transform:scale(1.35) rotate(6deg)}100%{transform:scale(1)}}
.gq-conf{position:fixed;z-index:50;pointer-events:none;animation:gqUp 2.4s ease-out forwards}
@keyframes gqUp{0%{opacity:1;transform:translateY(0) rotate(0)}100%{opacity:0;transform:translateY(-260px) rotate(300deg)}}`;

let injected = false;

export function openShell({ title, onClose } = {}) {
  if (!injected) { injected = true; document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); }
  const ov = document.createElement('div'); ov.className = 'gm-ov';
  ov.innerHTML = '<div class="gm-top"><div class="gm-title"></div><div class="gm-hud"></div><button class="gm-x" type="button" aria-label="Close">✕</button></div><div class="gm-body"></div>';
  ov.querySelector('.gm-title').textContent = title || '';
  const body = ov.querySelector('.gm-body'), hud = ov.querySelector('.gm-hud');
  document.body.appendChild(ov);

  const disposers = []; let closed = false, cardEl = null, lastHud = '';
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  window.addEventListener('keydown', onKey);

  function close() {
    if (closed) return; closed = true;
    window.removeEventListener('keydown', onKey);
    disposers.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
    ov.remove();
    if (onClose) onClose();
  }
  ov.querySelector('.gm-x').onclick = close;

  function hideCard() { if (cardEl) { cardEl.remove(); cardEl = null; } }
  /** shows a centred card; returns the text element so you can add things to it */
  function card({ title: t, html = '', buttons = [] }) {
    hideCard();
    const c = document.createElement('div'); c.className = 'gm-card';
    c.innerHTML = `<div class="gm-card-in">${t ? '<h2></h2>' : ''}<div class="gm-card-text">${html}</div><div class="gm-btns"></div></div>`;
    if (t) c.querySelector('h2').textContent = t;
    const box = c.querySelector('.gm-btns');
    buttons.forEach((b) => {
      const el = document.createElement('button'); el.type = 'button'; el.className = b.primary ? 'gold-btn' : 'pill';
      el.textContent = b.label; el.onclick = b.onClick; box.appendChild(el);
    });
    body.appendChild(c); cardEl = c;
    return c.querySelector('.gm-card-text');
  }

  return {
    body, close, card, hideCard,
    setHud(html) { if (html !== lastHud) { lastHud = html; hud.innerHTML = html; } },
    onDispose(fn) { disposers.push(fn); },
    isClosed: () => closed
  };
}
