// All DOM work (loader, subtitles, black fade, dock card, countdown, toast) lives here.
export function createUI(config) {
  const $ = (id) => document.getElementById(id);
  const el = {
    loader: $('loader'), bar: $('loader-bar'), loaderText: $('loader-text'), begin: $('begin-btn'),
    fade: $('fade'), title: $('title-text'), sub: $('subtitle'), dock: $('dock-ui'),
    enter: $('enter-btn'), skip: $('skip-btn'), toast: $('toast'), count: $('countdown')
  };
  const cc = config.cinematic;
  el.title.textContent = cc.title;
  $('loader-for').textContent = `A gift for ${config.herName}`;
  $('dock-welcome').textContent = cc.dockWelcome;
  $('fool-line').textContent = cc.aprilLine;
  el.enter.textContent = cc.enterButton;
  el.begin.textContent = cc.beginButton;

  let lastFade = -1, lastTitle = -1, lastSub = null, countdownTimer = null;

  function startCountdown() {
    const [y, m, d] = String(config.birthdayDate).split('-').map(Number);
    const target = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0);                 // local midnight
    const tick = () => {
      const diff = target - new Date();
      if (!(diff > 0)) { el.count.classList.add('hidden'); clearInterval(countdownTimer); return; }
      const s = Math.floor(diff / 1000);
      $('cd-d').textContent = Math.floor(s / 86400);
      $('cd-h').textContent = Math.floor((s % 86400) / 3600);
      $('cd-m').textContent = Math.floor((s % 3600) / 60);
      $('cd-s').textContent = s % 60;
      el.count.classList.remove('hidden');
    };
    tick(); countdownTimer = setInterval(tick, 1000);
  }

  return {
    el,
    setProgress(f, label) { el.bar.style.width = Math.round(f * 100) + '%'; if (label) el.loaderText.textContent = label; },
    showBegin(cb) { el.begin.classList.remove('hidden'); el.begin.onclick = cb; },
    hideLoader() { el.loader.classList.add('done'); setTimeout(() => el.loader.classList.add('hidden'), 1300); },
    setFade(a) { if (Math.abs(a - lastFade) > 0.003) { lastFade = a; el.fade.style.opacity = a; el.fade.style.display = a <= 0.003 ? 'none' : 'block'; } },
    setTitle(a) { if (Math.abs(a - lastTitle) > 0.003) { lastTitle = a; el.title.style.opacity = a; } },
    setSubtitle(text) {
      if (text === lastSub) return; lastSub = text;
      if (text) { el.sub.textContent = text; el.sub.classList.add('show'); } else el.sub.classList.remove('show');
    },
    showDock() { startCountdown(); el.dock.classList.remove('hidden'); requestAnimationFrame(() => el.dock.classList.add('show')); },
    hideDock() { el.dock.classList.remove('show'); setTimeout(() => el.dock.classList.add('hidden'), 1700); },
    showSkip(v) { el.skip.classList.toggle('hidden', !v); },
    onEnter(cb) { el.enter.onclick = cb; },
    onSkip(cb) { el.skip.onclick = cb; },
    toast(msg, ms = 4500) { el.toast.textContent = msg; el.toast.classList.remove('hidden'); clearTimeout(el._tt); el._tt = setTimeout(() => el.toast.classList.add('hidden'), ms); }
  };
}
