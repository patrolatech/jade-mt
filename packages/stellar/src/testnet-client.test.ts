import { expect, it } from 'vitest';
import {
  Address,
  Keypair,
  Networks,
  TESTNET_RPC,
  TestnetAttestationClient,
  assertTestnet,
  attestationKey,
  scValToNative,
} from './testnet-client.js';
const signer = Keypair.random();
const contractId = Address.contract(new Uint8Array(32)).toString();
const config = {
  signer,
  contractId,
  rpcUrl: TESTNET_RPC,
  networkPassphrase: Networks.TESTNET,
  expectedWasmHash: 'a'.repeat(64),
};
const input = {
  validationId: 'synthetic-id',
  evidenceHash: 'b'.repeat(64),
  methodologyVersion: 'JADE-ENV-0.1',
  result: 'INCONCLUSIVE' as const,
  validator: signer.publicKey(),
};

it('limits research commitments to opaque identifiers and the explicit draft', () => {
  const client = new TestnetAttestationClient(config);
  const draft = {
    ...input,
    methodologyVersion: 'JADE-ENV-0.2-DRAFT',
    validationId: 'fc02-' + input.evidenceHash,
  };
  expect(client.attestOperation(draft).body.type).toBe('invokeHostFunction');
  expect(() =>
    client.attestOperation({ ...draft, validationId: 'H04' }),
  ).toThrow();
  expect(() => client.attestOperation({ ...draft, result: 'FAIL' })).toThrow();
  expect(() =>
    client.attestOperation({ ...draft, methodologyVersion: 'JADE-ENV-0.2' }),
  ).toThrow();
});

it('rejects Mainnet, alternative endpoints and passphrases before RPC or signing', () => {
  expect(() => assertTestnet(TESTNET_RPC, Networks.PUBLIC)).toThrow();
  expect(() =>
    assertTestnet('https://soroban.stellar.org', Networks.TESTNET),
  ).toThrow();
  expect(
    () =>
      new TestnetAttestationClient({
        ...config,
        networkPassphrase: Networks.PUBLIC,
      }),
  ).toThrow();
});

it('requires an exact Wasm identity and preserves experimental status and digest bytes', () => {
  expect(
    () =>
      new TestnetAttestationClient({ ...config, expectedWasmHash: 'unknown' }),
  ).toThrow();
  const client = new TestnetAttestationClient(config);
  const operation = client.attestOperation(input);
  expect(operation.body.type).toBe('invokeHostFunction');
  if (operation.body.type !== 'invokeHostFunction')
    throw new Error('Wrong operation');
  const fn = operation.body.invokeHostFunctionOp.hostFunction;
  expect(fn.type).toBe('hostFunctionTypeInvokeContract');
  if (fn.type !== 'hostFunctionTypeInvokeContract')
    throw new Error('Wrong function');
  const args = fn.invokeContract.args.map(scValToNative);
  expect(args[1]).toEqual(
    new Uint8Array(Buffer.from(input.evidenceHash, 'hex')),
  );
  expect(args[3]).toEqual(['Inconclusive']);
  expect(() => client.attestOperation({ ...input, result: 'PASS' })).toThrow();
  expect(() =>
    client.attestOperation({
      ...input,
      validator: Keypair.random().publicKey(),
    }),
  ).toThrow();
  expect(() =>
    client.attestOperation({ ...input, evidenceHash: 'abcd' }),
  ).toThrow();
  const key = attestationKey(contractId, input.validationId);
  expect(key.type).toBe('contractData');
  if (key.type === 'contractData')
    expect(scValToNative(key.contractData.key)).toEqual([
      'Attestation',
      input.validationId,
    ]);
});
