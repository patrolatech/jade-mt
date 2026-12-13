import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import {
  Address,
  Contract,
  Keypair,
  Operation,
  SorobanDataBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from '@stellar/stellar-sdk';
import {
  RpcSession,
  attestationKey,
  sha256,
  textValue,
  variant,
} from './testnet-client.js';

export async function runLocalArchivalExperiment(
  wasm: Uint8Array,
  save: (value: Record<string, unknown>) => Promise<void>,
) {
  const report: Record<string, unknown> = {
    network: 'isolated local',
    networkPassphrase: 'Standalone Network ; February 2017',
    contractVariant:
      'archival-experiment (128-ledger target; local network enforced in constructor)',
    operations: {},
  };
  const operations = report.operations as Record<string, unknown>;
  let step = 'local RPC';
  try {
    // The standard standalone root is derived from this public network passphrase.
    // Its seed stays in memory; this code never uses a Testnet or Mainnet secret.
    const root = Keypair.fromRawEd25519Seed(
      createHash('sha256').update(String(report.networkPassphrase)).digest(),
    );
    const rootSession = new RpcSession(root, 'local-archival');
    const deadline = Date.now() + 90_000;
    while (true) {
      try {
        await rootSession.verifyNetwork();
        break;
      } catch (cause) {
        if (Date.now() > deadline) throw cause;
        await setTimeout(2_000);
      }
    }
    const admin = Keypair.random();
    const payer = Keypair.random();
    const owner = new RpcSession(admin, 'local-archival');
    const outsider = new RpcSession(payer, 'local-archival');
    report.validator = admin.publicKey();
    report.restorationPayer = payer.publicKey();
    for (const account of [admin, payer])
      await rootSession.submit(
        await rootSession.build(
          Operation.createAccount({
            destination: account.publicKey(),
            startingBalance: '10000',
          }),
        ),
      );
    const limitsResult = await owner.server.getLedgerEntries(
      xdr.LedgerKey.configSetting(
        new xdr.LedgerKeyConfigSetting({
          configSettingId: xdr.ConfigSettingId.configSettingStateArchival,
        }),
      ),
    );
    const config = limitsResult.entries[0]?.val;
    assert.ok(
      config?.type === 'configSetting' &&
        config.configSetting.type === 'configSettingStateArchival',
    );
    const limits = config.configSetting.stateArchivalSettings;
    assert.equal(
      limits.minPersistentTtl,
      32,
      'Short-TTL local configuration was not applied',
    );
    report.limits = {
      maxEntryTtl: limits.maxEntryTtl,
      minPersistentTtl: limits.minPersistentTtl,
      minTemporaryTtl: limits.minTemporaryTtl,
    };
    step = 'local deployment';
    await owner.transact(Operation.uploadContractWasm({ wasm }));
    const deployed = await owner.transact(
      Operation.createCustomContract({
        address: new Address(admin.publicKey()),
        wasmHash: Buffer.from(sha256(wasm), 'hex'),
        constructorArgs: [new Address(admin.publicKey()).toScVal()],
      }),
    );
    assert.ok(deployed.result.returnValue);
    const contractId = String(scValToNative(deployed.result.returnValue));
    const contract = new Contract(contractId);
    report.contractId = contractId;
    report.contractWasmHash = sha256(wasm);
    const autoId = `automatic-${randomUUID()}`;
    const manualId = `manual-${randomUUID()}`;
    const emission = (id: string) =>
      contract.call(
        'attest',
        textValue(id),
        nativeToScVal(Buffer.alloc(32, 7)),
        textValue('JADE-ENV-0.1'),
        variant('Inconclusive'),
        new Address(admin.publicKey()).toScVal(),
      );
    const describe = (tx: Awaited<ReturnType<RpcSession['transact']>>) => ({
      ...tx.metrics,
      transactionHash: tx.result.txHash,
      ledger: tx.result.ledger,
      status: tx.result.status,
    });
    step = 'emission/revocation';
    operations.automaticEmission = describe(
      await owner.transact(emission(autoId)),
    );
    operations.manualEmission = describe(
      await owner.transact(emission(manualId)),
    );
    operations.revocation = describe(
      await owner.transact(contract.call('revoke', textValue(manualId))),
    );
    const keys = [
      attestationKey(contractId, autoId),
      attestationKey(contractId, manualId),
    ];
    const initial = await owner.server.getLedgerEntries(...keys);
    assert.equal(initial.entries.length, 2);
    const originals = keys.map((key) =>
      initial.entries.find(
        (e) => e.key.toXDR('base64') === key.toXDR('base64'),
      )!,
    );
    const originalValues = originals.map((e) => {
      assert.ok(e.val.type === 'contractData');
      return e.val.contractData.val.toXDR('base64');
    });
    const expiration = originals.map((e) => {
      assert.ok(e.liveUntilLedgerSeq);
      return e.liveUntilLedgerSeq;
    });
    report.cases = [
      { id: autoId, status: 'Active', observedLiveUntilLedger: expiration[0] },
      {
        id: manualId,
        status: 'Revoked',
        observedLiveUntilLedger: expiration[1],
      },
    ];
    await save({
      ...report,
      step: 'waiting for observed expiration',
      initialLedger: initial.latestLedger,
    });
    step = 'expiration and archival';
    const expires = Math.max(...expiration);
    const waitDeadline = Date.now() + 12 * 60_000;
    while (true) {
      const current = await owner.server.getLedgerEntries(...keys);
      if (
        current.latestLedger > expires &&
        current.entries.every(
          (entry) =>
            entry.liveUntilLedgerSeq === 0 ||
            (entry.liveUntilLedgerSeq !== undefined &&
              entry.liveUntilLedgerSeq < current.latestLedger),
        )
      ) {
        report.archivedAtLedger = current.latestLedger;
        report.archivedEntryMetadata = current.entries.map((entry) => ({
          liveUntilLedgerSeq: entry.liveUntilLedgerSeq,
          lastModifiedLedgerSeq: entry.lastModifiedLedgerSeq,
        }));
        break;
      }
      if (Date.now() > waitDeadline)
        throw new Error(
          `Entries did not archive within deadline; latest=${current.latestLedger}, liveUntil=${expires}`,
        );
      await setTimeout(2_000);
    }
    await save({ ...report, step });
    step = 'automatic restoration';
    const auto = await outsider.prepare(
      contract.call('get_attestation', textValue(autoId)),
    );
    const ext = auto.simulation.transactionData.build().ext;
    assert.ok(
      ext.type === 'resourceExt' &&
        ext.resourceExt.archivedSorobanEntries.length > 0,
      'Simulation did not prepare automatic restoration',
    );
    const automatic = await outsider.submit(auto.transaction);
    operations.automaticRestoration = {
      ...auto.metrics,
      restoredFootprintIndices: ext.resourceExt.archivedSorobanEntries,
      transactionHash: automatic.txHash,
      ledger: automatic.ledger,
      status: automatic.status,
      payer: payer.publicKey(),
    };
    const restoredAuto = (await outsider.server.getLedgerEntries(keys[0]!))
      .entries[0];
    assert.ok(restoredAuto?.val.type === 'contractData');
    assert.equal(
      restoredAuto.val.contractData.val.toXDR('base64'),
      originalValues[0],
    );
    assert.ok(restoredAuto.liveUntilLedgerSeq! >= automatic.ledger);
    operations.automaticTtlExtension = describe(
      await outsider.transact(contract.call('extend_ttl', textValue(autoId))),
    );
    step = 'manual RestoreFootprint';
    const manualBefore = await outsider.server.getLedgerEntries(keys[1]!);
    assert.ok(
      manualBefore.entries.every(
        (entry) =>
          entry.liveUntilLedgerSeq === 0 ||
          (entry.liveUntilLedgerSeq !== undefined &&
            entry.liveUntilLedgerSeq < manualBefore.latestLedger),
      ),
      'Manual case must still be independently archived',
    );
    const data = new SorobanDataBuilder().setReadWrite([keys[1]!]).build();
    const manual = await outsider.prepare(Operation.restoreFootprint({}), data);
    const restored = await outsider.submit(manual.transaction);
    operations.manualRestoration = {
      ...manual.metrics,
      transactionHash: restored.txHash,
      ledger: restored.ledger,
      status: restored.status,
      payer: payer.publicKey(),
    };
    const restoredManual = (await outsider.server.getLedgerEntries(keys[1]!))
      .entries[0];
    assert.ok(restoredManual?.val.type === 'contractData');
    assert.equal(
      restoredManual.val.contractData.val.toXDR('base64'),
      originalValues[1],
    );
    assert.ok(restoredManual.liveUntilLedgerSeq! >= restored.ledger);
    operations.manualTtlExtension = describe(
      await outsider.transact(contract.call('extend_ttl', textValue(manualId))),
    );
    step = 'post-restoration authorization and immutability';
    const negativeAuth: Record<string, string> = {};
    for (const id of [autoId, manualId]) {
      const overwrite = await owner.server.simulateTransaction(
        await owner.build(emission(id)),
      );
      assert.ok(rpc.Api.isSimulationError(overwrite));
      assert.match(
        overwrite.error,
        /Error\(Contract, #2\)/,
        'Expected AlreadyExists',
      );
      const unauthorized = await outsider.server.simulateTransaction(
        await outsider.build(contract.call('revoke', textValue(id))),
        undefined,
        'enforce',
      );
      assert.ok(
        rpc.Api.isSimulationError(unauthorized),
        'Unauthorized mutation unexpectedly simulated successfully',
      );
      assert.match(unauthorized.error, /Auth/);
      negativeAuth[id] = unauthorized.error;
    }
    report.negativeAuthorization = negativeAuth;
    const final = await owner.server.getLedgerEntries(...keys);
    for (let i = 0; i < keys.length; i++) {
      const entry = final.entries.find(
        (e) => e.key.toXDR('base64') === keys[i]!.toXDR('base64'),
      );
      assert.ok(entry?.val.type === 'contractData');
      assert.equal(
        entry.val.contractData.val.toXDR('base64'),
        originalValues[i],
      );
    }
    report.contentsUnchanged = true;
    report.revocationPreserved = true;
    report.idsNonReissuable = true;
    report.outcome = 'LOCAL AUTOMATIC AND MANUAL RESTORATION CONFIRMED';
    report.feeCaveat =
      'Resource and total fees are simulation estimates; actual net fees paid were not independently reconciled.';
    await save(report);
    return report;
  } catch (cause) {
    await save({
      ...report,
      outcome: 'LOCAL ARCHIVAL EXPERIMENT FAILED',
      failingStep: step,
      error: cause instanceof Error ? cause.message : String(cause),
    });
    throw cause;
  }
}
