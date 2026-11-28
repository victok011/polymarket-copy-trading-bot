# Pump.fun Backend

## Copy trading bot

The bot tracks every wallet trading on the platform, scores it on realized PnL,
win rate and activity, and mirrors the calls of the traders a user chooses.

- **Discovery** - `services/traderDiscovery.ts` replays the platform trade ledger
  (`CoinStatus.record`, written by the swap listener) every `COPY_TRADE_SCAN_MS`
  milliseconds (default 5 min, `0` disables the loop). `swapDirection` 1 is
  treated as a sell; flip `SELL_DIRECTION` if a restored listener uses the
  opposite mapping.
- **Live ingestion** - `POST /copytrade/ingest` takes one trade and runs the same
  pipeline, so the swap listener can push trades as they happen.
- **Scoring** - `services/traderAnalytics.ts` keeps average-cost PnL per coin;
  `services/signalQuality.ts` scores each call 0-100 on the trader's record,
  conviction (size vs their average) and price momentum.
- **Copying** - `services/copyEngine.ts` mirrors buys and sells for every active
  follower, using their allocation, max-per-trade and quality threshold. Every
  decision (filled, skipped, why) is stored as a `CopyOrder`.
- **Execution mode** - wallets default to `paper`: fills are simulated against
  the user's copy balance. `live` wallets are rejected until a signer is wired up.

Endpoints: `GET /copytrade/traders`, `GET /copytrade/traders/export.csv`,
`GET /copytrade/traders/:wallet`, `GET /copytrade/signals`, `POST /copytrade/scan`,
`POST /copytrade/ingest`, `GET /copytrade/wallet/:userWallet`,
`POST /copytrade/wallet/deposit`, `GET /copytrade/subscriptions/:userWallet`,
`POST /copytrade/subscribe`, `DELETE /copytrade/subscribe/:id`,
`GET /copytrade/orders/:userWallet`.

## Run tests

### Prepare local MongoDb

1. The local MongoDb is run via docker-compose with secrets. You need to create two files:

- mongo-docker/db_root_username.txt
- mongo-docker/db_root_password.txt

you can choose whatever username and password for your local MongoDb.

2. Start MongoDb

You can start MongoDb locally via Docker: `docker-compose -f mongo-docker/docker-compose.yml up -d`

3. Setup local Mongo URI env

The Mongo URI for connection is fairly simple. It looks like this: `mongodb://<username>:<password>@localhost:27017/`

### Start your local Solana chain

You will need to setup your Solana test validator yourself along with your deployed program.

### Run API tests

```bash
# run all tests
yarn test

# Run a single test
yarn test -t "test-create-a-new-coin"
```
