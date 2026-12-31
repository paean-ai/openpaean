import type { DepositInfo } from '../api/credits.js';

const BASE_USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const sources = new Map([
  ['arbitrum', 42161],
  ['ethereum', 1],
  ['optimism', 10],
  ['polygon', 137],
]);

function validEvmAddress(address: string): boolean {
  return /^0x[0-9a-f]{40}$/i.test(address) && !/^0x0{40}$/i.test(address);
}

/** Explain the displayed deposit choices without opening a URL or initiating a transfer. */
export function depositGuidance(networks: DepositInfo['networks'], from?: string): string {
  const entries = Object.entries(networks);
  if (!entries.length) return 'No deposit networks available. Do not send funds.';

  const source = from?.trim().toLowerCase();
  if (!source) {
    return 'Use the deposit address for the network you are sending from. Verify the USDC contract or mint and check the minimum after fees. Deposits are detected automatically. Use --from <network> to check your network.';
  }

  const chainId = source === 'base' ? 8453 : sources.get(source);
  const direct = entries.find(([key, net]) =>
    key.toLowerCase() === source || (chainId !== undefined && net.chainId === chainId)
  );
  if (direct) {
    const [key, net] = direct;
    if (chainId && ((net.chainId != null && net.chainId !== chainId) ||
        /testnet|sepolia/i.test(net.name))) {
      return 'Conflicting network information. Verify the chain before sending funds.';
    }
    if (!net.depositAddress?.trim() || (chainId && !validEvmAddress(net.depositAddress))) {
      return 'Missing or invalid deposit address. Do not send funds.';
    }
    return `Check the USDC token and minimum for ${net.name} (${key}). Use only its matching deposit address.`;
  }

  const warning = 'Source network not listed. Do not send directly to the addresses above.';
  const base = networks.base;
  if (!sources.has(source) || base?.usdcContract?.toLowerCase() !== BASE_USDC ||
      /testnet|sepolia/i.test(base.name) ||
      (base.chainId !== undefined && base.chainId !== 8453) ||
      !validEvmAddress(base.depositAddress)) {
    return warning;
  }

  return [
    warning,
    'For native USDC, you can bridge to your own Base wallet first. Never use a deposit address as the bridge recipient.',
    'Check the minimum received after fees. Once funds arrive, send USDC on Base to the Base deposit address. Keep ETH on Base for gas.',
    `Optional Bitpont quote (third party, fees may apply): https://www.bitpont.com/bridge/${source}/usdc/base/usdc/`,
  ].join('\n');
}
