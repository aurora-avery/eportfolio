// The connection to the match server (server/app.py).

// A free host may shut down a server it hears nothing from for a while, and a
// long think is quiet. So say something every few minutes during a game.
const KEEP_AWAKE = 4 * 60 * 1000;

// Put your server's address here once it is running, for example
// 'wss://my-wizard-chess.onrender.com/ws'. A page handed out by a match
// server itself (or run on your own computer) uses that server instead.
const MATCH_SERVER = 'wss://aurora-wizard-chess.onrender.com/ws';

function serverAddress() {
  const { hostname, host, protocol } = location;
  const ownServer = ['localhost', '127.0.0.1'].includes(hostname) || hostname.endsWith('.onrender.com');
  return ownServer ? `${protocol === 'https:' ? 'wss' : 'ws'}://${host}/ws` : MATCH_SERVER || null;
}

const KEY = 'wizard-chess-seat';
const seat = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(token) { try { token ? sessionStorage.setItem(KEY, token) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

export class Online {
  // on: { start, update, refused, opponent_away, opponent_back, gone, waiting, lost }
  constructor(on) {
    this.on = on;
    this.pulse = setInterval(() => {
      if (!this.connected || !seat.get()) return;
      this.send({ type: 'awake' }); // the server ignores this
      fetch(serverAddress().replace(/^ws/, 'http').replace(/ws$/, 'health'), { mode: 'no-cors' }).catch(() => {});
    }, KEEP_AWAKE);
  }

  static get address() { return serverAddress(); }
  static get hasSeat() { return Boolean(serverAddress() && seat.get()); }
  get connected() { return this.socket?.readyState === WebSocket.OPEN; }

  // Keep trying until the server answers: a free host may need a minute to wake.
  open(first) {
    this.closed = false;
    const address = serverAddress();
    if (!address) return;
    const socket = this.socket = new WebSocket(address);
    socket.onopen = () => this.send(seat.get() ? { type: 'rejoin', token: seat.get() } : first);
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.type === 'start') {
        seat.set(message.token);
        first = null; // from now on, reconnecting means coming back to this game
      }
      if (message.type === 'gone') {
        seat.set(null);
        if (first) return this.send(first);
      }
      if (message.state?.over) seat.set(null);
      this.on[message.type]?.(message);
    };
    socket.onclose = () => {
      if (this.closed || this.socket !== socket || !(first || seat.get())) return;
      this.on.lost?.();
      this.retry = setTimeout(() => this.open(first), 3000);
    };
  }
  send(message) { if (this.connected) this.socket.send(JSON.stringify(message)); }
  close() {
    this.closed = true;
    clearTimeout(this.retry);
    clearInterval(this.pulse);
    seat.set(null);
    this.socket?.close();
  }
}
