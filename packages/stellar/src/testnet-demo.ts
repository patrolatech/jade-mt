import assert from 'node:assert/strict';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  Address,
  Keypair,
  Networks,
  Operation,
  RpcSession,
  TestnetAttestationClient,
  TESTNET_RPC,
  sha256,
  scValToNative,
  attestationKey,
  xdr,
} from './testnet-client.js';

async function demoIdentity(directory: string) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const path = join(directory, 'testnet-identity.json');
  try {
    const info = await stat(path);
    assert.equal(
      info.mode & 0o077,
      0,
      'Testnet identity file permissions must be 0600',
    );
    const identity = JSON.parse(await readFile(path, 'utf8')) as {
      networkPassphrase: string;
      secret: string;
    };
    assert.equal(identity.networkPassphrase, Networks.TESTNET);
    return Keypair.fromSecret(identity.secret);
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT'))
      throw error;
    const key = Keypair.random();
    await writeFile(
      path,
      JSON.stringify({
        networkPassphrase: Networks.TESTNET,
        secret: key.secret(),
      }),
      { flag: 'wx', mode: 0o600 },
    );
    return key;
  }
}

// Reuse the dedicated demo identity only when the expected deployment exists.
export async function testnetDemoSigner(expectedPublicKey: string) {
  const directory = resolve('.data/testnet-demo');
  await stat(join(directory, 'testnet-identity.json'));
  const signer = await demoIdentity(directory);
  assert.equal(signer.publicKey(), expectedPublicKey);
  return signer;
}

export async function runTestnetDemo(options: {
  validationId: string;
  evidenceHash: string;
  wasm: Uint8Array;
  onProgress: (progress: Record<string, unknown>) => Promise<void>;
}) {
  if (process.env.STELLAR_NETWORK)
    assert.equal(process.env.STELLAR_NETWORK, 'testnet');
  if (process.env.STELLAR_NETWORK_PASSPHRASE)
    assert.equal(process.env.STELLAR_NETWORK_PASSPHRASE, Networks.TESTNET);
  if (process.env.STELLAR_RPC_URL)
    assert.equal(process.env.STELLAR_RPC_URL, TESTNET_RPC);
  const directory = resolve('.data/testnet-demo');
  const signer = await demoIdentity(directory);
  const session = new RpcSession(signer);
  let step = 'RPC connectivity';
  try {
    const network = await session.verifyNetwork();
    await options.onProgress({
      network: 'Stellar Testnet',
      networkPassphrase: network.passphrase,
      protocolVersion: network.protocolVersion,
      transactionSigner: signer.publicKey(),
      feePayer: signer.publicKey(),
      validator: signer.publicKey(),
    });
    step = 'account funding';
    const accountKey = xdr.LedgerKey.account(
      new xdr.LedgerKeyAccount({ accountId: signer.xdrPublicKey() }),
    );
    const account = await session.server.getLedgerEntries(accountKey);
    if (account.entries.length === 0) {
      const response = await fetch(
        `https://friendbot.stellar.org/?addr=${signer.publicKey()}`,
        { signal: AbortSignal.timeout(30_000), redirect: 'error' },
      );
      assert.ok(response.ok, `Friendbot HTTP ${response.status}`);
    }
    await session.server.getAccount(signer.publicKey());
    const wasmHash = sha256(options.wasm);
    const deploymentPath = join(directory, `deployment-${wasmHash}.json`);
    let contractId: string;
    try {
      const cached = JSON.parse(await readFile(deploymentPath, 'utf8')) as {
        contractId: string;
      };
      contractId = cached.contractId;
    } catch (error) {
      if (!(
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ))
        throw error;
      step = 'contract upload';
      const uploaded = await session.transact(
        Operation.uploadContractWasm({ wasm: options.wasm }),
      );
      await options.onProgress({
        uploadTransactionHash: uploaded.result.txHash,
        uploadLedger: uploaded.result.ledger,
      });
      step = 'contract deployment';
      const deployed = await session.transact(
        Operation.createCustomContract({
          address: new Address(signer.publicKey()),
          wasmHash: Buffer.from(wasmHash, 'hex'),
          constructorArgs: [new Address(signer.publicKey()).toScVal()],
        }),
      );
      assert.ok(
        deployed.result.returnValue,
        'No contract address returned from deployment',
      );
      const address: unknown = scValToNative(deployed.result.returnValue);
      assert.ok(typeof address === 'string');
      contractId = address;
      await writeFile(
        deploymentPath,
        JSON.stringify(
          {
            contractId,
            wasmHash,
            validator: signer.publicKey(),
            transactionHash: deployed.result.txHash,
            ledger: deployed.result.ledger,
          },
          null,
          2,
        ) + '\n',
        { flag: 'wx' },
      );
      await options.onProgress({
        deploymentTransactionHash: deployed.result.txHash,
        deploymentLedger: deployed.result.ledger,
      });
    }
    step = 'contract version and authorization';
    const client = new TestnetAttestationClient({
      rpcUrl: TESTNET_RPC,
      networkPassphrase: Networks.TESTNET,
      contractId,
      expectedWasmHash: wasmHash,
      signer,
    });
    await options.onProgress(await client.verifyContract());
    const input = {
      validationId: options.validationId,
      evidenceHash: options.evidenceHash,
      methodologyVersion: 'JADE-ENV-0.1',
      result: 'INCONCLUSIVE' as const,
      validator: signer.publicKey(),
    };
    step = 'simulation';
    const prepared = await session.prepare(client.attestOperation(input));
    await options.onProgress({
      emissionSimulation: prepared.metrics,
      attestationId: input.validationId,
    });
    step = 'transaction submission/confirmation';
    const result = await session.submit(prepared.transaction, async (hash) =>
      options.onProgress({
        transactionHash: hash,
        transactionStatus: 'PENDING',
      }),
    );
    await options.onProgress({
      transactionHash: result.txHash,
      transactionStatus: result.status,
      ledger: result.ledger,
    });
    step = 'contract readback';
    const readback = await client.getAttestation(options.validationId);
    assert.deepEqual(readback, { ...input, status: 'Active' });
    const entries = await session.server.getLedgerEntries(
      attestationKey(contractId, input.validationId),
    );
    assert.equal(
      entries.entries.length,
      1,
      'Confirmed attestation storage entry missing',
    );
    return {
      transactionHash: result.txHash,
      transactionStatus: result.status,
      ledger: result.ledger,
      readbackDigest: readback!.evidenceHash,
      digestMatch: readback!.evidenceHash === options.evidenceHash,
      readbackStatus: readback!.status,
      attestationLiveUntilLedger: entries.entries[0]!.liveUntilLedgerSeq,
    };
  } catch (error) {
    throw new Error(
      `${step}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}
