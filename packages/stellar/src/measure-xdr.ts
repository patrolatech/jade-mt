import { Address, nativeToScVal, xdr } from '@stellar/stellar-sdk';
import {
  attestationKey,
  symbol,
  textValue,
  variant,
} from './testnet-client.js';

export function measureAttestationXdr(
  validationId: string,
  methodologyVersion: string,
) {
  const contractId = Address.contract(new Uint8Array(32)).toString();
  const validator = Address.account(new Uint8Array(32));
  const key = attestationKey(contractId, validationId);
  const fields = {
    evidence_hash: nativeToScVal(new Uint8Array(32)),
    methodology_version: textValue(methodologyVersion),
    result: variant('Inconclusive'),
    status: variant('Active'),
    validation_id: textValue(validationId),
    validator: validator.toScVal(),
  };
  const value = xdr.ScVal.scvMap(
    Object.entries(fields).map(
      ([name, val]) => new xdr.ScMapEntry({ key: symbol(name), val }),
    ),
  );
  if (key.type !== 'contractData') throw new Error('Expected contract data');
  const data = xdr.LedgerEntryData.contractData(
    new xdr.ContractDataEntry({
      ext: xdr.ExtensionPoint.v0(),
      contract: key.contractData.contract,
      key: key.contractData.key,
      durability: xdr.ContractDataDurability.persistent,
      val: value,
    }),
  );
  const entry = new xdr.LedgerEntry({
    lastModifiedLedgerSeq: 1,
    data,
    ext: xdr.LedgerEntryExt.v0(),
  });
  return {
    validationIdUtf8Bytes: Buffer.byteLength(validationId),
    methodologyUtf8Bytes: Buffer.byteLength(methodologyVersion),
    validatorType: 'account',
    result: 'Inconclusive',
    status: 'Active',
    ledgerKeyBytes: key.toXDR().byteLength,
    valueBytes: value.toXDR().byteLength,
    ledgerEntryDataBytes: data.toXDR().byteLength,
    ledgerEntryBytes: entry.toXDR().byteLength,
    ledgerEntryXdr: entry.toXDR('base64'),
  };
}
