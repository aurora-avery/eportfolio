// Runs the Python engine off the main thread, so the board never stutters
// while the bot is thinking.
importScripts('python-boot.js');
let handle;
self.onmessage = async ({ data }) => {
  try {
    if (data.boot) {
      handle = await bootPython(data.boot, src => importScripts(src));
      self.postMessage({ id: data.id, reply: '{}' });
    } else {
      self.postMessage({ id: data.id, reply: handle(data.request) });
    }
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) });
  }
};
