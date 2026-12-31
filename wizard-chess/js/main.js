// The menu, the panels, and the flow of a game from click to battle.
import { Board3D, Cancelled, readFen } from './board3d.js';
import { engine } from './engine.js';
import { Online } from './online.js';
import { sfx, sound, wakeSound } from './sound.js';

const $ = id => document.getElementById(id);
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const LEVELS = { easy: 'Easy bot', medium: 'Medium bot', hard: 'Difficult bot' };
const WAIT = 5 * 60; // seconds to look for an opponent
const LESSONS = [['pawn', 'Pawn'], ['rook', 'Rook'], ['knight', 'Knight'], ['bishop', 'Bishop'],
  ['queen', 'Queen'], ['king', 'King'], ['checkmate', 'Check and checkmate']];

// What is going on right now. `mode` is 'menu', 'search', 'bot', 'online' or 'tutorial'.
let mode = 'menu', state = null, mySide = 'w', level = 'medium';
let selected = null, busy = false;
let visit = 0;   // goes up on every change of screen, so late replies can be dropped
let online = null, countdown = null, lessons = null, shownStep = 0;

const board = new Board3D($('stage'), { onSquare: choose, onHover: canChoose });
const calmly = matchMedia('(prefers-reduced-motion: reduce)');
// The site header's animation switch counts too, where there is a site header.
const setCalm = () => { board.calm = window.toggleMotion ? !document.documentElement.classList.contains('motion') : calmly.matches; };
setCalm();
calmly.addEventListener('change', setCalm);
document.addEventListener('motionchange', setCalm);
board.onCursor = name => {
  const letter = state && readFen(state.fen)[name];
  say(letter ? `${name}, ${letter === letter.toUpperCase() ? 'light' : 'dark'} ${NAMES[letter.toLowerCase()]}` : name);
};

const say = text => { $('live').textContent = text; };

function show(section) {
  for (const id of ['menu', 'search', 'game', 'tutorial']) $(id).hidden = id !== section;
  document.querySelector('main').classList.toggle('playing', section === 'game' || section === 'tutorial');
  $('panel').scrollTop = 0;
  $('view').hidden = section !== 'game' && section !== 'tutorial'; // the battle on the front page has its own camera
}

// Start something new, abandoning whatever was going on.
function enter(newMode) {
  mode = newMode;
  selected = null;
  busy = false;
  state = null;
  clearInterval(countdown);
  setClock(null);
  if (online && newMode !== 'online' && newMode !== 'search') {
    online.close();
    online = null;
  }
  board.clearMarks();
  $('resign').textContent = 'Resign';
  return ++visit;
}

// Ask Python, showing that it is loading if this is the first time.
async function ask(what, details) {
  if (!ask.ready) $('loading').textContent = 'Waking the armies. The first time takes a few seconds…';
  try {
    const reply = await engine.ask(what, details);
    ask.ready = true;
    $('loading').textContent = '';
    return reply;
  } catch (error) {
    $('loading').textContent = 'The game engine could not load. Check your connection, then try again.';
    throw error;
  }
}

// Run a piece of the game; being interrupted by a new screen is normal.
async function run(task) {
  try { await task(); } catch (error) {
    if (!(error instanceof Cancelled)) console.error(error);
  }
}

// ---------- choosing and moving pieces ----------

const myTurn = () => state && !busy && !state.over && state.turn === mySide;

// Only the easy bot and the tutorial show where a piece can go.
const showsMoves = () => mode === 'tutorial' || (mode === 'bot' && level === 'easy');

function canChoose(name) {
  return myTurn() && Boolean(state.legal[name] || (showsMoves() && selected && state.legal[selected]?.includes(name)));
}

