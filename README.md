# YardSignal Ops prototype

[View the public Cloudflare demo](https://yardsignal-prototype-dev.buxtonbycha.workers.dev)

YardSignal Ops is an operations prototype for turning rights-cleared outdoor-facility observations into reviewed inventory records, approved signals, and controlled customer exports.

Every facility, acquisition, observation, signal, customer, cost, and entitlement in this repository is fictional demo data. The prototype does not order imagery, connect to a commercial satellite provider, publish data, or contain verified company production reporting.

![YardSignal Ops dashboard](docs/yardsignal-dashboard.jpg)

## Working prototype flow

1. Register a fictional facility and inspect its operational zones.
2. Record a planned acquisition, source, capture window, cost, and rights state.
3. Review proposed counts by zone and optionally attach a local image preview.
4. Approve the observation into a point-in-time record.
5. Approve the resulting draft signal as a separate decision.
6. Load a fictional customer entitlement and generate an eligible CSV or JSON file locally.

## Implemented capabilities

- Operating overview with queue, coverage, acquisition, and rights exceptions.
- Searchable facility registry with locally created demo records.
- Facility workspace with editable zone labels, types, inclusion rules, notes, trends, provenance, observations, and signals.
- Acquisition ledger with source, status, resolution, cloud threshold, fictional cost, and rights state.
- Human review queue with editable zone counts, local image preview, review notes, approval, and return actions.
- Reviewable signal ledger with an independent approval gate and isolated draft recalculation.
- Customer-scoped export composer with field entitlements, facility entitlements, rights checks, local CSV and JSON generation, and export history.
- Versioned browser storage and a reset control for repeatable demos.
- Clear boundary between observed candidate inventory and modeled completion or shipment ranges.

## Deliberate prototype boundaries

- No paid imagery or data service is connected.
- No real provider order is placed by the acquisition form.
- Uploaded image previews stay in browser memory and are not persisted.
- No source imagery is included in customer exports.
- No account system, shared database, automated detection model, provider credential, or customer publishing workflow is included yet.
- Commercial imagery use requires explicit rights for machine learning, contractors, storage, derived outputs, and multi-customer sale.

## Public demo

The Cloudflare Workers deployment is a shareable prototype. Each visitor starts with the same fictional defaults, while any edits remain in that visitor's browser storage and are not shared with other visitors.

[Open the YardSignal Ops prototype](https://yardsignal-prototype-dev.buxtonbycha.workers.dev)

## Local development

```bash
npm install
npm run dev
```

The development server prints the local preview URL when it starts.

## Verification

```bash
npm run test
npm run lint
```

The test command builds the Cloudflare Worker output before running the rendered-HTML checks.
