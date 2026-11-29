const dns = require('node:dns').promises;
const ipaddr = require('ipaddr.js');

function publicAddress(value, ipv4Only = false) {
  try {
    const address = ipaddr.process(value);
    if (address.range() !== 'unicast') return false;
    if (address.kind() === 'ipv4') return true;
    return !ipv4Only && address.match(ipaddr.parse('2000::'), 3);
  } catch { return false; }
}

async function resolvePublic(hostname, { ipv4Only = false, timeout = 5000, signal } = {}) {
  const deadline = AbortSignal.timeout(Math.max(1, timeout));
  const abort = signal ? AbortSignal.any([signal, deadline]) : deadline;
  let cancel;
  try {
    const addresses = await Promise.race([
      dns.lookup(hostname, { all: true, ...(ipv4Only && { family: 4 }) }),
      new Promise((_, reject) => {
        cancel = () => reject(new Error('The website address lookup was stopped.'));
        if (abort.aborted) cancel();
        else abort.addEventListener('abort', cancel, { once: true });
      }),
    ]);
    if (!addresses.length || addresses.some(item => !publicAddress(item.address, ipv4Only))) throw new Error('Only public internet addresses are allowed.');
    return addresses;
  } finally { if (cancel) abort.removeEventListener('abort', cancel); }
}

module.exports = { publicAddress, resolvePublic };