function select(name) {
  selected = name;
  const targets = name ? state.legal[name] : [], there = state ? readFen(state.fen) : {};
  board.mark('selected', name ? [name] : []);
  board.targets = targets;
  const enPassant = t => name && /p/i.test(there[name]) && t[0] !== name[0];
  const shown = showsMoves() ? targets : [];
  board.mark('capture', shown.filter(t => there[t] || enPassant(t)));
  board.mark('move', shown.filter(t => !there[t] && !enPassant(t)));
  board.mark('hint');
  if (name) say(`${NAMES[there[name].toLowerCase()]} on ${name} ${shown.length ? `can move to ${shown.join(', ')}` : 'selected'}`);
}

const REFUSED = 'That piece cannot move there. Your move.';

async function choose(name) {
  wakeSound();
  if (!myTurn()) return;
  if (selected && state.legal[selected]?.includes(name)) {
    const from = selected, letter = readFen(state.fen)[from], here = visit;
    let uci = from + name;
    if (letter.toLowerCase() === 'p' && '18'.includes(name[1])) {
      const piece = await askPromotion();
      if (!piece || here !== visit || !myTurn()) return;
      uci += piece;
    }
    select(null);
    play(uci);
  } else {
    const refused = selected && name !== selected && !state.legal[name];
    select(state.legal[name] && name !== selected ? name : null);
    if (refused && !showsMoves()) {
      $('status').textContent = REFUSED;
      say($('status').textContent);
    } else if ($('status').textContent === REFUSED) refresh();
  }
}

function askPromotion() {
  const dialog = $('promotion');
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true }));
}
$('promotion').addEventListener('click', e => { if (e.target.value) $('promotion').close(e.target.value); });

function play(uci) {
  busy = true;
  if (mode === 'online') return online.send({ type: 'move', uci });
  const here = visit;
  run(async () => {
    const reply = await ask('move', { uci });
    if (here !== visit) return;
    setClock(reply.state?.clock);
    if (mode === 'tutorial') return lessonMoved(reply);
    // Let the bot start thinking while the move is still being acted out.
    const answer = reply.state?.over ? null : ask('bot');
    answer?.catch(() => {});
    await perform(reply);
    if (answer) await botMoves(answer, here);
  });
}

async function botMoves(answer, here = visit) {
  busy = true;
  const reply = await answer;
  if (here !== visit) return;
  setClock(reply.state.clock);
  if (reply.tookBack) { // the bot thinks better of its last move
    busy = true;
    $('status').textContent = 'The bot takes its last move back.';
    say('The bot takes its last move back.');
    sfx.rewind(reply.state.takeBacks.bot);
    await board.wait(900);
    board.setPosition(reply.tookBack.fen);
    board.clearMarks();
    await board.wait(700);
    if (here !== visit) return;
  }
  await perform(reply);
  if (here === visit && reply.tookBack && !state.over) $('status').textContent = `The bot took its move back and played ${reply.event.san}. ${$('status').textContent}.`;
  if (here === visit) await startMyClock();
}

// Act out a move, then bring the panel up to date.
async function perform({ event, state: after }) {
  busy = true;
  const here = visit;
  board.clearMarks();
  if (event) {
    say(`${event.piece === event.piece.toUpperCase() ? 'Light' : 'Dark'} plays ${event.san}`);
    await board.act(event);
    if (here !== visit) return;
    board.mark('last', [event.from, event.to]);
  }
  state = after;
  busy = false;
  refresh();
  if (state.check) board.mark('check', [state.check]);
  if (state.over && $('promotion').open) $('promotion').close();
  if (event && state.clock && !state.over && state.history.length === (mySide === 'w' ? 79 : 80)) {
    sfx.chime();
    $('status').textContent = `That was your 40th move, so you gain 30 minutes. ${$('status').textContent}.`;
  }
  if (state.over) await board.finale(state.status === 'checkmate' ? state.winner : null);
}

// ---------- the clock ----------
// Python keeps the real time (engine/clock.py). This only counts down between
// the readings it sends: { w, b, turn, running, free }.

