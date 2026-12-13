#!/bin/sh
set -eu
# Local-only settings; never used by the Testnet demo or production services.
settings=/opt/stellar-default/local/core/etc/config-settings/p30/testnet.json
jq '(.updated_entry[] | select(has("state_archival")) | .state_archival) |= (.min_persistent_ttl = 32 | .min_temporary_ttl = 16 | .starting_eviction_scan_level = 1)' "$settings" > /tmp/short-ttl.json
cp /tmp/short-ttl.json "$settings"
# Quickstart normally prints its deterministic local root seed on startup.
sed -i '/echo "network root secret key:/d' /start
exec /start --local --enable core,rpc --limits testnet
