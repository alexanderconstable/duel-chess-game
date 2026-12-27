/* Which key or mouse button does what in a fight, and the screen for changing them. Every action has two places, so a key can have a spare.
   Codes are the browser's own (KeyQ, Space) plus Mouse0 to Mouse4 for the mouse. Two players on one keyboard keep their fixed keys. */
const ACTIONS = [['up', 'Walk forward'], ['down', 'Walk back'], ['left', 'Walk left'], ['right', 'Walk right'], ['leanl', 'Lean left'], ['leanr', 'Lean right'], ['fire', 'Shoot'], ['scope', 'Scope'], ['dash', 'Dash'], ['use1', 'First ability'], ['use2', 'Second ability'], ['use3', 'Third ability'], ['use4', 'King\u2019s move (Spring)']];
const KEYSET = { up: ['KeyW', ''], down: ['KeyS', ''], left: ['KeyA', ''], right: ['KeyD', ''], leanl: ['KeyQ', ''], leanr: ['KeyE', ''], fire: ['Mouse0', 'KeyJ'], scope: ['Mouse2', 'KeyC'], dash: ['Space', 'ShiftLeft'], use1: ['KeyF', ''], use2: ['KeyR', ''], use3: ['KeyX', ''], use4: ['KeyG', ''] };
const LOOKKEYS = { ArrowUp: 'tiltup', ArrowDown: 'tiltdown', ArrowLeft: 'turnl', ArrowRight: 'turnr' }; // look round without a mouse, unless the player gives an arrow another job
const KEYWORDS = { Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Side button', Mouse4: 'Side button 2', CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Backquote: '`', Backslash: '\\', IntlBackslash: '\\', Comma: ',', Period: '.', Slash: '/', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter' };
const Keys = {
  set: {}, map: {}, sheet: null, wait: null, eat: '', changed: () => {}, // eat: the key just picked, ignored until it is let go
  /* saved: what the player chose before. Anything odd in it is left out, and a key can only have one job. */
  load(saved) { const used = new Set(); this.set = {}; for (const [a] of ACTIONS) this.set[a] = [0, 1].map(n => { const own = Array.isArray(saved?.[a]), c = own ? saved[a][n] : saved && JSON.stringify(saved).includes(`"${KEYSET[a][n]}"`) ? '' : KEYSET[a][n]; if (typeof c !== 'string' || !c || c.length > 24 || this.taken(c) || used.has(c)) return ''; used.add(c); return c; }); this.draw(); },
  /* Keys a page must not take, because the browser or the game needs them. */
  taken(c) { return c === 'Escape' ? 'Escape always pauses the game.' : /^(Control|Alt|Meta|OS|ContextMenu)/.test(c) ? 'The browser uses that key. With W it could close the game.' : /^F\d+$/.test(c) || !/^(Key[A-Z]|Digit\d|Numpad\w+|Arrow\w+|Shift\w+|Mouse[0-4]|Space|Enter|Tab|Backspace|CapsLock|Insert|Delete|Home|End|Page\w+|Minus|Equal|Bracket\w+|Semicolon|Quote|Back\w+|Intl\w+|Comma|Period|Slash)$/.test(c) ? 'The browser uses that key. Pick another one.' : ''; },
  name(c) { return !c ? '' : /^Mouse|^Shift|^Arrow|^Space/.test(c) ? KEYWORDS[c] : this.sheet?.get(c)?.toUpperCase() || KEYWORDS[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num '); },
  /* The key to show for an action (short: for the small buttons), and all of them in words. */
  tip(a) { const [x, y] = this.set[a]; return this.name(x || y); },
  short(a) { return this.tip(a).replace(/^(\w)\w+ click$/, '$1 click').replace(/^Side button/, 'Side').replace(/^\w+ Shift$/, 'Shift').replace(/^(\w+) arrow$/, (m, d) => ({ Up: '\u2191', Down: '\u2193', Left: '\u2190', Right: '\u2192' })[d]); },
  say(a) { return this.set[a].filter(Boolean).map(c => /^Mouse/.test(c) ? this.name(c).toLowerCase() : this.name(c)).join(' or ') || 'no key yet'; },
  walk() { return ['up', 'left', 'down', 'right'].map(a => this.tip(a) || '?').join(', '); },
  draw() { this.map = { ...LOOKKEYS }; for (const [a] of ACTIONS) for (const c of this.set[a]) if (c) this.map[c] = a; for (const b of document.querySelectorAll('#pad [data-a],#leans [data-a]')) b.querySelector('kbd').textContent = this[b.closest('#pad') ? 'tip' : 'short'](b.dataset.a); },
  /* Give a key a job. If it had one already the two swap, so nothing is left without a key by surprise. Gives back what to tell the player. */
  give(a, n, c) {
    const no = this.taken(c); if (no) return no; const was = this.set[a][n], named = x => ACTIONS.find(q => q[0] === x)[1]; if (was === c) return `${named(a)} is still ${this.name(c)}.`; let more = '';
    for (const [b] of ACTIONS) { const i = this.set[b].indexOf(c); if (i < 0) continue; this.set[b][i] = was; if (b === a) break; more = was ? ` ${named(b)} is now ${this.name(was)}.` : this.set[b].some(Boolean) ? ` ${named(b)} no longer uses it.` : ` ${named(b)} has no key now, so pick one for it.`; }
    this.set[a][n] = c; this.draw(); this.changed(); return `${named(a)} is now ${this.name(c)}.${more}`;
  },
  clear(a, n) { this.set[a][n] = ''; this.draw(); this.changed(); },
  reset() { this.load(null); this.changed(); },
  html() { return `<p class="keyhelp">Click a box, then press the key or mouse button you want. For left click, click the box again. The second box is a spare, and Backspace empties a box.</p><div id="keyrows">${ACTIONS.map(([a, t]) => `<div class="${this.set[a].some(Boolean) ? '' : 'none'}"><b>${t}</b>${[0, 1].map(n => `<button type="button" data-act="${a}" data-n="${n}" aria-label="${t}, ${n ? 'spare key' : 'key'}: ${this.name(this.set[a][n]) || 'empty'}">${this.name(this.set[a][n]) || '<i>Empty</i>'}</button>`).join('')}</div>`).join('')}</div><p id="keysay" role="status"></p><button type="button" id="keyreset">Put all keys back to normal</button>`; },
  /* Listen for the next key. The screen is #dbody; it is drawn again after each change. */
  open(box, say = '') { this.wait = null; box.innerHTML = this.html(); box.querySelector('#keysay').textContent = say; box.querySelector('#keyreset').onclick = () => { this.reset(); this.open(box, 'All keys are back to normal.'); }; for (const b of box.querySelectorAll('#keyrows button')) b.onclick = () => { if (this.eat) return; this.stop(); b.classList.add('listen'); b.textContent = 'Press a key'; this.wait = { box, a: b.dataset.act, n: +b.dataset.n }; }; },
  /* Stop waiting and put the box's old text back. */
  stop() { const w = this.wait, b = w?.box.querySelector('.listen'); this.wait = null; if (b) { b.classList.remove('listen'); b.innerHTML = this.name(this.set[w.a][w.n]) || '<i>Empty</i>'; } },
  heard(c) {
    const w = this.wait; if (!w) return false; if (!w.box.querySelector('.listen')) { this.wait = null; return false; } this.eat = c; let say = ''; if (c === 'Escape') say = 'Nothing changed.'; else if (c === 'Backspace' || c === 'Delete') { this.clear(w.a, w.n); say = 'That box is empty now.'; } else say = this.give(w.a, w.n, c);
    const roll = w.box.closest('.body'), top = roll.scrollTop; this.open(w.box, say); roll.scrollTop = top; w.box.querySelector(`[data-act="${w.a}"][data-n="${w.n}"]`)?.focus({ preventScroll: true }); return true;
  }
};
/* While a box is waiting, the next key or button goes to it and nowhere else. */
{
  const drop = e => { e.preventDefault(); e.stopImmediatePropagation(); }, let_go = (e, c) => { if (c !== Keys.eat) return; drop(e); setTimeout(() => Keys.eat = '', 0); };
  addEventListener('keydown', e => { if (e.repeat ? e.code === Keys.eat : Keys.wait && Keys.heard(e.code)) drop(e); }, true);
  addEventListener('mousedown', e => { if (!Keys.wait) return; if (!e.button && !e.target.closest?.('.listen')) Keys.stop(); /* a click elsewhere means never mind */ else if (Keys.heard('Mouse' + e.button)) drop(e); }, true);
  addEventListener('keyup', e => let_go(e, e.code), true);
  addEventListener('mouseup', e => { if (e.button > 2 && Keys.map['Mouse' + e.button]) e.preventDefault(); /* side buttons would go back a page */ let_go(e, 'Mouse' + e.button); }, true);
  addEventListener('contextmenu', e => { if (document.querySelector('#keyrows') && e.target.closest?.('#dialog')) e.preventDefault(); }, true);
  addEventListener('blur', () => { Keys.eat = ''; });
}
/* Letters as printed on this keyboard, where the browser can tell. */
navigator.keyboard?.getLayoutMap?.().then(m => { Keys.sheet = m; Keys.draw(); }).catch(() => {});
Keys.load(null);
