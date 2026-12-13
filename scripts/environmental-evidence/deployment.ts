import { Networks, TESTNET_RPC } from '../../packages/stellar/dist/index.js';
// Public pins for the existing Testnet deployment, never loaded from untrusted evidence.
const validator = 'GCV7JPLNS77G6ZQ5LYEBZZKMMKWAUFYVNNCK22JY6ET7CZNDYE7QKM2L';
const contractId = 'CAMVAL6SWRUEZ2MAMSYGCWHJOAS6BROZ6L4IDVF6P3TQQVD3UGF3WDW3';
const expectedWasmHash =
  '6075100d95424a94d60280095317d7be09a5da6e4ae45840f4e6300f96b129e0';
export const config = {
  validator,
  contractId,
  expectedWasmHash,
  rpcUrl: TESTNET_RPC,
  networkPassphrase: Networks.TESTNET,
};
