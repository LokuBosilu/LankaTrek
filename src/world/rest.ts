let last = 0; const line = new MessageChannel(), waiting: (() => void)[] = []; line.port1.onmessage = () => waiting.shift()?.();
/** Long jobs call this often. When they have worked for a while it lets the browser draw and answer clicks before they go on. */
export const rest = async () => { if (performance.now() - last < 16) return; await new Promise<void>((k) => { waiting.push(k); line.port2.postMessage(0); }); last = performance.now(); };
