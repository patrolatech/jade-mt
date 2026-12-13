# Soroban storage, renewal and recovery

The attestation is a Persistent entry per `validation_id`; Instance stores Admin.
Archiving retains the record and reserves its key. It never releases an ID for
reissuance. Temporary storage is unsuitable because expiration deletes it.
Registration of evidence is not environmental certification.

## Executable renewal policy

The production-build constants request 365 days of TTL and a 30-day threshold,
using **17,280 ledgers/day** (an approximate 5-second close interval). The contract
now derives `target = min(6,307,200, env.storage().max_ttl())` and
`threshold = min(518,400, floor(target / 4))`. This adapts to each host's actual
limit; it does not assume the native test defaults are network settings.
`max_ttl()` is the remaining TTL cap, generally `maxEntryTTL - 1`.

The off-chain policy calculator selects
`interval = min(120,960, floor(threshold / 4))`. For the normal 30-day threshold,
check every seven days, not every 90 days. A check just before entering the
threshold can wait almost seven days until the next scheduled check; therefore
additional operational delay must be **less than 23 days**, at most 397,439 ledgers.
Two missed weekly runs lead to a 21-day gap and leave about nine days of slack.
The calculator reduces cadence for smaller environments. Monitor actual ledger
progress; calendar-time estimates are not guarantees.

Apply this to every retained ID, including revoked records. Revoked records are
renewed for availability/audit, not to prevent key reuse: archival already prevents
reuse. Independent entries have independent emission dates and TTLs, so evaluate
each actual TTL. Repeated calls above the threshold are no-ops. The instance and
Wasm TTLs are checked independently by `instance().extend_ttl()`, which renews both.
A keeper must include all retained IDs and monitor instance/code availability.

Executable today: contract `extend_ttl`, RPC simulation/submission, the policy
calculator, boundary/missed-run tests and local network experiment. **No recurring
production job is installed or configured.** Selecting an operational owner, funded
payer, persistent ID inventory and alerting policy remains deployment work.

## Observed environment limits

`pnpm research:soroban <confirmed-receipt.json>` reads network settings through
actual RPC. In the initial protocol-30 Testnet run, `maxEntryTTL` was **3,110,400**,
`minPersistentTTL` **120,960**, and `minTemporaryTTL` **720**. At five seconds per
ledger these are approximately 180 days, seven days and one hour. The effective
extension target is 3,110,399 ledgers, not the native host's 6,307,200-ledger target.
These values can change; the saved report includes the observation ledger.

The pinned SDK 27 native test host defaults differ: minimum Persistent TTL 4,096,
Temporary TTL 16, maximum 6,312,000. Native tests exercise exact threshold equality,
above-threshold no-op, repeated calls, different issue dates, revoked entries,
two missed runs, and a smaller 400-ledger environment.

## Expiration and restoration evidence

The native test reads `sequence + get_ttl(key)` after emission/revocation, advances
to **observed liveUntil + 1**, then verifies the unchanged contents, revocation and
duplicate-ID rejection. It removes supplied authorization with `set_auths([])`
before negative authorization checks. SDK 27's native host restores Persistent
state on access in this experiment; this is not a network restoration transaction,
and cannot establish network fees or archival timing.

The separate real-network experiment is:

```bash
pnpm research:archival
```

It starts only `infra/stellar-archival/compose.yaml`, on loopback port 18000, using
a pinned official Quickstart image (Core/RPC protocol 30). It builds the same
contract with `archival-experiment` into `.data/archival-target`. The feature changes
only renewal constants (target 128, threshold 32); its constructor enforces the
standalone network ID and cannot initialize on Testnet/Mainnet. The normal demo
build does not enable this feature. Two independent IDs are issued; one is revoked.

Core validates `maxEntryTTL >= 1,054,080`, so a 128-ledger network maximum is
invalid. The local configuration retains a valid maximum, reduces the minimum
Persistent TTL to 32, and begins eviction scanning at level 1. Short retention
comes from the explicitly isolated contract variant, not an invalid protocol
configuration or altered stored evidence. These settings are never applied to
Testnet or the application database.

The experiment reads each real post-emission live-until ledger and waits until
both are past expiry. RPC 30 can still return archived contents with
`liveUntilLedgerSeq: 0`; this explicit archival marker is checked as well as
absence or an expired live-until value. Simulation must then identify the archived
footprint entries before any restoration transaction is submitted. It then performs:

1. **Automatic:** simulate `get_attestation` on the active entry, assert that the
   SDK transaction data contains archived footprint indices, submit and confirm
   that transaction, and compare the restored value XDR to the original.
2. **Manual:** confirm the independent revoked entry is still archived; simulate
   and submit `RestoreFootprint` with that key in the read-write footprint;
   confirm and compare the restored value XDR, including `Revoked`.

A separate funded account pays both restoration transactions and renews TTL.
Post-restore simulations with `authMode: enforce` reject its attempt to revoke;
Admin's attempted duplicate issuance returns `AlreadyExists`. Original stored
value bytes must still match after all checks. Results, observed expiration,
archival, simulation resources, fees and confirmed transaction hashes are saved
under `.data/archival/<run>/receipt.json`. A failed stage is recorded explicitly.
The network's accelerated ledger rate makes this a several-minute experiment.

