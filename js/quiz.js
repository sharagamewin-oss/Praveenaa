import { openShell } from './gameshell.js';

const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/** Game 3: the Praveenaa Quiz. Questions come from config.quizQuestions. */
export function playQuiz(ctx, { onResult, onClose }) {
  const { config, audio, store } = ctx, nick = config.nickname;
  const all = (config.quizQuestions || []).filter((q) => q && q.q && Array.isArray(q.options) && q.options.length > 1);
  const cfg = config.quizSettings || {}, perRound = cfg.questionsPerRound || 10, pts = cfg.pointsPerCorrect || 10;
  const shell = openShell({ title: `The ${nick} Quiz`, onClose });
  if (!all.length) { shell.card({ title: 'No questions yet', html: 'Add some questions to <b>quizQuestions</b> in config.js ✨', buttons: [{ label: 'Close', primary: true, onClick: shell.close }] }); return; }

  let round = [], i = 0, score = 0, locked = false, timer = 0;
  shell.onDispose(() => clearTimeout(timer));
  const wrap = document.createElement('div'); wrap.className = 'gq'; shell.body.appendChild(wrap);
  const hudOf = () => shell.setHud(`<span>🏆 ${score} / ${round.length * pts}</span>`);

  function begin() {
    shell.hideCard(); score = 0; i = 0;
    round = shuffle(all).slice(0, Math.min(perRound, all.length)).map((q) => ({ q: q.q, opts: shuffle(q.options.map((t, k) => ({ t, ok: k === (q.answer || 0) }))) }));
    show();
  }
  function show() {
    locked = false; hudOf();
    const q = round[i];
    wrap.innerHTML = `<div class="gq-in"><div class="gq-prog">Question ${i + 1} of ${round.length}</div><div class="gq-pbar"><div></div></div><p class="gq-q"></p><div class="gq-opts"></div><div class="gq-fb"></div></div>`;
    wrap.querySelector('.gq-pbar div').style.width = (i / round.length) * 100 + '%';
    wrap.querySelector('.gq-q').textContent = q.q;
    const box = wrap.querySelector('.gq-opts'), fb = wrap.querySelector('.gq-fb');
    q.opts.forEach((o) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gq-opt'; b.textContent = o.t; box.appendChild(b);
      b.onclick = () => {
        if (locked) return; locked = true;
        const btns = [...box.children]; btns.forEach((x, k) => { x.disabled = true; if (q.opts[k].ok) x.classList.add('ok'); });
        if (o.ok) { score += pts; audio.chime(); fb.textContent = ['Yes! ✨', 'You know her so well!', 'Perfect! 💙', 'Correct!'][i % 4]; }
        else { b.classList.add('bad'); audio.tone(196, 0.35, 'sine', 0.1); fb.textContent = 'Oops! The right answer is highlighted.'; }
        hudOf();
        timer = setTimeout(() => { i++; if (i < round.length) show(); else finish(); }, 1400);
      };
    });
  }
  function finish() {
    wrap.innerHTML = ''; const max = round.length * pts, pct = score / max;
    onResult({ score, max });
    const best = (store.state.scores && store.state.scores.quizBest) || score;
    const tiers = config.games?.quizRewards || [
      { min: 0.9, title: 'Legendary Royal Scholar 👑', text: `Wow, ${nick}! A perfect-ish score. You know yourself better than the castle does!` },
      { min: 0.6, title: 'Wonderful Adventurer ✨', text: `Beautiful work, ${nick}! The castle is very impressed.` },
      { min: 0, title: 'Brave Beginner 🌙', text: `Every great adventurer starts somewhere, ${nick}! Try again to open an even bigger reward.` }
    ];
    const tier = tiers.find((t) => pct >= t.min) || tiers[tiers.length - 1];
    const txt = shell.card({
      title: `You scored ${score} / ${max}`,
      html: `<div class="gq-chest" role="button" tabindex="0">🧰</div><br>A reward chest has appeared!<br><small>Best: ${Math.max(best, score)} / ${max}</small>`,
      buttons: [{ label: 'Play again', onClick: begin }, { label: 'Close', primary: true, onClick: shell.close }]
    });
    const chest = txt.querySelector('.gq-chest');
    const open = () => {
      if (chest.classList.contains('open')) return;
      chest.classList.add('open'); chest.textContent = '🎁'; audio.chime(); audio.sparkle();
      txt.innerHTML = `<div class="gq-chest open">🎁</div><br><b>${tier.title}</b><br>${tier.text}`;
      for (let k = 0; k < 24; k++) {
        const s = document.createElement('span'); s.className = 'gq-conf'; s.textContent = ['✨', '💙', '⭐', '🤍', '🍫'][k % 5];
        s.style.left = 10 + Math.random() * 80 + 'vw'; s.style.top = 60 + Math.random() * 30 + 'vh'; s.style.fontSize = 16 + Math.random() * 20 + 'px'; s.style.animationDelay = Math.random() * 0.6 + 's';
        document.body.appendChild(s); setTimeout(() => s.remove(), 3200);
      }
    };
    chest.onclick = open; chest.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') open(); };
  }

  shell.card({
    title: `The ${nick} Quiz`,
    html: `How well does the castle know you, ${nick}? Answer ${Math.min(perRound, all.length)} questions, earn <b>${pts} points</b> for each right answer and win a reward chest!`,
    buttons: [{ label: 'Begin ✨', primary: true, onClick: begin }, { label: 'Not now', onClick: shell.close }]
  });
}
