import { describe, expect, it } from 'bun:test';
import { depositGuidance } from './deposit-guidance.js';

const base = {
  name: 'Base (Coinbase L2)',
  depositAddress: '0x' + 'ab'.repeat(20),
  requiredConfirmations: 12,
  explorerTxUrl: '',
  usdcContract: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
};

describe('USDC deposit guidance', () => {
  it('distinguishes no deposit options from the ordinary network reminder', () => {
    expect(depositGuidance({})).toContain('Do not send');
    const text = depositGuidance({ base });
    expect(text).toContain('Use the deposit address for the network');
    expect(text).not.toContain('https://');
  });

  it('prefers a direct deposit even when the network key is an alias', () => {
    const arbitrum = { ...base, name: 'Arbitrum One', chainId: 42161 };
    for (const key of ['arbitrum', 'arb']) {
      const text = depositGuidance({ base, [key]: arbitrum }, 'Arbitrum');
      expect(text).toContain('Arbitrum One');
      expect(text).not.toContain('Bitpont');
    }
  });

  it('rejects conflicting source network data', () => {
    expect(depositGuidance({ arbitrum: { ...base, chainId: 8453 } }, 'arbitrum'))
      .toContain('Conflicting');
    expect(depositGuidance({ base: { ...base, chainId: 84532 } }, 'base')).toContain('Conflicting');
    expect(depositGuidance({ base: { ...base, depositAddress: '' } }, 'base')).toContain('Do not send');
    expect(depositGuidance({ base: { ...base, depositAddress: '0x' + '0'.repeat(40) } }, 'base'))
      .toContain('Do not send');
  });

  it('avoids links for unrecognized sources or unsuitable destinations', () => {
    for (const from of ['base', 'arbitrum-sepolia', 'arbitrum?amount=1', 'constructor']) {
      expect(depositGuidance({ base }, from)).not.toContain('https://');
    }
    for (const change of [
      { usdcContract: undefined }, { usdcContract: base.depositAddress },
      { chainId: 84532 }, { name: 'Base Sepolia' }, { depositAddress: '' },
      { depositAddress: '0x' + '0'.repeat(40) },
    ]) {
      expect(depositGuidance({ base: { ...base, ...change } }, 'arbitrum')).not.toContain('https://');
    }
  });

  for (const source of ['arbitrum', 'ethereum', 'optimism', 'polygon']) {
    it(`offers only a fixed ${source} to Base quote, without a deposit address`, () => {
      const text = depositGuidance({ base }, source.toUpperCase());
      expect(text).toContain('your own Base wallet');
      expect(text).toContain('minimum received');
      expect(text).not.toContain(base.depositAddress);
      expect(text.match(/https:\/\/\S+/g)).toEqual([
        `https://www.bitpont.com/bridge/${source}/usdc/base/usdc/`,
      ]);
    });
  }
});