let clock = null, ticked = null;
let rung = 0; // the last warning bell: 2 at five minutes, 1 at one minute

function setClock(reading) {
  $('clocks').hidden = !reading;
  if (!reading) {
    rung = 0;
    sound.set('tense', false);
  }
  clock = reading ? { ...reading, read: performance.now() } : null;
  showClock();
}

function timeLeft(side) {
  if (!clock.running || side !== clock.turn) return clock[side];
  return Math.max(0, clock[side] - Math.max(0, (performance.now() - clock.read) / 1000 - clock.free));
}

function clockText(seconds) {
  if (seconds < 10) return `0:0${(Math.floor(seconds * 10) / 10).toFixed(1)}`;
  const s = Math.ceil(seconds), two = n => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

function showClock() {
  if (!clock) return;
  for (const [id, side] of [['my-clock', mySide], ['their-clock', mySide === 'w' ? 'b' : 'w']]) {
    const left = timeLeft(side), mine = clock.turn === side && !state?.over;
    $(id).lastElementChild.textContent = clockText(left);
    $(id).className = !mine ? '' : left < 30 ? 'low' : 'running';
  }
  const left = timeLeft(clock.turn);
  if (clock.turn === mySide) warn(left);
  else sound.set('tense', false);
  // Online, the server calls time. Against a bot, ask Python to.
  if (left === 0 && clock.running && mode === 'bot' && !busy) callTime();
}
setInterval(showClock, 100);

// My own time is getting short: a bell at five minutes and at one, then ticking.
function warn(left) {
  const counting = clock.running && left > 0 && !state?.over;
  sound.set('tense', counting && left <= 30);
  if (!counting) return;
  const mark = left <= 60 ? 1 : left <= 300 ? 2 : 0;
  if (mark && (!rung || mark < rung)) {
    rung = mark;
    sfx.bell(mark === 1 ? 2 : 1);
    say(mark === 1 ? 'You have less than a minute left.' : 'You have less than five minutes left.');
  } else if (left > 360) rung = 0; // time was added, so the bells may ring again
  const second = Math.ceil(left);
  if (second <= 30 && second !== ticked) sfx.tick(second);
  ticked = second;
}

function callTime() {
  busy = true;
  const here = visit;
  run(async () => {
    const reply = await ask('flag');
    if (here !== visit) return;
    setClock(reply.state.clock);
    await perform(reply);
  });
}

async function startMyClock() {
  if (!clock || state.over) return;
  const here = visit, turns = state.history.length, reply = await ask('ready');
  if (here === visit && state.history.length === turns && !busy) setClock(reply.state.clock);
}

// ---------- the panel during a game ----------

const REASONS = {
  'stalemate': 'Stalemate. No legal move is left, so it is a draw.',
  'fifty-move rule': 'A draw: fifty moves without a capture or a pawn move.',
  'threefold repetition': 'A draw: the same position came up three times.',
  'time': 'Time ran out, but a king by himself cannot win, so it is a draw.',
  'insufficient material': 'A draw: neither army has enough left to give checkmate.',
};

function refresh() {
  if (!state) return;
  const { over, status, winner, turn, check, history } = state;
  let line;
  if (!over) line = (turn === mySide ? 'Your move' : 'Your opponent is thinking') + (check ? '. Check!' : '');
  else if (status === 'checkmate') line = winner === mySide ? 'Checkmate. You win.' : 'Checkmate. You lose.';
  else if (status === 'resignation') line = winner === mySide ? 'Your opponent gave up. You win.' : 'You resigned.';
  else if (status === 'time' && winner) line = winner === mySide ? 'Your opponent ran out of time. You win.' : 'You ran out of time. You lose.';
  else line = REASONS[status];
  $('status').textContent = line;
  if (over) say(line);

  $('moves').replaceChildren(...Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => {
    const li = document.createElement('li');
    li.append(...[`${i + 1}.`, history[i * 2], history[i * 2 + 1] ?? ''].map(text => {
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    }));
    return li;
  }));
  $('moves').scrollTop = $('moves').scrollHeight;

  // Enemy pieces that are missing from the board.
  const left = Object.values(readFen(state.fen)), full = { q: 1, r: 2, b: 2, n: 2, p: 8 };
  const enemy = kind => mySide === 'w' ? kind : kind.toUpperCase();
  $('taken').textContent = Object.entries(full).map(([kind, count]) =>
    ({ q: '♛', r: '♜', b: '♝', n: '♞', p: '♟\uFE0E' })[kind].repeat(Math.max(0, count - left.filter(p => p === enemy(kind)).length))).join('');

  const allowed = state.takeBacks?.player; // a number, or null for no limit
  $('hint').hidden = mode === 'online' || level !== 'easy';
  $('undo').hidden = mode === 'online' || level === 'hard';
  $('undo').textContent = allowed == null ? 'Take back' : `Take back (${allowed})`;
  $('hint').disabled = !myTurn();
  $('undo').disabled = busy || allowed === 0 || status === 'time' || history.length < (mySide === 'w' ? 2 : 3);
  $('resign').disabled = over;
  $('again').hidden = $('leave').hidden = !over;
}

