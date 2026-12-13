import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { log, error } from 'node:console';
import { join, dirname } from 'node:path';
import {
  Keypair,
  Networks,
  TESTNET_RPC,
  TestnetAttestationClient,
  textValue,
  xdr,
} from '../packages/stellar/dist/index.js';
import { measureAttestationXdr } from '../packages/stellar/dist/measure-xdr.js';
import { renewalPolicy } from '../packages/stellar/dist/ttl-policy.js';

try {
  const path = process.argv[2];
  if (!path)
    throw new Error('Usage: pnpm research:soroban <confirmed-receipt.json>');
  const receipt = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(receipt.networkPassphrase, Networks.TESTNET);
  const client = new TestnetAttestationClient({
    rpcUrl: TESTNET_RPC,
    networkPassphrase: Networks.TESTNET,
    contractId: receipt.contractId,
    expectedWasmHash: receipt.contractWasmHash,
    signer: Keypair.fromPublicKey(receipt.validator),
  });
  await client.verifyContract();
  const config = await client.session.server.getLedgerEntries(
    xdr.LedgerKey.configSetting(
      new xdr.LedgerKeyConfigSetting({
        configSettingId: xdr.ConfigSettingId.configSettingStateArchival,
      }),
    ),
  );
  const entry = config.entries[0];
  assert.ok(
    entry?.val.type === 'configSetting' &&
      entry.val.configSetting.type === 'configSettingStateArchival',
  );
  const limits = entry.val.configSetting.stateArchivalSettings;
  const revoke = await client.session.prepare(
    client.contract.call('revoke', textValue(receipt.attestationId)),
  );
  const extend = await client.session.prepare(
    client.contract.call('extend_ttl', textValue(receipt.attestationId)),
  );
  const report = {
    network: 'Stellar Testnet',
    protocolVersion: (await client.session.verifyNetwork()).protocolVersion,
    ledger: config.latestLedger,
    limits: {
      maxEntryTtl: limits.maxEntryTtl,
      minPersistentTtl: limits.minPersistentTtl,
      minTemporaryTtl: limits.minTemporaryTtl,
    },
    proposedRenewalPolicy: renewalPolicy(limits.maxEntryTtl - 1),
    scheduledJobDeployed: false,
    xdr: [
      measureAttestationXdr('v'.repeat(128), 'm'.repeat(64)),
      measureAttestationXdr(receipt.attestationId, receipt.methodologyVersion),
    ],
    operations: {
      emission: {
        ...receipt.emissionSimulation,
        transactionHash: receipt.transactionHash,
        ledger: receipt.ledger,
        confirmed: true,
      },
      revocation: { ...revoke.metrics, confirmed: false },
      ttlExtension: {
        ...extend.metrics,
        confirmed: false,
        note: 'Fresh entry is above threshold; this invocation is a no-op. Actual renewal is measured in the short-TTL local experiment.',
      },
      automaticRestoration: {
        outcome:
          'Not attempted on Testnet; entries are not archived. See local experiment.',
      },
      manualRestoration: {
        outcome:
          'Not attempted on Testnet; entries are not archived. See local experiment.',
      },
    },
    feeCaveat:
      'Simulation budgets and estimates, not actual net fees paid. No mutation is submitted by this script.',
  };
  await writeFile(
    join(dirname(path), 'soroban-research.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  log(JSON.stringify(report, null, 2));
} catch (cause) {
  error(cause instanceof Error ? cause.message : String(cause));
  process.exitCode = 1;
}
