import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import * as api from '../api/credits.js';
import * as config from '../utils/config.js';
import { creditsCommand } from './credits.js';

describe('credits deposit commands', () => {
  afterEach(() => mock.restore());

  const info = {
    networks: {},
    conversionRate: '1 USDC = 10 credits',
    conversionRateNumeric: 10,
    minimumDeposit: 1,
  };
  const poll = { credits: 10, deposits: [] };
  const history = { deposits: [] };
  const status = { found: false, status: 'pending' };

  for (const [args, expected] of [
    [['deposit-info', '--from', 'arbitrum'], info],
    [['deposit-poll'], poll],
    [['deposit-history'], history],
    [['deposit-status', 'example'], status],
  ] as const) {
    it(`returns only JSON for ${args[0]} --json`, async () => {
      spyOn(config, 'isAuthenticated').mockReturnValue(true);
      spyOn(api, 'getDepositInfo').mockResolvedValue(info);
      spyOn(api, 'pollDeposits').mockResolvedValue(poll);
      spyOn(api, 'getDepositHistory').mockResolvedValue(history);
      spyOn(api, 'getDepositStatus').mockResolvedValue(status);
      const log = spyOn(console, 'log').mockImplementation(() => {});

      await creditsCommand.parseAsync([...args, '--json'], { from: 'user' });

      expect(log.mock.calls).toEqual([[JSON.stringify(expected, null, 2)]]);
    });
  }
});
