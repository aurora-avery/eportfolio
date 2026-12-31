// Starts Python in the browser and loads the engine/ folder into it.
// Brython translates Python to JavaScript, so there is nothing to install.
const FILES = ['__init__', 'board', 'bot', 'clock', 'game', 'lessons', 'bridge'];

async function bootPython(root, loadScript) {
  const sources = Promise.all(FILES.map(async name => {
    const reply = await fetch(`${root}engine/${name}.py`);
    if (!reply.ok) throw new Error(`could not load ${name}.py`);
    return [name, await reply.text()];
  }));
  sources.catch(() => {}); // reported below, once Brython is up
  await loadScript(root + 'vendor/brython.min.js');
  await loadScript(root + 'vendor/brython_stdlib.js');
  if (typeof brython === 'function') brython({ debug: 0 });

  // Hand Brython the files as the package "engine", so imports just work.
  const modules = {};
  for (const [name, text] of await sources) {
    if (name === '__init__') modules.engine = ['.py', text, [], true];
    else modules[`engine.${name}`] = ['.py', text, []];
  }
  __BRYTHON__.update_VFS(modules);
  __BRYTHON__.runPythonSource(
    'from engine.bridge import handle\nfrom browser import self as page\npage.askPython = handle', 'start');
  return self.askPython;
}
