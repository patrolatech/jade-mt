import { log } from 'node:console';
import { measureAttestationXdr } from '../packages/stellar/dist/measure-xdr.js';
log(
  JSON.stringify(
    {
      sdkVersion: '17.4.0',
      measurement: 'XDR serialization, not a fee estimate',
      scenarios: [
        measureAttestationXdr('v'.repeat(128), 'm'.repeat(64)),
        measureAttestationXdr(
          '23312670-5a01-4058-9315-cccd372fe52a',
          'JADE-ENV-0.1',
        ),
      ],
    },
    null,
    2,
  ),
);