$('hint').onclick = () => run(async () => {
  const here = visit;
  $('hint').disabled = true;
  const { hint } = await ask('hint');
  if (here !== visit || !hint) return;
  $('hint').disabled = false;
  if (myTurn()) {
    select(null);
    board.mark('hint', [hint.slice(0, 2), hint.slice(2, 4)]);
    say(`Hint: ${hint.slice(0, 2)} to ${hint.slice(2, 4)}`);
  }
});

$('undo').onclick = () => run(async () => {
  if (busy) return;
  busy = true;
  const here = visit, count = state.turn === mySide ? 2 : 1;
  const reply = await ask('undo', { count });
  if (here !== visit) return;
  state = reply.state;
  sfx.rewind(state.takeBacks?.player);
  setClock(state.clock);
  selected = null;
  busy = false;
  board.setPosition(state.fen);
  board.clearMarks();
  if (state.check) board.mark('check', [state.check]);
  refresh();
});

let sure; // resigning takes two clicks
$('resign').onclick = () => {
  const button = $('resign');
  if (button.textContent === 'Resign') {
    button.textContent = 'Really?';
    clearTimeout(sure);
    sure = setTimeout(() => { button.textContent = 'Resign'; }, 3000);
    return;
  }
  button.textContent = 'Resign';
  if (mode === 'online') return online.send({ type: 'resign' });
  if (!state || state.over) return;
  const here = ++visit; // drop any bot move still on its way
  run(async () => {
    const reply = await ask('resign', { side: mySide });
    if (here !== visit) return;
    setClock(reply.state.clock);
    board.setPosition(reply.state.fen);
    await perform(reply);
  });
};
$('again').onclick = () => mode === 'online' ? findOpponent() : startBot(level);
$('leave').onclick = $('lesson-leave').onclick = openMenu;

// ---------- playing a bot ----------

function startBot(chosen, note = '') {
  const here = enter('bot');
  level = chosen;
  show('game');
  $('opponent').textContent = LEVELS[level];
  $('status').textContent = 'Setting up the board';
  $('moves').replaceChildren();
  $('taken').textContent = '';
  $('again').hidden = $('leave').hidden = true;
  $('hint').hidden = level !== 'easy';
  $('undo').hidden = level === 'hard';
  for (const id of ['hint', 'undo', 'resign']) $(id).disabled = true;
  board.setPosition(START);
  board.look(mySide);
  run(async () => {
    const reply = await ask('new', { level });
    if (here !== visit) return;
    state = reply.state;
    setClock(state.clock);
    refresh();
    if (note) $('status').textContent = `${note} ${$('status').textContent}.`;
    if (mySide === 'b') await botMoves(ask('bot'));
    else await startMyClock();
  });
}

