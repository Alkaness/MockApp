// Preloaded into `next start` during e2e (AC-501): records every
// TCP connection that leaves the machine; net-teardown.ts fails the run if any happened.
import { appendFileSync } from 'node:fs';
import net from 'node:net';

const local = new Set(['localhost', '127.0.0.1', '::1', '', undefined]);
const connect = net.Socket.prototype.connect;

net.Socket.prototype.connect = function (...args) {
  // Node passes (options), (port, host) or an internal [options, callback] array.
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const target =
    typeof first === 'object' && first !== null
      ? first
      : typeof first === 'string' && Number.isNaN(Number(first))
        ? { path: first }
        : { port: first, host: args[1] };
  if (!target.path && !local.has(target.host)) {
    appendFileSync(
      process.env.NET_GUARD_LOG,
      `${target.host}:${target.port}\n`,
    );
  }
  return connect.apply(this, args);
};
