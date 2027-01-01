import type { ProjectSeedInput } from '@/server/models';

/**
 * The 21 projects shown on the home graph and the case-study pages.
 *
 * Every claim comes from the project's own repo. Nothing here is invented:
 * no made-up versions, numbers, or dates.
 *
 * `graph.weight` is the size tier (3 = flagship). `graph.cluster` mirrors
 * `domain`. `order` sorts within a cluster. `links` is left out where there is
 * no public URL; add them in the admin later.
 */
export const projects: ProjectSeedInput[] = [
  // ───────────────────────────── Web3 ─────────────────────────────
  {
    title: 'Settleo',
    slug: 'settleo',
    domain: 'web3',
    summary:
      'A platform for settling peer-to-peer and OTC crypto trades. Only one service is allowed to move money.',
    role: 'Architect & platform engineer',
    stack: [
      'TypeScript',
      'Node.js 22',
      'gRPC',
      'TigerBeetle',
      'Redis Streams',
      'MongoDB',
      'zod',
      'prom-client',
      'Next.js',
      'styled-components',
    ],
    heroText: 'A crypto settlement platform where only one service can move money.',
    longDescription: `## What it is

Settleo settles peer-to-peer and over-the-counter (OTC) crypto trades. It is
non-custodial: users keep control of their funds and the platform never holds
them. The code is split across many repositories: about eighteen small backend
services, three apps (consumer, business and operator), and the Solidity escrow
contracts.

## The problem

If many services can each change balances, sooner or later two of them disagree
about how much money exists. That is how double-spends happen. Settleo avoids it
with one rule: money moves in one place only.

## How it works

One service, \`settleo-ledger\`, is the only one that can write to the balance
database. Every other service has to ask it. The ledger uses double-entry
bookkeeping: each movement takes an amount from one account and adds it to
another, so the books always balance and an account cannot be overdrawn. Amounts
are whole integers, never floats.

A trade settles in small steps that are safe to retry. The crypto is locked in
escrow, the ledger places a matching hold, and when two of the three parties
approve, the payout goes through as one batch that fully succeeds or fully
fails. Risky withdrawals wait until a human operator approves them in the
console.

Services do not trust each other. Every internal call is signed and carries a
one-time token, so a captured call cannot be replayed.

## Tests and limits

The ledger rules have property tests and integration tests that run against the
real balance engine. Threat models were written before the feature code.

Three parts are not built yet: the key-signing service, the payment processor,
and on-chain balance reads. They are stubs that refuse to run instead of
returning fake results.`,
    graph: { cluster: 'web3', weight: 3 },
    order: 1,
    featured: true,
    relatedPostSlugs: ['settleo-single-writer-ledger-tigerbeetle'],
  },
  {
    title: 'NFTMixer (Go)',
    slug: 'nftmixer-go',
    domain: 'web3',
    summary:
      'A tool for building generative NFT art collections. I rewrote it from an older C# app into Go and Next.js and fixed its security holes on the way.',
    role: 'Rewrite author (solo)',
    stack: [
      'Go 1.26',
      'chi',
      'MongoDB (v2 driver)',
      'AWS S3 / MinIO',
      'SIWE (EIP-4361)',
      'secp256k1',
      'Next.js 16',
      'React Flow',
      'Playwright',
    ],
    heroText: 'A Blazor app rewritten in Go and Next.js, with the old security holes closed.',
    longDescription: `## What it is

NFTMixer builds generative NFT art collections. You upload layered PNG art, say
how the layers combine and how rare each option is, generate thousands of
combinations, pick the ones you want, and export the images with marketplace
metadata.

This version is a full rewrite of an older C#/.NET Blazor app. The backend is Go
and the frontend is Next.js. It does everything the C# app did.

## Most of the rewrite was frontend

The old app's UI framework, Blazor Server, has no Go equivalent. The engine,
image compositing and storage were easy to port. The whole interface had to be
rebuilt in TypeScript. The design doc says it directly: "Roughly 70% of this
rewrite is frontend work, and none of it is Go."

There was no data migration. The old data was declared disposable and the schema
starts fresh, so there was no risky cutover.

## Real login

The C# app believed whatever wallet address the browser sent, so anyone could
log in as anyone. The Go version uses Sign-In with Ethereum. The user signs a
one-time challenge, and the server recovers the address from the signature. You
cannot claim an address you cannot sign for. The challenge is tied to the wallet
it was issued to.

## Ownership comes from the session

No handler reads the wallet from the URL or the request body. It uses the wallet
in the session, and that wallet is part of every database query. A handler that
forgets to check ownership finds nothing, so it cannot leak someone else's data.
In the C# app, ownership was read from the URL.

## One generator

The C# app had two "generate" buttons that produced different collections. One
of them could hang forever when the art could not produce enough unique
combinations. The Go version has one generator. It retries a limited number of
times, then fails with a clear "not enough combinations" error. Numbering has no
gaps, and the same seed always produces the same collection.

## Tests and limits

Almost every source file has tests next to it. Storage tests run against a
throwaway database.

Known limits, from the README:

- The CI workflow file is not committed. The quality gates (format, vet, race
  tests, vulnerability scan) are defined but not proven to run on every push.
- Graceful shutdown is verified on Linux, not on the Windows dev machine.
- The login rate limiter is per process, so N replicas allow N times the limit.
- Stolen refresh tokens are only partly handled. The schema catches two uses at
  the same instant, but not theft discovered later.`,
    graph: { cluster: 'web3', weight: 3 },
    order: 2,
    featured: true,
    relatedPostSlugs: ['nftmixer-net-to-go-parity-rewrite'],
  },
  {
    title: 'GKOI Platform',
    slug: 'gkoi-platform',
    domain: 'web3',
    summary:
      'The backend for an NFT platform. Wallet login and the presale allow-list each run as their own small service so they can be audited separately.',
    role: 'Backend engineer',
    stack: [
      'Node.js',
      'TypeScript',
      'Express 5',
      'Mongoose 9',
      'Redis (ioredis)',
      'merkletreejs',
      'ethers 6',
      'IPFS (Pinata)',
      'migrate-mongo',
      'Prometheus',
    ],
    heroText: 'The code that decides who can mint lives in small services that are easy to audit.',
    longDescription: `## What it is

GKOI is the backend for an NFT platform. It is three small services instead of
one big one. The split follows one question: does this code decide who can mint,
or who is an admin? If yes, it gets its own small service, away from the large
API that changes often.

## Wallet login

To log in, a user signs a message with their wallet. A common bug is the client
and the server each building that message slightly differently. GKOI builds the
message on the server, stores it, and checks the signature against the stored
copy. The client signs it as-is.

Each kind of failure returns its own reason, so a slow or replayed login can be
told apart from a wrong signature. Those reasons feed an alert.

## The presale allow-list

The allow-list uses a Merkle tree. That is a way to prove a wallet is on a list
without publishing the list. Only one 32-byte value, the root, goes on-chain.
The list can be any size without raising minting costs, and each wallet proves
it belongs with a short proof the contract checks cheaply.

The service caches the sorted list of addresses the tree is built from, so a
cached proof is identical to a fresh one. The list and the root are cleared
together on every add or remove.

## Services that check each other

The three services share no secret and no database. Every call between them is
signed and carries a one-time token with a short time window, so a captured
request cannot be replayed. Each caller gets only the one permission it needs.

## Tests and security

All three services have unit tests. Two also have HTTP-level tests; the
whitelist service does not. The auth service ships a \`SECURITY.md\` and a dated
\`SECURITY_AUDIT.md\` that lists findings with file and line references.`,
    graph: { cluster: 'web3', weight: 2 },
    order: 3,
    featured: true,
    relatedPostSlugs: ['gkoi-merkle-whitelist'],
  },
  {
    title: 'GKOI Contracts',
    slug: 'gkoi-contracts',
    domain: 'web3',
    summary:
      'The smart contracts behind GKOI. The NFT collection hands royalty enforcement to a separate contract the creator can swap out.',
    role: 'Smart-contract engineer',
    stack: [
      'Solidity',
      'Foundry',
      'Hardhat',
      'SeaDrop (ERC721A)',
      'ICreatorToken / ITransferValidator',
      'ERC-2981',
      'OpenZeppelin',
      'CREATE2 + EIP-1167',
    ],
    heroText: 'NFT royalties enforced by a rule the creator controls and can replace.',
    longDescription: `## What it is

The on-chain side of GKOI: a set of Foundry/Solidity repos. The main contract is
the NFT mint collection. Next to it are a factory that creates collections at a
predictable address, and a router that lets an approved marketplace move tokens
for a holder.

## How royalties work here

NFT royalties are easy to skip on secondary markets, so it helps to be exact
about what this contract does.

The royalty is an on-chain rate (the ERC-2981 standard). A marketplace can
choose to honour it. Enforcement is a separate step: on every transfer the token
calls a validator contract that the owner points it at. The validator can allow
or block the transfer. If the validator address is zero, nothing is enforced.

So royalties are not guaranteed on-chain. The contract gives the creator a hook
that can enforce them, and the creator can swap it. The rate is capped at 100%,
and a zero-address royalty receiver is rejected.

## Transfers start paused

In one variant, transfers start paused. Approvals and transfers revert until the
owner turns them on, so until then the tokens cannot leave their owner. Other
variants cover tokens that can never be transferred and a randomized reveal.

## Tests and security

There are eleven Foundry test suites with unit and fuzz tests. A mock validator
that always reverts proves the token really calls the validator and that the
validator can block a transfer.

The defaults are cautious: transfers paused, rate capped, enforcement opt-in and
owner-only, presale signatures single-use with a five-minute deadline.

One risk comes from the router's own code comments: a careless or malicious
owner can authorise a channel that lets approved tokens be moved.`,
    graph: { cluster: 'web3', weight: 2 },
    order: 4,
    featured: true,
    relatedPostSlugs: ['erc721ac-enforceable-royalties'],
  },
  {
    title: 'Settleo Escrow',
    slug: 'settleo-escrow',
    domain: 'web3',
    summary:
      'Settleo’s trade escrow. A smart contract that releases funds only when two of three parties agree, so nobody can move the money alone, including the platform.',
    role: 'Protocol & backend engineer',
    stack: [
      'Solidity 0.8.28',
      'Foundry',
      'OpenZeppelin v5',
      'TypeScript',
      '@noble/curves',
      'gRPC',
      'MongoDB',
      'TigerBeetle (via ledger)',
    ],
    heroText: 'A 2-of-3 escrow. No single party can move the funds, including the platform.',
    longDescription: `## What it is

Settleo Escrow holds the crypto side of a peer-to-peer trade until the agreed
conditions are met. It has two parts: a smart contract that locks the funds and
cannot be changed after deployment, and an off-chain service that runs the trade
and records every settlement in Settleo's ledger.

## How 2-of-3 works

There are three parties: buyer, seller and arbiter. Each one calls the contract
to vote. The contract settles as soon as two different parties vote for the same
outcome. It is on-chain voting, not a multisig and not off-chain signatures. One
party voting many times never reaches the threshold.

## The platform has no vote

The platform's operator can open an escrow but cannot vote. The arbiter is only
a tie-breaker. Funds can leave in two ways:

- Two of the three parties approve.
- The deadline passes, and anyone triggers a refund to the seller. This means a
  missing or malicious operator can never trap someone's money.

Raising a dispute stops the deadline clock. A disputed escrow can only end with
a 2-of-3 vote.

Payouts update the contract's state before sending money and are protected
against reentrancy. Funds sent straight to the contract are rejected; money can
only come in through the deposit function.

## The off-chain service

A companion service submits the on-chain transactions. It reads the chain before
acting and skips anything already done, so a retry never submits twice. It never
changes balances itself. It goes through the ledger: a hold when the escrow is
funded, a single payout batch on release, and a cancelled hold on refund.

A separate dispute service uses the same 2-of-3 rule. A voter's role comes from
their verified identity, so one operator cannot vote twice under two roles.

## Tests and limits

The contract has 46 unit tests, 5 fuzz tests and 3 invariant tests. The
invariants check that the contract always holds exactly what it owes and that
finished escrows hold nothing. A threat model lists sixteen threats, each with a
mitigation and a named test.

Two limits: the contract has not been audited yet, and mainnet waits on a clean
external audit. The component that will hold real party and operator keys is
not built yet.`,
    graph: { cluster: 'web3', weight: 2 },
    order: 5,
    featured: true,
    relatedPostSlugs: ['settleo-2-of-3-escrow'],
  },
  {
    title: 'NFTMixer (.NET)',
    slug: 'nftmixer-net',
    domain: 'web3',
    summary:
      'The original NFT art builder, written in C#. It had a full feature set and security flaws serious enough to justify the Go rewrite.',
    role: 'Predecessor codebase (rewritten as nftmixer-go)',
    stack: ['C#', '.NET 6', 'Blazor Server', 'EF Core 6 / PostgreSQL', 'SixLabors.ImageSharp', 'Docker'],
    heroText: 'The first version: full of features, but not safe to ship.',
    longDescription: `## What it is

NFTMixer (.NET) is the original NFT art builder, the app the Go version
replaces. It is a C#/.NET Blazor Server app on PostgreSQL with a real feature
set: sources, assets, variants, traits, rarities, a node graph, generate,
curate, render and zip. It has about 40 database migrations from 2022 to 2026.
It is kept as a read-only reference.

## Why rewrite instead of patch

Two reasons. First, Blazor Server has no Go equivalent, so the whole interface
had to be rebuilt no matter how clean the engine port was. Second, the app saved
everything to local disk on a volume that "must never be lost", which made it
unsafe to run in containers.

## The flaws

Each of these has a specific fix in the Go version:

- **Login that checks nothing.** The server believed whatever wallet address the
  browser sent. Anyone could log in as anyone, including an admin.
- **An open database dump.** One endpoint returned the full database dump with
  no authorization check.
- **Ownership read from the URL.** A download endpoint built its file path from
  the URL, so anyone could download anyone's output.
- **Sessions that never expire.** Tokens lived in an in-memory map, and the
  cleanup method was empty.
- **A live API key in git.** The key and secret were hardcoded and committed.
  They are treated as compromised and were not carried over.
- **IPFS publishing that never worked.** The function returned before it
  uploaded anything.

## Two generators

The app had a "Process Paths" button and a "Process Paths (Accurate)" button.
They produced different collections. The "accurate" one could hang forever when
the art could not produce enough unique combinations, and it left gaps in the
numbering. The Go version has one correct generator.

## Why it is listed here

This was a working product, not a toy. It shows where the Go rewrite started
from, and why its foundations could not be kept.`,
    graph: { cluster: 'web3', weight: 1 },
    order: 6,
    featured: true,
    relatedPostSlugs: ['nftmixer-net-blazor-predecessor'],
  },
  {
    title: 'GKOI Apps',
    slug: 'gkoi-apps',
    domain: 'web3',
    summary:
      'The GKOI web apps: an admin dashboard, the public mint site, and an NFT gallery. The admin turns blockchain tasks into plain buttons.',
    role: 'Frontend engineer',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'Privy + wagmi + viem', 'TanStack Query / SWR', 'Tailwind v4', 'Playwright'],
    heroText: 'An admin where blockchain tasks are plain buttons.',
    longDescription: `## What it is

The user-facing side of GKOI: three Next.js apps. There is an operator
dashboard, the public mint site, and an NFT gallery. None of them stores data.
They fetch everything from the platform services, and the server re-checks every
action.

## Buttons instead of transactions

For almost every admin task, the operator does not sign a blockchain
transaction. They click a labeled button. The button calls a backend the
operator is already logged into, and the chain and indexing work happens on the
server. A toast shows progress and then the server's own result or error
message. The operator can add, reindex or remove an NFT collection without
thinking about transaction data or gas.

The login token is stored in an HttpOnly cookie, so scripts on the page cannot
read it.

## The one direct chain write

There is one real chain write in the admin: a token redeem/claim. It goes
through the operator's own connected wallet, never a key held by the server.
Contract state that only needs reading is shown as plain values on the
dashboard.

## Tests and limits

The admin has end-to-end Playwright tests for the operator routes. All three
apps run the same lint and type-check gates.

On the public mint site, the on-chain buy path is currently commented out behind
a "SOLD OUT" state. It is kept so the presale can be turned back on. What runs
today is the eligibility check, the claim code, and the sold-out screen.`,
    graph: { cluster: 'web3', weight: 1 },
    order: 7,
    featured: true,
    relatedPostSlugs: ['gkoi-admin-chain-ops-ui'],
  },

  // ─────────────────────────── Security ───────────────────────────
  {
    title: 'Sentova',
    slug: 'sentova',
    domain: 'security',
    summary:
      'A security agent for computers and phones. It only acts on orders that are signed by the server and verified on the device first.',
    role: 'Solo engineer',
    stack: [
      'Go 1.26',
      'go.work workspace',
      'Wails',
      'Windows WFP',
      'ETW',
      'DPAPI',
      'Ed25519 directives',
      'Named-pipe IPC',
    ],
    heroText: 'Device protection with one rule: check the signature before doing anything.',
    longDescription: `## What it is

Sentova protects devices. There are desktop and mobile apps backed by one Go
service. Each device runs five modules: network filtering, scanning for known
indicators of compromise, device-hardening scoring, behaviour monitoring, and
ransomware defence. A server engine turns their signals into one of three
verdicts: protected, at-risk, or compromised.

Sentova does not claim to stop every attack. A per-platform tracker records what
actually works. In this build, only the Windows desktop has real, tested
enforcement across all five modules. Every other platform is planned or
specified, and the mobile app shows that in its capability panel.

## One shared core

The repo is a single Go workspace. A \`core\` package is compiled into both the
server that signs protection orders and the agent that verifies them. Both sides
run the same code, so the wire and signature formats cannot drift apart.

## Signature first

An agent that can kill processes and quarantine files is dangerous if someone
else can control it. So the path from "a decision was made" to "the agent acts"
is a series of checks, and any failure stops the order.

The caller's identity is checked once, when it connects. Operations that change
things also need a trusted integrity level. Then the order is verified in a
fixed sequence:

1. Check the order is for this device.
2. Find the pinned signing key.
3. Verify the Ed25519 signature.
4. Only then check the expiry and the list of allowed actions.

Expiry is checked after the signature so a forged expiry date is never read.
Every verified order goes through one shared enforcer with a replay guard, so
the same order cannot run twice.

## Two processes

The desktop agent is two processes. The UI app has no privileges; it can only
make requests. A separate service runs as SYSTEM, has no network listener, and
is the only thing that can kill or quarantine. They talk over a local named
pipe. The privileged service depends on only two third-party libraries: the pipe
library and the OS bindings.

The process killer confirms a process's identity again right before acting, in
case the process ID has been reused.

## Ransomware response on the device

Ransomware defence works without contacting the server. Canary files and
mass-encryption checks trigger a local response that kills the responsible
process and quarantines the touched file. If the event has no process ID, it
still quarantines the file.

Every "what Sentova did" message reports what actually happened. A check over
the shipped strings bans a fixed success sentence, so the product cannot claim
an action it did not take.

## Tests and limits

Decision logic, IPC, verification, the replay guard and scanning are covered by
Go unit tests that use fake OS ports, so they run anywhere.

The real system-changing operations (network filtering, the OS telemetry feed,
the process kill) need elevation and were not run on this non-elevated build.
What did run without elevation: the authenticated named-pipe round trip,
including an integrity-gated operation, and the at-rest encryption round trip.

An attacker with kernel-level or SYSTEM access is out of scope for this phase.`,
    graph: { cluster: 'security', weight: 3 },
    order: 1,
    featured: true,
    relatedPostSlugs: ['sentova-signed-directive-enforcement'],
  },
  {
    title: 'Sentova MTD',
    slug: 'sentova-mtd',
    domain: 'security',
    summary:
      'An anti-spyware service. It checks a phone’s diagnostic data against a list of known spyware indicators using a fast database lookup.',
    role: 'Solo engineer',
    stack: [
      'Go 1.26',
      'MongoDB',
      'Redis',
      'STIX 2.1',
      'AES-256-GCM field crypto',
      'HMAC S2S',
      'Next.js frontends',
    ],
    heroText: 'Finding known spyware with an index lookup instead of a slow scan.',
    longDescription: `## What it is

Sentova MTD (Mobile Threat Defense) is an anti-spyware service inside the
Sentova platform. You upload a phone's diagnostic data, an iOS sysdiagnose or an
Android bug report. The service checks it against a feed of known spyware
indicators (IOCs, "indicators of compromise") and returns a verdict. It has its
own database.

## Lookup instead of parsing

Threat feeds ship indicators as STIX patterns. A pattern is a small expression
that has to be parsed. Checking thousands of patterns against every value would
be slow and get slower as the feed grows.

So MTD parses each pattern once, when the feed is loaded. It pulls out every
"this kind of thing equals this value" comparison and stores them in an indexed
list. Matching is then an index lookup.

Some STIX fields are left unmapped on purpose. Where the phone data has no
comparable value, mapping the field could make a real infection look clean.

## Matching in two steps

First, one database query finds candidates by value only. Then code checks the
exact (value, kind) pair in memory.

Asking the database to match value and kind together looks simpler, but it is
wrong on this kind of index. It can match the value in one list entry and the
kind in a different one, which gives a false positive.

Feed updates are written as a new version, and the "active" pointer moves in one
step. A half-written feed is never matched.

## Privacy and tenant isolation

The people this protects may be targeted by governments, so isolation and
deletion are built into the data model.

- Every record has an account ID and every query filters on it. A tenant sees
  its own indicators and the shared set, never another tenant's data.
- Identity comes from the verified service-to-service context, never from the
  request body.
- Sensitive fields (device identifiers, extracted records, the raw upload,
  matched values) are encrypted per field and never indexed. Threat names stay
  readable so they can be shown.
- Expiry indexes delete uploads and verdicts automatically, and a scoped delete
  handles erasure requests.

## Tests and limits

Unit tests cover encryption, matching, STIX parsing, verdicts and feed handling.
They use an offline fixture and need no network. Loading the same feed twice
changes nothing.

Two limits. The fast lookup depends on the index existing, and no test checks
the query plan. And the platform's security review covers an older set of
services, not MTD, although MTD follows the same reviewed conventions.`,
    graph: { cluster: 'security', weight: 2 },
    order: 2,
    featured: true,
    relatedPostSlugs: ['sentova-mtd-stix-index-seek'],
  },

  // ─────────────────────────── Commerce ───────────────────────────
  {
    title: 'Managerenta',
    slug: 'managerenta',
    domain: 'commerce',
    summary:
      'A rental management app for landlords. Its backend structure and permissions engine became the template for several of my other apps.',
    role: 'Solo engineer',
    stack: [
      'Next.js 16',
      'TypeScript',
      'Mongoose 9',
      'Redis (ioredis)',
      'AWS S3 + sharp',
      'AWS-IAM-style policy engine',
      'Vitest',
      'Playwright',
    ],
    heroText: 'A rental app whose backend became the template for my other apps.',
    longDescription: `## What it is

Managerenta is a property and rental management app for landlords. One
deployment serves many customers, and their data never mixes.

Its backend structure is also the template for my other business apps: Chekka,
Mogadget and Golden Bite all started from it. A new app can spend its time on
its own problem instead of rebuilding the basics.

## Three layers

All server code is server-only, so database handles, storage clients and secrets
cannot end up in the browser bundle. It is split into three layers:

- **Model**: the database schema and data access. Rules like soft-delete and
  signed image URLs live in the schema, so every read gets them.
- **Service**: business rules and caching. It combines models, cache and file
  storage.
- **Route**: check permission, validate input, call the service, format the
  response. Nothing else.

One wrapper runs the shared steps for every route in a set order. The cheap CSRF
check runs before the rate limiter, so a rejected request does not use up a
rate-limit token.

## Permissions

Access control is a policy engine modelled on AWS IAM, not role checks scattered
through the code. The decision function has no database calls and no clock, so
it is easy to test fully. The rules match AWS: deny by default, an explicit Deny
always wins, and access needs a matching Allow.

Before any policy is read, a tenant check runs. Even an "allow everything"
policy cannot reach another customer's data. Personal users and organization
members go through the same code path.

This engine replaced ad-hoc role checks after an audit found that org admins
could remove the owner.

## Tests and security

There are 93 unit-test files and 16 Playwright specs. The Playwright specs cover
auth, 2FA, passkeys, properties, tenants, organizations and the admin console.

A three-pass \`SECURITY_REVIEW.md\` lists about 40 findings. The biggest one: 2FA
was never enforced at login. The toggle did nothing. That was fixed with a
proper two-step flow. Other findings included a regex injection in a user
lookup, stored XSS through SVG upload, and an unauthenticated metrics endpoint
in production.`,
    graph: { cluster: 'commerce', weight: 2 },
    order: 1,
    featured: true,
    relatedPostSlugs: ['managerenta-reference-architecture'],
  },
  {
    title: 'Chekka',
    slug: 'chekka',
    domain: 'commerce',
    summary:
      'A Nigerian platform for booking a professional car inspection before you buy. Reports are locked once filed and inspections stream live.',
    role: 'Solo engineer',
    stack: [
      'Next.js 16',
      'TypeScript',
      'Mongoose 9',
      'Redis (cache + pub/sub)',
      'AWS S3',
      'Zod',
      '@react-pdf/renderer',
      'Playwright',
    ],
    heroText: 'Book a professional car inspection before you buy the car.',
    longDescription: `## What it is

Chekka ("before you buy, Chekka") is a Nigerian car-inspection platform. A buyer
books an inspection. A professional inspector checks the car and files a
structured report. The buyer reads it before paying for the car. There are five
roles: buyer, inspector, consultant, manager and admin.

## Built on the Managerenta template

Chekka uses the same server layering, route wrapper and model conventions as
Managerenta. The infrastructure is familiar, so the effort went into the
inspection product.

## Reports cannot be changed

A buyer pays to trust the report, so it must not change after it is filed, and
its numbers must come from the server. When an inspector submits, Chekka counts
the pass / minor / serious items itself from the checklist and refuses to modify
a report that is already locked. Locking also sends a live "report filed" event
to the admin channel and a "report ready" notification to the buyer.

A finished report can be shared through a read-only link that expires after
seven days. The link uses a random token, so the inspection's real ID never
appears in the URL, and it gives access to that one report only.

The buyer and admin can watch the inspector's progress live. Report PDFs are
generated on the server.

## Tests and limits

There are 15 Playwright specs covering auth, booking, the inspection flow, photo
upload, the report screen, the live feed, share links and the admin queue.

There is no unit-test runner in this repo. Safety relies on the inherited parts:
the shared route wrapper (rate limit and CSRF), rotating refresh tokens, input
validation on every request, and locked reports.

The spec the app was built from is 4,728 words.`,
    graph: { cluster: 'commerce', weight: 2 },
    order: 2,
    featured: true,
    relatedPostSlugs: ['chekka-spec-driven-build'],
  },
  {
    title: 'Golden Bite',
    slug: 'golden-bite',
    domain: 'commerce',
    summary:
      'A treats and catering business in Abuja. One app with three parts: a storefront, an operations dashboard, and a staff app for the kitchen and delivery.',
    role: 'Solo engineer',
    stack: [
      'Next.js 16',
      'TypeScript',
      'Mongoose 9',
      'ioredis',
      'Zod',
      'SWR + axios',
      'Prometheus',
      'Playwright',
    ],
    heroText: 'A storefront, a back office and a staff app in one codebase.',
    longDescription: `## What it is

Golden Bite is a premium treats, platters and event-catering business in Abuja.
The app has three parts: a customer storefront, an operations dashboard, and a
staff app for the kitchen and delivery. Adverta later copied its backend
structure.

## One file per operation

The backend has one file per operation. Every write follows the same shape: one
operation, one service call, one role check, one audit entry. There are five
roles: customer, kitchen, delivery, manager and owner.

The edge middleware only checks whether a cookie exists and redirects. It is not
a security check. The real role check runs inside every handler.

## Shared route steps

Every route goes through one wrapper that runs the same steps in the same order:
a Redis rate limit, the handler, error handling into one response format, and
metrics that always fire. Reads check the cache first, with a short expiry.

On startup the app pings Redis and throws if it fails. It does not quietly fall
back to memory, so a broken cache is noticed immediately. Audit logs are written
in a \`finally\` block so they are recorded even when the handler errors.

## Tests and limits

Tests are Playwright end-to-end only: auth, admin pages, the order lifecycle and
session persistence. They run one at a time against a local setup with no real
cloud credentials.

Two known gaps. There is no unit-test runner. And the metrics endpoint plus two
dev-only helper routes have no authentication and should be disabled or
protected in production.

Login uses signed httpOnly session cookies, hashed passwords, and time-limited
one-time-password and reset flows.`,
    graph: { cluster: 'commerce', weight: 2 },
    order: 3,
    featured: true,
    relatedPostSlugs: ['golden-bite-per-operation-iam'],
  },
  {
    title: 'Prechop',
    slug: 'prechop',
    domain: 'commerce',
    summary:
      'A campus food pre-order marketplace in Nigeria. Vendors post daily menus with a cutoff time, and students order and pay before the kitchen cooks.',
    role: 'Solo engineer',
    stack: [
      'Next.js 16',
      'TypeScript',
      'MongoDB / Mongoose 9',
      'Redis (ioredis)',
      'Paystack',
      'cron',
      'Vitest',
      'Playwright',
      'Fastify 5 + Prisma 7 + BullMQ (standalone API)',
    ],
    heroText: 'Order campus food before the kitchen cooks it.',
    longDescription: `## What it is

Prechop is a campus food pre-order marketplace in Nigeria. Vendors publish daily
menus with a cutoff time. Students order and pay before the kitchen starts
cooking. Every listing has a deadline, so most of the engineering is about time.

## Two backends

The repo has two backends for the same product. The one in production is the
Next.js + MongoDB app. There is also a standalone Fastify + PostgreSQL/Prisma
version that is not live.

## Enforcing the cutoff

The cutoff is enforced in two places.

Every order attempt is checked against the listing's times. Too early gets
"coming soon", and too late gets "cutoff has passed". A late order cannot get
through even if a background job is slow.

A scheduled job also closes each listing at its cutoff. It runs every minute,
and each job takes a Redis lock so only one server instance does the work.
Several jobs are scheduled in Lagos time explicitly. On a UTC server the nightly
reset would otherwise run an hour late and leave sold-out items hidden through
the first hour of trading.

## After the cutoff

Closing a listing is not the whole job. A separate job cancels and refunds every
order a vendor was paid for but never confirmed.

The "30 minutes left" warning is sent once per listing. A Redis lock with an
expiry handles that: the first run to take the lock sends the message. If Redis
is down, no warning is sent, which is better than sending duplicates of a
message that costs money.

## Money and stock

The client sends only IDs. The server prices the items and add-ons, rejects an
add-on that does not belong to the item, and computes the total. It starts the
payment before writing anything to the database. If that fails, it releases the
reserved stock and stores nothing.

The payment webhook verifies its signature on the raw body first. It only
handles successful charges, skips ones it has already processed, and checks that
the paid amount matches the order. Limited-quantity items use atomic Redis
reservations, so two buyers cannot both get the last portion.

## Tests and limits

Unit tests run against a throwaway database that is created per test worker and
always dropped, even if the worker crashes.

The end-to-end config uses an unusual port and refuses to reuse a server that is
already running. That rule came from an incident where the suite ran against a
different app on a shared port. It also starts the app in production mode so the
production startup checks run.

Other safety measures: idempotency keys, encrypted vendor bank details, and a
health check that passes only when both the database and Redis respond.`,
    graph: { cluster: 'commerce', weight: 1 },
    order: 4,
    featured: true,
    relatedPostSlugs: ['prechop-cutoff-scheduling'],
  },
  {
    title: 'Adverta',
    slug: 'adverta',
    domain: 'commerce',
    summary:
      'A Nigerian advertising marketplace. Businesses list for free and pay to boost. One API serves both the web app and the phone app.',
    role: 'Solo engineer',
    stack: [
      'Turborepo',
      'Hono 4',
      'Next.js 16',
      'Expo / React Native',
      'TypeScript',
      'MongoDB / Mongoose 8',
      'Redis (ioredis)',
      'zod contracts',
      'Prometheus',
      'Paystack',
    ],
    heroText: 'One typed API shared by the web app and the phone app.',
    longDescription: `## What it is

Adverta is a business advertising platform for Nigeria: list for free, boost
from ₦500 a day, and chat with buyers in the app. It has a marketplace, a
campaign builder, an advertiser dashboard, a white-label mode for agencies, and
trust-and-safety tools. It ships as a web app, a phone app and one API. The
backend is Hono and MongoDB.

## One shared contract

Neither app talks to the database. Both call the API and share the same typed
request and response schemas. The schemas are one shared package with no build
step, so changing the API breaks the build of both apps in the same commit. The
phone app can never be a version behind the endpoint.

When the phone app's login expires and several requests fail at once, it
refreshes once, so its one-time refresh token is used exactly once.

## Campaign money

A campaign has a format, a budget, spend, targeting and metrics. Spend and a
lead are recorded only if the new total stays within budget. That check is part
of the database update itself, so two requests cannot race past the budget.

The server works out which campaign a lead belongs to and ignores any campaign
ID the client sends. Totals are always recomputed. The payment webhook verifies
its signature first, moves money only on a successful charge with an exact
amount match, and handles repeated deliveries safely.

## Agencies and permissions

The agency ID comes from the session, never from the request. Having a feature
permission is not enough to reach another agency's data.

There are no roles. Permissions are a flat list of \`resource:action\` grants,
and an explicit Deny always wins. A user's permissions are loaded from the
database on every request (with a short cache), so a revoked permission or a
deactivated account takes effect within seconds.

## Tests and limits

Redis uses one connection that pings on startup and fails loudly. Read caches
never store empty results.

Unit tests refuse to run against any database whose name does not start with
\`adverta_vitest\`. CI type-checks, lints, and builds both Docker images, and
checks that they run as non-root and contain no secrets. In production the app
exits at startup if the signing secret is missing or too short.

"Per-operation" here describes the code structure and app-level permissions. It
does not mean separate database credentials.`,
    graph: { cluster: 'commerce', weight: 1 },
    order: 5,
    featured: true,
    relatedPostSlugs: ['adverta-monorepo-shared-api'],
  },
  {
    title: 'Mogadget',
    slug: 'mogadget',
    domain: 'commerce',
    summary:
      'A gadget catalog for a Lagos store. There is no cart or checkout: you browse, then tap through to a prefilled WhatsApp or Instagram chat to order.',
    role: 'Solo engineer',
    stack: ['Next.js 16', 'TypeScript', 'MongoDB / Mongoose 9', 'Redis', 'Zod', 'pino', 'Vitest', 'Playwright'],
    heroText: 'A catalog that sends buyers to WhatsApp instead of a checkout.',
    longDescription: `## What it is

Mogadget is a gadget catalog for one store in Lagos. Visitors browse and filter,
then tap "Chat on WhatsApp" or "DM on Instagram" to order. There is no cart, no
checkout, no online payment and no customer accounts. The chat opens with a
message that already names the product and price. The sale happens in the chat.

## New and used items

A new item and a used item are different kinds of record. A used unit has a
cosmetic grade, is one of a kind, and becomes "sold". A new item can be
restocked and has a quantity. One check on every write rejects any mix of the
two.

A restockable listing is hidden automatically when its quantity reaches zero.
Restocking does not unhide it. Putting it back on sale is a deliberate step.

## Click tracking

Tracking must never slow down the sale. The browser sends the click event before
leaving the page, and any failure is ignored. On the server, a counter is
incremented, then an event is added to a log. If the log write fails, the click
still succeeds.

The log stores no personal data and deletes entries after 180 days using a
database expiry index, so there is no cleanup job to maintain.

## A change of plan

The product doc originally argued for one admin login and no permission system.
The shipped app has a full permissions stack, passkeys and 2FA. The doc records
this change in a "historical note". The public click endpoint has no
authentication by design, and it carries no personal data.

## Tests

There are 39 unit-test files next to the code they test, covering the domain
rules, the product service and the client API wrappers. Playwright covers the
public catalog, the admin, admin analytics and settings.`,
    graph: { cluster: 'commerce', weight: 1 },
    order: 6,
    featured: true,
    relatedPostSlugs: ['mogadget-catalog-without-cart'],
  },
  {
    title: 'Humanz',
    slug: 'humanz',
    domain: 'commerce',
    summary:
      'The HR app in a pair of Exedos products. It owns the employee record (identity, employment, pay) while its sister app Squaddy handles shifts.',
    role: 'Backend engineer — Exedos',
    stack: [
      'TypeScript',
      'Node.js 24',
      'Fastify 5',
      'React 19',
      'Vite 6',
      'PostgreSQL 17',
      'Redis 7',
      'Zod',
      'Vitest',
    ],
    heroText: 'An HR platform where API keys are kept away from the most sensitive actions.',
    longDescription: `## What it is

Humanz is the HR platform in a pair of products built at Exedos. It owns the
employee record: identity, employment, contract, role, department, documents,
pay, joining and leaving. Its sister app Squaddy handles shifts. It is a React
19 and Fastify 5 app on PostgreSQL. For now only administrators sign in, each
with a password and a required authenticator code. This is company work built by
a small team, not a solo project.

## API key permissions

An API key's permissions are a small table. Five data areas (\`employees\`,
\`organisation\`, \`access\`, \`audit\`, \`contact\`) are each set to read-only or
read-write.

The request itself says what it needs. The first URL segment after
\`/api/admin/\` is the data area, and the HTTP method decides read or write. Both
are known before the body is read, so there is no per-route setting to forget.

Anything unknown is refused. A URL segment that is not in the table matches no
permission. A damaged permission record gives less access, not more.

## Actions keys can never take

The most sensitive actions ask a human to re-enter an authenticator code. An API
key has no authenticator, so that check does nothing for keys. Instead, keys are
blocked completely from the surfaces that create credentials, change pay rates,
run destructive bulk operations, or restore deleted records.

## Pay calculated on read

A leave balance is not stored. It is calculated on every read from the company's
default entitlement, adjusted for part-time share (to the nearest half day) or
an override, plus a list of adjustments that is only ever added to.

Pay rates have three levels: company, then site, then person. Each level
inherits from the one above. Amounts are whole cents with dated entries.
Overtime and public-holiday multipliers work the same way.

## One Bin

Anything deleted goes into one Bin and can be restored with its original ID.
Eleven kinds of record are supported, including employee, location, department,
role, public holiday and rate entry.

## Tests and limits

There are 209 Vitest files (101 server, about 108 for the web app) next to the
code. The lint step runs eight custom static checkers, each with its own tests.
The authenticator check is a dependency-free RFC 6238 implementation that
compares in constant time and accepts each code once.

Limits: nothing is deployed yet. The employee portal and the time-off request
flow are not built. The Squaddy to Humanz link is specified but not finished.
The repository is private, so there are no links.`,
    graph: { cluster: 'commerce', weight: 1 },
    order: 7,
    featured: true,
    relatedPostSlugs: ['humanz-api-key-step-up'],
  },
  {
    title: 'Squaddy',
    slug: 'squaddy',
    domain: 'commerce',
    summary:
      'The employee shift app in the Exedos pair. Weekly schedule, clock in and out, timesheets, and requests for time off, swaps and corrections.',
    role: 'Backend & platform engineer — Exedos',
    stack: [
      'TypeScript',
      'Fastify 5',
      'React 19',
      'Vite 6',
      'PostgreSQL 17',
      'Expo / React Native',
      'web-push',
      'Zod',
      'Vitest',
    ],
    heroText: 'A shift app where two approvers acting at once can never double someone’s pay.',
    longDescription: `## What it is

Squaddy (internally "Grabngo Collaborators") is the mobile-first employee app in
the Exedos pair. It has the weekly schedule, clock in and out, timesheets, and
requests for time off, shift edits, swaps and timesheet corrections, each with
approvals. It runs on its own PostgreSQL database. Two engineers built it, and
it was split out of an earlier monorepo with its git history kept.

## One place where requests are decided

Approver routes and the admin panel both turn a pending request into a decision.
They used to do it with two copies of the same logic, and an audit found the
copies drifting apart. Now both go through one module.

That module has one rule. Changing the status from \`pending\` to \`applied\` or
\`denied\` is the first statement in the transaction, and the decision's other
writes are in the same transaction. If two people decide the same request at
once, only one status change succeeds. The other transaction rolls back
completely. A timesheet correction cannot be applied twice and double someone's
hours.

The module does no permission checks. Those happen in the route before it runs.

## API key permissions

Machine access works like it does in Humanz. A key's permissions map each data
area to read-only or read-write, and the HTTP method decides which is needed. A
new endpoint that nobody has classified matches no permission, so every key is
refused until someone classifies it.

## Runs on its own

Squaddy has its own database and no shared service key. The browser app only
talks to its own origin. There are no build-time environment arguments, so one
image deploys to any environment. The build commit is stored in the image and
reported by \`/healthz\`, so a deploy check can ask the running server what
version it is.

Outbound traffic is limited to a short allow-list: an SMTP relay, AWS SMS,
instance credentials, the company's Humanz origin, and the web-push services.

## Tests and limits

Hundreds of Vitest and Jest files cover the server, web, mobile and dashboard
apps. The PostgreSQL test harness fails, instead of skipping, when no database
is reachable.

Limits:

- Dev CI runs lint only. Tests are not a merge gate, so a failing test can
  reach the dev branch.
- The suites run on a dedicated machine limited to two workers. An earlier
  unlimited parallel run rebooted the machine.
- Sign-in must match exactly one employee record or it is refused.

The repository is private, so there are no links.`,
    graph: { cluster: 'commerce', weight: 1 },
    order: 8,
    featured: true,
    relatedPostSlugs: ['squaddy-decision-core'],
  },
  {
    title: 'AiSolver CRM',
    slug: 'aisolver-crm',
    domain: 'commerce',
    summary:
      'A B2B sales CRM for multiple companies. Its lead enrichment crawler follows the rules for bots and records where every fact came from.',
    role: 'Solo engineer',
    stack: [
      'TypeScript',
      'Node.js 24',
      'Fastify 5',
      'PostgreSQL 17 (raw pg, no ORM)',
      'React 19',
      'Vite 6',
      'BullMQ + Redis',
      'MinIO (S3)',
      'zod',
      'Vitest',
    ],
    heroText: 'A sales CRM with a web crawler that follows the rules and records its sources.',
    longDescription: `## What it is

AiSolver CRM is a B2B sales CRM that serves many companies (tenants) from one
deployment. It has accounts, contacts, leads, opportunities with line items,
products, activities, notes and attachments, custom fields, automation rules,
saved reports, an audit trail, CSV import and search.

It is a pnpm monorepo with three parts: a Fastify 5 API, a React 19 + Vite web
app with its own component kit and a small custom router, and a shared package
of zod schemas that both sides compile against.

## Tenant isolation

Every tenant-owned table has a \`tenant_id\`. One function, \`currentTenantId(req)\`,
reads it from the authenticated request and never from anything the client
sends.

A dedicated test checks this. Org A creates one row of every kind. Org B then
requests each ID and expects a 404, and runs every list and report and expects
none of A's rows. Email is unique per tenant, so two tenants can each have
\`alice@acme.com\`.

## One query path, no ORM

Every query goes through one \`pg\` pool and a \`sql\` tagged-template helper.
Nothing else imports \`pg\`. The session runs in UTC, and three timeouts (connect,
statement, idle-in-transaction) are set at startup so one stuck statement cannot
hold a connection forever.

## The enrichment crawler

A BullMQ worker fills in lead details from the public web. The crawler:

- Only makes public GET requests.
- Resolves each target first and rejects private, loopback and link-local
  addresses (IPv4 and IPv6) before fetching. This blocks SSRF.
- Follows \`robots.txt\`, including \`crawl-delay\`, and rate-limits per domain.
- Identifies itself with a bot user-agent.
- Stops reading a page at 2 MiB and limits redirects.

It uses no headless browser, no cookies or login, and no anti-bot tricks.
Platforms like LinkedIn or X are only reached through a public OpenGraph card or
a licensed provider. Paid providers (Brave, Tavily, PDL, Apollo) stay off until
their key is set. Asking for one that is not configured returns
\`400 provider_not_configured\`.

Every discovered record gets an \`enrichment_sources\` row with the provider, the
\`source_url\` and \`fetched_at\`. The original page is kept in object storage. The
lead holds only the merged business fields, so every fact can be traced to its
source.

## Legal basis and deletion

The feature handles business-contact data only. The stated basis is legitimate
interest (GDPR Article 6(1)(f)) with a CCPA notice at collection. It does not
build consumer profiles or touch special-category data.

\`DELETE /api/leads/:id/enrichment\` permanently deletes that lead's source rows
and writes an audit entry with the count removed. A full erasure request also
deletes the lead.

## Tests and limits

Vitest runs against a throwaway Postgres database created for each run and
always dropped. Tests call the real Fastify app through \`app.inject()\`. They
cover tenant isolation, auth, CRUD, imports, reports and automation.

The repo's manifest still calls it "Stage 0 foundation", although the full
object model and the enrichment pipeline are built and tested. The repository is
private, so there are no links.`,
    graph: { cluster: 'commerce', weight: 2 },
    order: 9,
    featured: true,
    relatedPostSlugs: ['aisolver-crm-open-web-enrichment'],
  },
  {
    title: 'Maitura',
    slug: 'maitura',
    domain: 'commerce',
    summary:
      'A parcel delivery marketplace for Nigeria. The customer names a price and riders bid. Built in Go, with one module that is the only one allowed to move money.',
    role: 'Solo engineer',
    stack: [
      'Go 1.26',
      'Protobuf / Connect (buf)',
      'MongoDB (replica set)',
      'Redis Streams',
      'Expo / React Native',
      'Next.js 16',
      'rapid (property tests)',
    ],
    heroText: 'Customers name the price, riders bid, and only the ledger moves money.',
    longDescription: `## What it is

Maitura (internally \`e-dispatch\`) is a parcel-courier marketplace for Nigeria.
It is not ride-hailing. It works like inDrive: the customer names a price and
riders bid for the job.

It launches in Lagos and Kano together. A city is a row of configuration
(vehicles, hours, pricing band), so adding a city is an operations task, not a
code release.

## How it is built

Maitura is one Go 1.26 application made of twenty modules. Every module has the
same layout: \`domain\` (rules), \`application\` (use cases), \`ports\`
(interfaces), \`adapters\` (Mongo, Redis, payment provider) and \`transport\`.

APIs are protobuf over Connect, generated with buf. Data is in MongoDB (a
replica set). Events go over Redis Streams. Five programs run the platform:
\`api\`, \`realtime\` (driver presence and location), \`reconcile\`, \`relay\` (the
event publisher) and \`seed\`.

The repo's older planning documents describe an Express/TypeScript design and
say "no code exists". They are out of date. The actual backend is Go: more than
five hundred files and about 180 test files.

## Money

Every money field is an integer in kobo, and its name ends in \`Kobo\`. A float
stands out in code review.

The \`ledger\` module is the only one allowed to write a money entry. The
\`wallet\` is calculated from the ledger. Settleo uses the same rule. A property
test checks that the wallet can never disagree with the ledger.

## Modules keep to themselves

A module never reads another module's collections. It calls the other module
through an interface or listens for its events.

A state change and its event are saved in one MongoDB transaction, and the
\`relay\` program publishes the event afterwards. No event is sent for a write
that failed, and no saved change loses its event. Consumers ignore events they
have already handled.

## Security and regulation

The threat model was written before the code. It ranks what an attacker would
want and puts the permission system first, because controlling it gives access
to everything else. So the \`iam\` policy engine was built before the handlers
it protects.

Nigerian rules are part of the design: NIPOST for courier licensing, the NDPC
for data protection, and a wallet and payments design meant to avoid needing a
CBN money-transmitter licence.

## Limits

The two mobile apps (customer and driver) are scaffolded. The business
dashboard, operations console and public tracking site are not built yet.
Nothing is deployed. The repository is private, so there are no links.`,
    graph: { cluster: 'commerce', weight: 2 },
    order: 10,
    featured: true,
    relatedPostSlugs: ['maitura-ledger-projection-invariant'],
  },

  // ────────────────────────── Tools / Labs ─────────────────────────
  {
    title: 'Aisolver',
    slug: 'aisolver',
    domain: 'tools-labs',
    summary:
      'A task and project platform with built-in AI agents that work on your data. A custom check fails the build when the code structure is broken.',
    role: 'Solo engineer',
    stack: [
      'React 19',
      'Vite 5',
      'TypeScript',
      'Tailwind v4',
      'Fastify 5',
      'node-pg (no ORM)',
      'PostgreSQL 17',
      'WebSocket',
      'Zod',
    ],
    heroText: 'A task platform with AI agents, and a build check that guards its structure.',
    longDescription: `## What it is

Aisolver (internally "taskwise") is a task and project management platform with
built-in AI agents that work on the user's own data. Its own doc describes it as
"Todoist + Notion + a team of AI assistants that can actually do the work."

Every user gets a personal assistant agent, can hire specialist agents, and can
share them with a team. The usual task-manager features (lists, drag and drop, a
calendar, files, contacts) are what the agents work on.

## A structure check that fails the build

A small script with no dependencies checks the shape of the codebase and exits
with an error on any violation. CI and the pre-push hook both run it. A rule in
a code review gets skipped under deadline; a failing build does not.

It blocks a few specific problems: a lower layer importing an upper one, one
route importing another, and circular imports. The limit for circular imports is
zero. A comment records how the count came down: 106, 43, 13, 10, 0.

Only static imports count. A dynamic import is the approved way to break a
cycle.

## SQL injection cannot compile

Every database query goes through a tagged-template helper. The plain-string
version was deleted, so a raw SQL string does not compile. There is one reviewed
exception for the rare case that needs it.

## Live updates that survive a reconnect

Real-time updates use WebSockets. The server keeps a buffer of recent messages
per user. A client that drops briefly can reconnect and get what it missed. If
the server restarted in between, the client is told the buffer is gone and
reloads everything.

## Tests, deploy and security

Web unit tests run in a headless DOM. The API has two test setups: a fast one
with no LLM that runs every day, and a slower one for agent behaviour. Flaky
tests are not allowed.

Security: invite-only signup, admin limited to one account with 2FA, HTML
sanitising on incoming mail, and parameterized SQL enforced by the type system.

It deploys to AWS/EKS with Terraform, a private-only cluster API, a managed
Postgres database, and the web app served from a CDN.`,
    graph: { cluster: 'tools-labs', weight: 2 },
    order: 1,
    featured: true,
    relatedPostSlugs: ['aisolver-architecture-lint'],
  },
  {
    title: 'Fivestick',
    slug: 'fivestick',
    domain: 'tools-labs',
    summary:
      'A one-page marketing site for an AI automation consultancy. Static content, no backend, one animation, and full SEO.',
    role: 'Solo engineer',
    stack: ['Next.js 16', 'TypeScript', 'Tailwind v4 (CSS-first)', '@base-ui/react', 'lucide-react'],
    heroText: 'A marketing site that needed no backend, so it has none.',
    longDescription: `## What it is

Fivestick is the marketing site for an AI automation consultancy. It is a
one-page Next.js site. Its main button sends visitors to WhatsApp or a free
30-minute audit call.

## No backend

The site has no API routes, no server actions, no database and no login. The
only interactive part is an SVG animation with no dependencies. Leads go to a
WhatsApp link, so there is no form handler or lead database to secure.

The content is static, but the build is not a static export. Next's
static-export mode is not turned on, so the build is a normal server bundle that
expects a Node runtime.

## SEO and styling

Search engines find the site through static metadata: a sitemap, robots file,
social images, a web manifest and JSON-LD.

A component library was set up but never used. The page uses hand-written
components. There is no test runner and there are no environment files.

## Why it is listed here

A landing page has to load fast, read clearly and get people to click. A CMS or
a full app would have been more than the job needed.`,
    graph: { cluster: 'tools-labs', weight: 1 },
    order: 2,
    featured: true,
    relatedPostSlugs: ['fivestick-static-landing'],
  },
];