$('levels').onclick = e => {
  if (!e.target.dataset.level) return;
  wakeSound();
  mySide = document.querySelector('[name=side]:checked').value;
  startBot(e.target.dataset.level);
};

// ---------- playing online ----------

const handlers = {
  start(message) {
    enter('online');
    mySide = message.side;
    state = message.state;
    show('game');
    setClock(state.clock);
    $('opponent').textContent = message.opponent;
    board.setPosition(state.fen);
    board.look(mySide);
    refresh();
    $('status').textContent += `. You are ${message.you}, with the ${mySide === 'w' ? 'light' : 'dark'} army.`;
    sfx.chime();
  },
  waiting() { if (mode === 'search') $('search-note').textContent = 'Connected. You will be seated as soon as someone else joins.'; },
  update(message) { setClock(message.state.clock); queue(message); },
  refused(message) {
    state = message.state;
    setClock(state.clock);
    busy = false;
    board.setPosition(state.fen);
    refresh();
  },
  opponent_away({ seconds }) { $('status').textContent = `Your opponent lost their connection. They have ${Math.round(seconds)} seconds to return.`; },
  opponent_back() { refresh(); },
  gone() {
    if (mode !== 'online') return;
    enter('online');
    $('status').textContent = 'This game is no longer on the server.';
    $('resign').disabled = true;
    $('again').hidden = $('leave').hidden = false;
  },
  lost() {
    if (mode === 'search') $('search-note').textContent = 'The match server is not answering yet. Still trying…';
    if (mode === 'online' && !state?.over) $('status').textContent = 'Connection lost. Reconnecting…';
  },
};

let line = Promise.resolve(); // online moves are acted out one at a time
function queue(message) {
  const here = visit;
  line = line.then(() => here === visit ? run(() => perform(message)) : null);
}

function findOpponent() {
  const here = enter('search');
  online?.close();
  online = new Online(handlers);
  show('search');
  const reachable = Boolean(Online.address);
  $('search-note').textContent = reachable
    ? 'Connecting to the match server. If it has been asleep, this can take a minute.'
    : 'Online matches need the Python match server, and this copy of the page is not connected to one. The countdown and the bot taking over still work.';
  const until = Date.now() + WAIT * 1000;
  const tick = () => {
    const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    if (left <= 10 && left > 0 && left !== ticked) sfx.tick(left);
    ticked = left;
    $('countdown').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    if (left === 0 && here === visit) seatBot('Nobody turned up, so the bot sat down.');
  };
  tick();
  countdown = setInterval(tick, 500);
  if (reachable) online.open({ type: 'find' });
}

// The server supplies the bot if we are connected; otherwise this browser does.
function seatBot(note) {
  clearInterval(countdown);
  if (online?.connected) return online.send({ type: 'bot_now' });
  mySide = Math.random() < 0.5 ? 'w' : 'b';
  startBot('medium', note);
}

$('find').onclick = () => { wakeSound(); findOpponent(); };
$('bot-now').onclick = () => seatBot('');
$('cancel').onclick = openMenu;

// ---------- the tutorial ----------

function startLesson(id, step = 0) {
  const here = enter('tutorial');
  mySide = 'w';
  show('tutorial');
  $('lesson-name').textContent = LESSONS.find(l => l[0] === id)[1];
  $('task').textContent = 'Setting up the board';
  $('task').className = '';
  for (const button of document.querySelectorAll('#lessons-again button')) button.toggleAttribute('aria-current', button.dataset.lesson === id);
  run(async () => {
    lessons ??= (await ask('lessons')).lessons;
    const reply = await ask('lesson', { id, step });
    if (here !== visit) return;
    const about = lessons.find(l => l.id === id);
    $('rules').replaceChildren(...about.rules.map(text => Object.assign(document.createElement('li'), { textContent: text })));
    $('tip').textContent = about.tip;
    state = reply.state;
    board.setPosition(state.fen);
    board.look('w');
    showExercise();
  });
}

