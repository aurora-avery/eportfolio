// Talks to the Python engine running in this browser.
//   await engine.ask('move', { uci: 'e2e4' })  ->  { event, state }

const root = new URL('../', import.meta.url).href;

function inWorker() {
  const worker = new Worker(new URL('python-worker.js', import.meta.url));
  const pending = new Map();
  let next = 0;
  const post = message => new Promise((resolve, reject) => {
    pending.set(++next, { resolve, reject });
    worker.postMessage({ id: next, ...message });
  });
  const failAll = error => { pending.forEach(p => p.reject(error)); pending.clear(); };
  worker.onmessage = ({ data }) => {
    const p = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) p?.reject(new Error(data.error));
    else p?.resolve(data.reply);
  };
  worker.onerror = e => failAll(new Error(e.message || 'worker failed'));
  return post({ boot: root }).then(() => request => post({ request }), error => { worker.terminate(); throw error; });
}

const script = src => new Promise((resolve, reject) => {
  const tag = document.createElement('script');
  tag.src = src;
  tag.onload = resolve;
  tag.onerror = () => reject(new Error(`could not load ${src}`));
  document.head.append(tag);
});

async function inPage() { // some sandboxes refuse workers
  await script(new URL('python-boot.js', import.meta.url).href);
  const handle = await window.bootPython(root, script);
  return async request => handle(request);
}

let started;
export const engine = {
  start() {
    started ??= inWorker().catch(error => {
      console.warn('Python worker unavailable, using the page instead:', error.message);
      return inPage();
    });
    started.catch(() => { started = null; }); // so "Try again" can work
    return started;
  },
  async ask(what, details = {}) {
    const send = await this.start();
    return JSON.parse(await send(JSON.stringify({ do: what, ...details })));
  },
};
