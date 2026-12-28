# Setup & Deployment

## Prerequisites
- Node.js ≥ 22.5
- A Cardano wallet browser extension ([Lace](https://www.lace.io), [Eternl](https://eternl.io)) for signing
- Optional: a [Koios](https://koios.rest) API key for a higher request limit

## Installation
```bash
npm install
npm run deploy             # SQLite + schema + ODATANO plugin tables + CSV seeds
npm start                  # cds-tsx serve on :4004
```

Endpoints:
- `/odata/v4/finance/` FINCA OData V4
- `/odata/v4/cardano/` read-only Cardano data (ODATANO)
- `/odata/v4/cardano-transaction/` TX build/submit (ODATANO)
- `/auth/` wallet sign-in
- `/finance/webapp/index.html` SAPUI5 frontend

## Configuration

ODATANO is configured in `package.json` under `cds.requires.odatano-core`. A key set there wins over its environment variable:

```json
{
  "cds": {
    "requires": {
      "auth":         { "kind": "custom", "impl": "./srv/auth/jwt-middleware" },
      "odatano-core": {
        "network":     "preview",
        "backends":    ["koios"]
      }
    }
  }
}
```

Koios needs no key. With your own node use `["ogmios", "koios"]` and set `OGMIOS_URL`. `.env.example` lists the variables.

### Auth
- The user signs a one-time message with the wallet (CIP-30 `signData`). `/auth/Verify` answers a JWT that is valid for 24 hours. The wallet address is the user id.
- A signed-in wallet holds the ODATANO roles `Read`, `Transact` and `Sign`. The list is `WALLET_ROLES` in `srv/auth/jwt-middleware.js`.
- **Dev:** the JWT secret is created on first use and kept in `.jwt-secret`.
- **Production:** set `JWT_SECRET` (at least 32 characters).

### Keep an existing database
`npm run deploy` recreates the tables. To keep the rows of a database written with `@odatano/core` 1.x, back it up and run this instead:

```bash
node node_modules/@odatano/core/scripts/deploy-schema.mjs --dry-run
node node_modules/@odatano/core/scripts/deploy-schema.mjs
```

The seed rows from `db/data` are written again and get their seed status back.

## Production
- **DB:** SAP HANA via `@cap-js/hana`
- **Network:** `mainnet` in `package.json`
- **Backends:** `["ogmios", "koios"]` for failover
- **Wallet:** hardware wallet or a dedicated server wallet with limited funds
- **Polling:** 30 s default is fine for non-time-critical anchoring
- **Auth:** `JWT_SECRET` set, HTTPS in front -> see ODATANO Security Guide

## Known limitations
- **Metadata size:** Cardano per-TX limit is ~16 KB; FINCA caps at 14 KB (`MAX_METADATA_BYTES` in `srv/lib/metadata-builder.ts`). Larger batches must be split.