function showExercise() {
  const { step, steps, text, targets, done, failed } = state.lesson;
  shownStep = step;
  board.mark('goal', targets);
  board.mark('check', state.check ? [state.check] : []);
  $('steps').replaceChildren(...Array.from({ length: steps }, (_, i) =>
    Object.assign(document.createElement('i'), { className: i < step || (i === step && done) ? 'done' : i === step ? 'now' : '' })));
  $('task').textContent = done ? (step + 1 < steps ? 'Well done.' : 'Well done. You know this piece now.') : failed ?? text;
  $('task').className = done ? 'good' : '';
  $('next').hidden = !done && !failed;
  $('next').textContent = failed ? 'Try again' : step + 1 < steps ? 'Next exercise' : 'Practise freely';
  $('free').hidden = step >= steps;
}

async function lessonMoved(reply) {
  busy = true;
  const here = visit;
  board.clearMarks();
  board.mark('goal', state.lesson.targets);
  await board.act(reply.event);
  if (here !== visit) return;
  state = reply.state;
  busy = false;
  showExercise();
  if (state.lesson.done) {
    sfx.chime();
    if (state.lesson.goal === 'mate') await board.finale('w');
  }
}

$('next').onclick = () => startLesson(state.lesson.id, shownStep + (state.lesson.failed ? 0 : 1));
$('reset').onclick = () => { if (state) startLesson(state.lesson.id, shownStep); };
$('free').onclick = () => { if (state) startLesson(state.lesson.id, 99); };
for (const list of [$('lessons'), $('lessons-again')]) {
  list.append(...LESSONS.map(([id, name]) => {
    const button = Object.assign(document.createElement('button'), { textContent: name });
    button.dataset.lesson = id;
    button.onclick = () => { wakeSound(); startLesson(id); };
    return button;
  }));
}

// ---------- the menu, with a game playing itself behind it ----------

function openMenu() {
  const here = enter('menu');
  show('menu');
  board.setPosition(START);
  $('view').setAttribute('aria-pressed', false);
  board.look('w', false);
  if (board.calm) return;
  run(async () => {
    const demo = await (await fetch(new URL('demo-game.json', import.meta.url))).json();
    while (here === visit) {
      await board.wait(900);
      for (const event of demo) {
        await board.act(event);
        await board.wait(350);
      }
      await board.wait(2500);
      board.setPosition(START);
    }
  });
}

// ---------- the buttons over the board ----------

const toggle = (id, change) => {
  $(id).onclick = () => {
    const on = $(id).getAttribute('aria-pressed') !== 'true';
    $(id).setAttribute('aria-pressed', on);
    change(on);
  };
};
toggle('view', on => {
  if (board.away) board.fromAbove = on; // takes effect when the close-up ends
  else board.look(board.side, on);
});
$('zoom-in').onclick = () => board.zoom(1);
$('zoom-out').onclick = () => board.zoom(-1);
board.onZoom = (nearest, farthest) => {
  if ($('zoom-in').disabled !== nearest) $('zoom-in').disabled = nearest;
  if ($('zoom-out').disabled !== farthest) $('zoom-out').disabled = farthest;
};
toggle('pace', on => { board.speed = on ? 3 : 1; });
$('music').setAttribute('aria-pressed', sound.music);
toggle('music', on => sound.set('music', on));
$('effects').setAttribute('aria-pressed', sound.effects);
toggle('effects', on => sound.set('effects', on));

openMenu();
if (Online.hasSeat) { // the page was reloaded in the middle of an online game
  online = new Online(handlers);
  online.open(null);
}
engine.start().then(() => { ask.ready = true; }, () => {}); // get Python ready while the menu is up