Protocol 23+ simulation normally prepares an automatic restore list in the
invocation. Merely simulating does not restore state: a successfully confirmed
transaction is essential. Older restore-preamble responses need a separately
submitted RestoreFootprint followed by resimulation; the demo currently fails
explicitly on that legacy path rather than claiming restoration.

Stop only this experiment's container when finished:

```bash
docker compose -f infra/stellar-archival/compose.yaml down
```

## Authorization and payment

| Action                              | Contract authorization                                  | Who can sign/pay                                                                                       |
| ----------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Emit / revoke                       | Stored Admin; emission also requires validator == Admin | Demo uses Admin as transaction signer and payer; other payers would need separately authorized entries |
| `extend_ttl`                        | None                                                    | Any funded transaction source                                                                          |
| `ExtendFootprintTTL`                | None from Admin                                         | Any funded transaction source                                                                          |
| Automatic restoration during a read | No Admin authorization for the read                     | Reader's transaction payer                                                                             |
| Manual `RestoreFootprint`           | None from Admin                                         | Any funded transaction source                                                                          |
| Mutation after restoration          | Unchanged Admin requirement                             | Restoration payment grants no mutation authority                                                       |

Admin is established once by the constructor; no rotation function exists. Reads
by simulation do not pay fees, but cannot complete an archived-state restoration.
A third party can restore/extend availability without changing data or revocation.

## XDR size and cost

```bash
pnpm research:xdr
pnpm research:soroban .data/demo/RUN/receipt.json
```

The first serializes real SDK XDR; no expected byte count is hardcoded. For an
account validator, `Inconclusive`, `Active`, a 128-byte ID and 64-byte methodology,
the result is **716 bytes LedgerEntry**, **708 bytes LedgerEntryData**, **492 bytes
value**, and **212 bytes LedgerKey**. A UUID and `JADE-ENV-0.1` produce a 480-byte
LedgerEntry. The ID occurs both in the key and value. XDR discriminants, length
prefixes, 4-byte padding, optional map/vector markers, address representation and
outer ledger metadata account for the rest. UTF-8 byte lengths matter; character
counts alone do not predict size. Serialized XDR is retained for independent decoding.

The second script separately simulates revocation and TTL extension and reports
emission's observed simulation/confirmation from the receipt. A fresh-entry TTL
call is a no-op; actual extension below threshold is exercised locally. Local
automatic and manual restoration have separate simulations and confirmations.

Reports distinguish CPU instruction **budget**, footprint entry counts, read/write
bytes, resource fee, inclusion fee and total estimated fee, all in stroops.
The current SDK simulation response does not expose measured memory use or CPU
consumption. Simulated fees are not actual net fees paid; refund reconciliation
has not been implemented, so no actual-paid claim is made. Storage bytes alone
cannot estimate transaction fees: rent duration, code/instance entries, resources,
network rent parameters and refunds also matter.

## References and limits

- [Stellar state archival](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/state-archival)
- [Core v30 network-setting validation](https://github.com/stellar/stellar-core/blob/v30.0.0/src/ledger/NetworkConfig.cpp)
- [Core v30 minimum settings](https://github.com/stellar/stellar-core/blob/v30.0.0/src/ledger/NetworkConfig.h)
- [Quickstart](https://github.com/stellar/quickstart)

Local experiments validate the actual network transaction flow using a shortened
retention variant. They do not demonstrate waiting 180 days on Testnet, establish
production operations, or approve environmental methodology. Testnet limits and
fees must be observed again for any later budgeting decision.

## Observed local run (2026-11-19, America/Cuiaba)

Receipt: `.data/archival/994ae4f6-10dc-43d7-9dc6-7851b046a94c/receipt.json`.
The two entries had observed live-until ledgers 561 and 562; both returned the
archived TTL marker 0 at ledger 563. Automatic restoration confirmed at ledger 564
(transaction `9086993ac5e6464ebc3a1e13200df0be64d9f0e970eb027cd7ad3c5c639b30cc`),
restoring three footprint entries including instance/code. Manual restoration of
the independent revoked entry confirmed at ledger 567 (transaction
`23ab7b62d1578f7b94105abffd322135e932586a140a4d57e18a5b39f6253115`).
Original value XDR, revocation and duplicate-ID protection were preserved. Both
outsider revocation attempts failed with `Error(Auth, InvalidAction)` under actual
RPC enforce-mode simulation. No mocked authorization was used for these negatives.

| Operation                                 | Simulated resource fee | Simulated total fee | Confirmed ledger |
| ----------------------------------------- | ---------------------: | ------------------: | ---------------: |
| Automatic-case emission                   |                 28,355 |              28,455 |              433 |
| Revocation                                |                  8,868 |               8,968 |              435 |
| Automatic restoration                     |                 36,291 |              36,391 |              564 |
| TTL extension after automatic restoration |                 25,127 |              25,227 |              565 |
| Manual restoration                        |                  9,170 |               9,270 |              567 |
| TTL extension after manual restoration    |                  8,236 |               8,336 |              569 |

All fees above are stroops and are **simulation estimates**, not reconciled net
amounts paid. The disposable local container was stopped after evidence was saved;
rerun the command to reproduce with new IDs, transactions and ledgers. The prior
run's diagnostic records the corrected RPC observation assumption, not a successful
restoration. The Testnet demo uses its own normal-build contract and independent
receipts.
