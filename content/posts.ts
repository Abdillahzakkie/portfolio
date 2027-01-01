import type { PostSeedInput } from '@/server/models';

/**
 * Blog posts, one per project. `projectSlug` must match a slug in
 * `./projects.ts`.
 *
 * Status:
 *   - `published`: write-ups of my own products.
 *   - `draft`: client or company work (GKOI, Settleo, Exedos) and security
 *     internals (Sentova). I publish these by hand.
 *
 * `readingTime` is computed from `body`. `publishedAt` is only set on
 * published posts.
 */
export const posts: PostSeedInput[] = [
  // ─────────────────── Settleo (client, draft) ───────────────────
  {
    title: 'Building a double-entry ledger on TigerBeetle',
    slug: 'settleo-single-writer-ledger-tigerbeetle',
    status: 'draft',
    projectSlug: 'settleo',
    excerpt:
      'In Settleo, only one service is allowed to move money. Here is how that ledger is built.',
    tags: ['typescript', 'tigerbeetle', 'grpc', 'ledger', 'fintech', 'double-entry'],
    seo: {
      metaTitle: 'Building a double-entry ledger on TigerBeetle — Settleo',
      metaDescription:
        'How Settleo makes one service the only writer to a TigerBeetle ledger, with integer money, two-phase holds, and a read model that can be rebuilt from the transfer log.',
    },
    body: `In Settleo, one service is allowed to move money: \`settleo-ledger\`. Other
services can ask for a transfer, but only the ledger records it. It is the only
writer to the money database. That is why a balance can be trusted.

## Double-entry on a database built for it

Double-entry accounting is simple. Every transfer takes an amount from one
account and adds the same amount to another, so money cannot appear or
disappear. The ledger runs on TigerBeetle, a database that has accounts and
transfers built in, so I did not have to write my own balances table.

A few rules are property-tested:

- Balances always balance.
- An available balance never goes negative.
- Applying the same transfer twice has the same effect as applying it once.
- A hold is either posted or cancelled, exactly once.

## The rules as plain code

Those rules also live in an in-memory \`Ledger\` class with no I/O and no clock.
It does two jobs. It is the specification the real database adapter has to
match, and it is a fast fake for higher-level tests.

Its batch method takes a snapshot, applies the transfers, and restores the
snapshot if anything fails:

\`\`\`ts
postTransfers(transfers: readonly Transfer[]): void {
  const snapshot = this.snapshot();
  try {
    for (const t of transfers) {
      if (this.applied.has(t.id)) continue; // idempotent replay
      this.applyOne(t);
      this.applied.add(t.id);
    }
  } catch (err) {
    this.restore(snapshot);
    throw err;
  }
}
\`\`\`

Both this class and TigerBeetle refuse overdrafts, so the integration test
compares two independent implementations.

## Money is never a float

Amounts are integers in the smallest unit of the currency. They can be too large
for a JavaScript number, so they travel as decimal strings and are \`bigint\`
inside the service.

## Safe retries

TigerBeetle wants numeric IDs and the rest of the system uses string IDs. The
ledger hashes the string ID to get the numeric one. The same string always gives
the same number, so a retried transfer is a no-op instead of a second payment.

## Two-phase holds

A hold reserves money now and is committed or released later. The timeout lives
in the database: TigerBeetle cancels an expired hold by itself. A settlement
that pays a buyer and a fee at the same time is a linked batch. Either all of it
commits or none of it does.

## Signing a gRPC body

Every internal call is signed over the request body. The wire format drops empty
and zero-value fields, so a signature computed over the original object breaks
when a field is dropped.

The fix is a shared canonical form: drop the default values, sort the keys, and
JSON-encode. The sender and the verifier compute it the same way. The signed
name is the full RPC path, so a signature for one call cannot be reused for
another.

## Durability

TigerBeetle and the MongoDB read model cannot share a transaction. So the read
model is treated as a cache that can always be rebuilt from the transfer log.

The ledger stages one event per transfer through a transactional outbox. A
projector replays those events to build balances and history. A reconciliation
pass then compares the two field by field and expects no differences.

One limit: the real event sources are not all connected end to end yet. Today
the reconciliation proves that the two derived paths agree. It is not yet proof
that the whole platform reconciles in production.`,
  },

  // ─────────────────── NFTMixer (Go), published ───────────────────
  {
    title: 'Rewriting a .NET Blazor app in Go',
    slug: 'nftmixer-net-to-go-parity-rewrite',
    status: 'published',
    publishedAt: '2026-07-10T09:00:00.000Z',
    projectSlug: 'nftmixer-go',
    excerpt:
      'I ported an old .NET app to Go and Next.js. Most of the work was frontend, and some of the old behaviour was left behind on purpose.',
    tags: ['go', 'dotnet', 'nextjs', 'rewrite', 'siwe'],
    seo: {
      metaTitle: 'Rewriting a .NET Blazor app in Go',
      metaDescription:
        'What carried over from C#/.NET 6 Blazor Server to Go and Next.js, why 70% of the rewrite was frontend, and which old behaviour was deliberately changed.',
    },
    body: `The plan was "rewrite it in Go". In practice most of the work was not Go.
Knowing that early made the project manageable.

## Blazor Server is the UI

The original NFTMixer is a C#/.NET 6 Blazor Server app. Blazor Server renders
the page on the server and pushes updates to the browser over a live socket. Go
has nothing like it.

The generation engine, database access, storage and wallet login all ported to
Go without trouble. But about 70% of the work was frontend, rebuilt from scratch
in Next.js. I planned for that from the start.

One more decision removed most of the remaining risk: there was no data
migration. The existing data was declared disposable and the schema is new. No
dual writes, no backfill, and no mapping old rows to new shapes. That is usually
the riskiest part of a rewrite.

## Matching behaviour, not files

The goal was for the new app to behave like the old one. It was not to port
every file. That let me leave three kinds of C# code behind:

- **Dead code.** A whole generator library that was not the live engine, plus
  old components that nothing could reach.
- **Dangerous code.** An unauthenticated \`pg_dump\` export endpoint and a live
  Pinata key committed to the repo.
- **Unfinished code.** An IPFS publish function that returned before it
  uploaded anything.

## Real login

The original believed whatever wallet address the browser sent. There was no
signature check at all.

The Go app uses Sign-In with Ethereum. It parses the message strictly, recovers
the address that signed it, uses up a one-time nonce issued to that exact
wallet, and only then creates a session.

I did not use go-ethereum for signature recovery. Its library code is LGPL-3.0,
which adds obligations for a proprietary binary. Recovery needs only two
permissively licensed primitives:

\`\`\`go
v := sig[64] // Ethereum [R||S||V]; dcrd wants [V||R||S]
if isHighS(sig[32:64]) { return "", errMalleable } // reject malleable high-S
compact := make([]byte, signatureLen)
compact[0] = v
copy(compact[1:], sig[:64])
pub, _, err := ecdsa.RecoverCompact(compact, EIP191Hash(message))
\`\`\`

Ownership comes from the session and is part of the database query. A handler
that forgets to check ownership finds no document and returns not-found.
Sessions expire through a database TTL index. In the old app they lived forever
in an in-memory map.

## Places where the new app behaves differently

Some old behaviour was wrong, and the rewrite was the chance to fix it. Each fix
has a test.

- The original had two generators, and one could hang when it ran out of unique
  combinations. The Go engine has one generator that retries a limited number of
  times and then returns a clear error.
- Numbering used to have gaps. Now it does not.
- Layers used to misalign. Now every layer is resized to the output size.
- The old flat metadata was not accepted by any marketplace. The new schema is
  one marketplaces read.

## Images are not byte-identical

Go's image encoder is not the C# one, so the rendered bytes differ. The render
tests compare the visual structure of the image. The metadata JSON has to be
stable for marketplaces, so that is compared exactly.`,
  },

  // ─────────────────── GKOI Platform (client, draft) ───────────────────
  {
    title: 'A Merkle allow-list as its own service',
    slug: 'gkoi-merkle-whitelist',
    status: 'draft',
    projectSlug: 'gkoi-platform',
    excerpt:
      'Why GKOI runs its mint allow-list as a separate small service, and how it proves an address is on the list without putting the list on-chain.',
    tags: ['web3', 'merkle', 'nft', 'nodejs', 'ipfs'],
    seo: {
      metaTitle: 'A Merkle allow-list as its own service',
      metaDescription:
        'How gkoi-whitelist builds a Merkle tree of addresses, puts only a 32-byte root on-chain, and keeps proofs consistent with the root by caching the address list.',
    },
    body: `During a mint, a lot of people hit the system at once. GKOI keeps its
allow-list in a separate service, \`gkoi-whitelist\`, so it can scale, fail and be
audited apart from everything else. This post follows one thing: how an address
proves it is on the list, and how that proof is checked at mint time.

## Why a Merkle tree

Storing thousands of allowed addresses on the blockchain is expensive. A Merkle
tree reduces the whole list to one 32-byte value, the root. The contract stores
the root. Each user carries a small proof that their address is in the list.

The list can grow to any size without changing what is stored on-chain or what a
mint costs.

## Building the tree

Each address is hashed into a leaf. The tree is built with \`sortPairs\`, which
sorts each pair before hashing. The contract can then rebuild the same root
without agreeing on an order with the service:

\`\`\`ts
const hashedAddresses = addresses.map((addr) => ethers.keccak256(addr));
const root = new MerkleTree(hashedAddresses, ethers.keccak256, {
  sortPairs: true,
}).getRoot();
return \`0x\${root.toString("hex")}\`;
\`\`\`

An operator sets that root on the mint contract. The service never writes
on-chain. It answers three reads (the root, the proof for an address, and
whether an address is listed) plus admin add and remove.

This is a different tree from SeaDrop's own allow-list, whose leaves also carry
per-minter parameters.

## Cache the list, not the tree

The hashing should not happen on every request, so something has to be cached.
Caching a built tree is risky: rebuild it slightly differently and a proof no
longer matches the root.

So the cache stores the sorted list of addresses, which is the exact input to
the hashing. A tree rebuilt from it is identical to a fresh one. The root and
the list share one version and are cleared together, so a change shows up on the
next read. The full-list read is capped so it can never return an unbounded
result.

Contract metadata is pinned to IPFS and cached for 24 hours. Only successful
pins are cached, so a failed pin is retried.

## Why a separate service

The allow-list and login decide who can mint. They live apart from the large
\`gkoi-server\`. Each is small enough to read in full, has its own security and
audit docs, and only accepts signed calls with limited permissions. There is no
shared database and no shared admin key.`,
  },

  // ─────────────────── GKOI Contracts (client, draft) ───────────────────
  {
    title: 'How the GKOI collection enforces royalties',
    slug: 'erc721ac-enforceable-royalties',
    status: 'draft',
    projectSlug: 'gkoi-contracts',
    excerpt:
      'The collection declares its royalty rate on-chain and hands enforcement to a separate contract the creator can replace.',
    tags: ['solidity', 'foundry', 'erc721', 'royalties', 'seadrop', 'nft'],
    seo: {
      metaTitle: 'How the GKOI collection enforces royalties',
      metaDescription:
        'The GKOI collection calls an external, swappable transfer validator before every transfer, declares its rate with ERC-2981, and starts with transfers paused.',
    },
    body: `Marketplaces can choose whether to pay NFT royalties, and some stop when
they compete on fees. The GKOI collection (\`gkoi-erc721AC\`) declares its
royalty rate on-chain and hands enforcement to a separate contract that the
creator can replace.

## Rate and enforcement are separate

- **The rate** is a standard ERC-2981 declaration. Given a sale price, the
  contract reports the royalty owed. Setting it rejects a zero receiver or a
  rate above 100%. Marketplaces read this and may honour it.
- **Enforcement** is a different question: did this transfer go through a sale
  that paid the royalty? An external transfer validator, set by the owner,
  answers that.

## The hook

On every ordinary transfer, the token calls the validator the owner has set:

\`\`\`solidity
function _beforeTokenTransfers(address from, address to, uint256 startTokenId, uint256) internal virtual override {
    if (from != address(0) && to != address(0)) {
        address transferValidator = _transferValidator;
        if (transferValidator != address(0)) {
            ITransferValidator721(transferValidator).validateTransfer(msg.sender, from, to, startTokenId);
        }
    }
}
\`\`\`

The owner can change the validator. A zero address means no validator and no
enforcement. The token stays standard, and every secondary transfer passes
through a policy the creator picks.

This does not guarantee royalties on-chain. It gives the creator a hook that can
enforce them. A test with a validator that always reverts proves the token
really makes the call.

## Other controls

Transfers and approvals are paused by default and stay paused until the owner
turns them on.

Conduit pre-approval lets a holder list right after minting without a separate
approval. The conduit's own docs include a warning: "a malicious or negligent
owner can add a channel that allows for any approved ERC20/721/1155 tokens to be
taken immediately."

## Three ways to be eligible

- SeaDrop checks an on-chain Merkle proof whose leaf includes per-minter
  parameters.
- A separate presale path uses a claim signed by a role. It is single-use and
  expires within five minutes.
- The whitelist service uses a plain-address Merkle tree.

## Two ways to deploy

Standalone collections deploy from packaged bytecode to an address that can be
computed in advance. The cloneable SeaDrop line deploys a cheap minimal-proxy
clone of one existing implementation, then calls initialize. The first gives a
fully independent contract. The second is cheaper when there are many
collections.`,
  },

  // ─────────────────── Settleo Escrow (client, draft) ───────────────────
  {
    title: 'A 2-of-3 escrow where the platform has no vote',
    slug: 'settleo-2-of-3-escrow',
    status: 'draft',
    projectSlug: 'settleo-escrow',
    excerpt:
      "Settleo's escrow releases money only when two of the three parties agree. The platform that runs it cannot vote.",
    tags: ['solidity', 'foundry', 'escrow', 'web3', 'non-custodial'],
    seo: {
      metaTitle: 'A 2-of-3 escrow where the platform has no vote',
      metaDescription:
        "How Settleo's escrow contract moves funds only on a 2-of-3 on-chain vote or a time-locked refund anyone can trigger, and how the off-chain service retries safely.",
    },
    body: `Settleo's \`SettleoEscrow\` contract cannot be moved by any single party: not
the buyer, not the seller, and not the platform that operates it. The contract's
own comment says "2-of-3, never 1."

## It is a vote

People often call this a multisig. It is not. Each of three addresses
(\`buyer\`, \`seller\`, \`arbiter\`) calls \`approve\` itself, and the contract
records that caller's vote. When two different parties vote for the same
outcome, that call settles the escrow:

\`\`\`solidity
function approve(bytes32 tradeId, Outcome outcome) external nonReentrant {
    Escrow storage e = _escrows[tradeId];
    if (e.state != State.Funded && e.state != State.Disputed) revert WrongState();
    if (msg.sender != e.buyer && msg.sender != e.seller && msg.sender != e.arbiter) revert NotSigner();
    if (_votes[tradeId][msg.sender] == outcome) revert AlreadyVoted();
    _votes[tradeId][msg.sender] = outcome;
    if (_tally(tradeId, e, outcome) >= 2) { _settle(tradeId, e, outcome); }
}
\`\`\`

The tally counts three slots, so one party voting again and again never reaches
two. The three parties must be different addresses, checked when the escrow
opens. Otherwise one key holding two roles could reach 2-of-3 alone.

The operator can open an escrow and trigger a refund. It has no vote, and a test
checks that.

## Two ways out

Money leaves in one of two ways:

- Two of the three parties approve.
- The deadline passes and anyone triggers a refund to the seller.

Because anyone can trigger the refund, a missing or malicious operator cannot
trap funds.

Only a funded escrow refunds automatically. Raising a dispute stops the clock,
and a disputed escrow can only end with a 2-of-3 vote. The refund covers the
case where nobody acts. A dispute means the parties want a ruling.

## Safety

The payout updates state first: the escrow is marked finished and the locked
amount is reduced before any money moves. A failed transfer reverts the whole
settlement. There is a reentrancy guard. ETH sent directly to the contract is
rejected. \`pause\` only blocks new deposits, so locked funds can always leave.

Fuzz and invariant tests check that, for every asset, the contract's balance is
at least what it owes.

## The off-chain service

The contract enforces the threshold. The orchestrator decides which two
approvals to submit. Before each one it reads the chain. It skips a vote that is
already recorded and stops if the trade is already settled:

\`\`\`ts
for (const role of roles) {
  const signer = this.addressForRole(role, settleParties);
  if ((await this.readVote(id32, signer)) === outcomeEnum) continue; // already voted
  if ((await this.readState(id32)) === terminal) break; // a prior vote already settled it
  lastHash = await this.sendTx(signer, encodeCall(SIG.approve, [/* … */]), 0n);
}
\`\`\`

A redelivered message therefore never submits a vote twice.

The dispute service uses the same 2-of-3 rule. A voter's role comes from the
identity the gateway verified, not from the request. One operator cannot vote as
"buyer" and then as "arbiter".

## Limits

Final settlement is also recorded in Settleo's off-chain ledger as one linked
batch, with deterministic IDs so retries are safe.

The contract has not been audited. Mainnet waits on a clean external audit. The
signer that will hold real party keys in production is not built yet.`,
  },

  // ─────────────────── NFTMixer (.NET), published ───────────────────
  {
    title: 'The Blazor app that came first, and why I replaced it',
    slug: 'nftmixer-net-blazor-predecessor',
    status: 'published',
    publishedAt: '2026-07-08T09:00:00.000Z',
    projectSlug: 'nftmixer-net',
    excerpt:
      'A look back at the original .NET version of NFTMixer: a working app with four flaws that led to a full rewrite.',
    tags: ['dotnet', 'blazor', 'csharp', 'retrospective'],
    seo: {
      metaTitle: 'The Blazor app that came first, and why I replaced it',
      metaDescription:
        'A retrospective on NFTMixer (.NET): the C#/.NET 6 Blazor Server app that defined the product, and the flaws (fake login, an open database dump, a committed key, sessions that never expire) that led to the Go rewrite.',
    },
    body: `Before the Go app there was a Blazor one, and it worked. It had a real
generation engine, masters, rarity tiers, and years of database migrations. This
post covers what it did well, what was wrong with it, and why it was rewritten
instead of patched.

## Its strength was also the problem

NFTMixer (.NET) is a C#/.NET 6 Blazor Server app. The whole UI renders on the
server and is pushed to the browser over a live socket. That is productive. A
long generation run could stream its progress with almost no extra code.

But Go has nothing like Blazor Server. Once the decision was to own the stack in
Go, the whole interface had to be rebuilt in TypeScript. That is why the
migration was about 70% frontend.

Storage was the other problem. The app wrote its output to local disk, on a
volume the design notes say "must never be lost". You cannot stop and
reschedule a container like that.

## Four things that could not be kept

**1. Login that checks nothing.** The browser reported the connected wallet and
the server believed it. There was no signature challenge, so anyone could log in
as any address, including an admin. *Go fix: real Sign-In with Ethereum.*

**2. An open database dump.** An export endpoint ran \`pg_dump\` and returned the
whole dump with no authorization. *Go fix: not ported.*

**3. Ownership read from the URL.** A download endpoint built the output path
from the \`userId\` in the URL, so anyone could download anyone's output. *Go
fix: ownership is part of the database query.*

**4. Sessions that never expire.** Tokens lived in an in-memory map. The cleanup
method was empty, so the map only grew:

\`\`\`csharp
public static void RegisterToken(string token, Web3User user) {
    _activeTokens.TryAdd(token, (DateTime.UtcNow, user));
    Cleanse();
}
static void Cleanse() {

}
\`\`\`

*Go fix: every session has an expiry enforced by a database TTL index.*

There was also a live Pinata API key committed in the source. It is treated as
compromised and was not carried over.

## Two "generate" buttons

The app had a "Process Paths" button and a "Process Paths (Accurate)" button.
They produced different collections. The "accurate" one could hang when the
graph could not produce enough distinct combinations, and it left gaps in the
numbering.

That is a design problem, not a bug to patch. The Go engine has one generator
that retries a limited number of times and then fails with a useful error.

## Why it is still listed

The app reached a feature set the rewrite took seven stages to match. I keep it
visible because it shows the starting point: a working product with local state,
fake login, an open dump endpoint and a leaked key.`,
  },

  // ─────────────────── GKOI Apps (client, draft) ───────────────────
  {
    title: 'An admin where blockchain tasks are buttons',
    slug: 'gkoi-admin-chain-ops-ui',
    status: 'draft',
    projectSlug: 'gkoi-apps',
    excerpt:
      'The GKOI admin lets an operator run blockchain tasks with labeled buttons instead of signing raw transactions.',
    tags: ['nextjs', 'react', 'web3', 'wagmi', 'admin'],
    seo: {
      metaTitle: 'An admin where blockchain tasks are buttons',
      metaDescription:
        'How the GKOI admin sends on-chain operations through an authenticated backend, shows contract state as read-only values, and keeps authorization on the server.',
    },
    body: `Three Next.js apps sit in front of the GKOI platform: an admin dashboard,
the public mint site, and a gallery. None of them is a source of truth. The
server and the contracts are. The frontends fetch typed data and submit actions.

This post is about one decision in the admin: how it makes blockchain
operations easy for a person to run.

## No raw transactions

For almost every admin task, the operator does not sign a wallet transaction.
The action is a labeled button that sends a POST to a backend the operator is
already logged into. The chain and indexing work happens on the server. A toast
shows loading, then the server's own message. Nothing is sent while signed out.

Adding, deleting and re-indexing a collection all work this way.

## Contract state is read-only

The admin reads values like the owner, the current sale stage and prices
directly from the presale contract. It shows them with readable names and
formatted prices. No transaction is needed to look.

Each read can fail by itself. One unreadable value affects one field, not the
whole panel.

## The one direct chain write

There is one real chain write in the admin: a token redeem/claim. It is sent
through the operator's own connected wallet, never a key held by the server.

## Why it is built this way

Login uses cookies, so the session is never in storage that JavaScript can read.
The server re-authorizes every change and decides who is an admin. The frontend
never makes that decision.

Keeping the frontend thin puts the mint logic on the server, where it can be
checked and audited. For the same reason, the public mint site currently has its
on-chain buy code commented out behind a "SOLD OUT" state. Whether the mint is
open is decided by the server and the contract, and the UI only shows it.`,
  },

  // ─────────────────── Sentova (security internals, draft) ───────────────────
  {
    title: 'How Sentova verifies an order before acting',
    slug: 'sentova-signed-directive-enforcement',
    status: 'draft',
    projectSlug: 'sentova',
    excerpt:
      "Sentova's agent can kill processes and quarantine files. Every order it receives is verified first, signature before anything else, and runs at most once.",
    tags: ['go', 'security', 'windows', 'wfp', 'edr'],
    seo: {
      metaTitle: 'How Sentova verifies an order before acting',
      metaDescription:
        'How Sentova verifies enforcement orders over an authenticated named pipe (signature before expiry), runs them through one enforcer with a replay guard, and what was and was not tested.',
    },
    body: `An agent that can kill processes and filter network traffic is dangerous if
the wrong party controls it. In Sentova, the path from an enforcement decision
to the privileged code that acts on it gets the most protection.

## Two processes

The desktop agent is two processes. The UI has no privileges and is only a
client. A Windows service runs as SYSTEM, has no network listener, and is the
only thing that can kill or quarantine. They talk over a local named pipe, and
the privileged side has very few dependencies.

A request passes several checks before anything happens. If any check fails, the
request is refused.

## Who is on the other end of the pipe

The pipe identifies the caller by its Windows token. The token is read once,
when the connection is accepted. Looking up the process ID on each request would
be open to a PID-reuse race.

The caller must be the user who enrolled the device. Operations that change
things also need at least medium integrity, so a sandboxed or low-integrity
caller is refused. If either fact cannot be read, the request is refused.

A relayed order gets a third check. Its envelope must verify against the pinned
server key. An authenticated pipe does not make the agent trust the contents of
an order.

## Signature before every other field

Verification runs in a fixed order:

1. Check the device ID.
2. Check the algorithm.
3. Find the pinned key.
4. Rebuild the signed content and verify the signature.
5. Check the expiry.
6. Check the type and platform against the allow-list.

Expiry comes after the signature so a forged \`expiresAt\` is never read before
the signature is proven:

\`\`\`go
core := dsig.DirectiveSignedCore(env.ID, env.DeviceID, env.Type, paramsHash,
    env.CreatedAt, env.ExpiresAt, env.Nonce)
if err := dsig.VerifyB64(key, []byte(core), env.Sig.Value); err != nil {
    return Verified{}, directiveRejectedf("signature: %v", err)
}
// expiry checked AFTER signature so a forged expiry can't help
if expires < nowUnix { return Verified{}, directiveRejectedf("directive expired") }
\`\`\`

Changing any field breaks the signature. The only way to make the agent act is
an envelope the server really signed.

## One enforcer, at most once

One shared enforcer is the only code that runs a verified order through the
kill, quarantine and network-filter functions. Every path uses it, so there is
no route around its duplicate check.

The replay guard is keyed on both the order ID and its nonce. A captured order
cannot be run again by changing one of them.

Destructive actions wait for confirmation in the app. On a non-elevated run, the
missing privileged functions return a \`"degraded"\` result instead of a fake
success.

Separately, a local loop acts on the device's own detections without contacting
the server. On a critical ransomware trigger it kills the responsible process
and quarantines the touched file.

## What was tested

The real system-changing operations (network filtering, telemetry, the process
kill) need elevation. They were not run on this build because the build machine
was not elevated.

What did run: the authenticated named-pipe round trip, including an
integrity-gated operation, and the encrypted-seal round trip. The enforcement
logic is unit-tested against fake ports.

Every "what Sentova did" string reports what happened. A check over the shipped
strings bans a fixed success sentence.`,
  },

  // ─────────────────── Sentova MTD (security internals, draft) ───────────────────
  {
    title: 'Matching spyware indicators with an index lookup',
    slug: 'sentova-mtd-stix-index-seek',
    status: 'draft',
    projectSlug: 'sentova-mtd',
    excerpt:
      "Checking a phone's diagnostic data against known spyware indicators has to be fast. Sentova MTD reshapes each indicator when it is loaded so a match is an index lookup.",
    tags: ['go', 'stix', 'mtd', 'forensics', 'mongodb'],
    seo: {
      metaTitle: 'Matching spyware indicators with an index lookup — Sentova MTD',
      metaDescription:
        'How Sentova MTD turns STIX 2.1 indicators into an indexed list of values at ingest, matches in two steps, and keeps tenant data isolated and encrypted.',
    },
    body: `Sentova MTD checks iOS and Android diagnostic data against known
mercenary-spyware indicators. The indicators arrive in STIX, a standard format
for describing attacks. Parsing STIX on every scan would be slow, so the design
does the parsing when the feed is loaded.

## Parse once, then look up

A STIX 2.1 indicator carries a pattern like \`[domain-name:value = '…']\`.
Parsing patterns at match time gets slower as the feed grows.

\`sentova-mtd\` pulls every concrete comparison out of each pattern once, at
ingest, into an array of \`{kind, value}\` pairs. Values are normalized on the
way in. The raw pattern is kept for reference, but queries use an index over the
array:

\`\`\`go
// value leads (high-cardinality selector); kind narrows collisions.
{Keys: bson.D{
  {Key: "observables.value", Value: 1},
  {Key: "observables.kind", Value: 1},
}},
\`\`\`

Value comes first because it narrows the candidates the most. A hash or a domain
matches very few records. \`kind\` then narrows what is left.

A STIX field is left unmapped when the phone data has no comparable value.
Mapping it anyway could make a real infection look clean.

## Two steps, and why one query is wrong

Matching is two steps. A database query filters on value only, limited to the
caller's tenant plus the shared platform set. Then code confirms the exact
\`(value, kind)\` pair in memory.

Matching value and kind in one query looks simpler. On this kind of index it can
match the value in one array element and the kind in a different one. That is a
false positive, and it could tell a journalist they are compromised when they
are not.

Normalization must also be identical on both sides or a match is missed, so both
sides run the same function.

## The lookup is not tested directly

Because the array is indexed, the first query uses an index lookup instead of
scanning the collection. That comes from the index existing. There is no test in
the repo that checks the query plan.

## Feed versions

Feeds have a version number. An ingest writes at the next version and switches
the active pointer in one update, so a half-written feed is never matched. The
version is stored in every verdict, so a result can be traced to the exact feed
that produced it.

The verdict logic is simple:

- No matches on a healthy parse: \`CLEAN\`.
- No matches on a degraded parse: \`INCONCLUSIVE\`. It is never reported as
  clean.
- Any match: \`COMPROMISED\`, with severity from the strongest matched indicator.

## Isolation and deletion

The people being protected may be targeted by governments, so the storage is
designed for that.

- Every document has an account ID. A match looks at the caller's account and
  the shared platform account, never another tenant's.
- Identity comes from the verified service-to-service context, never from a
  request body.
- Fields that reveal a person or device are encrypted and never indexed. The
  list endpoint leaves them out, so listing decrypts nothing.
- Documents expire automatically, and there is a scoped delete. The raw upload
  is stored encrypted inside the document, so deleting it leaves no separate
  file behind.

Spyware family names (Pegasus, Predator, Reign) are fine to show. The indicator
values behind them never leave the encrypted store.`,
  },

  // ─────────────────── Managerenta, published ───────────────────
  {
    title: 'The backend template I reuse across my commerce apps',
    slug: 'managerenta-reference-architecture',
    status: 'published',
    publishedAt: '2026-07-14T09:00:00.000Z',
    projectSlug: 'managerenta',
    excerpt:
      'Managerenta is a rental management app. Its backend structure is also the template my other apps start from.',
    tags: ['nextjs', 'architecture', 'mongodb', 'redis', 'patterns'],
    seo: {
      metaTitle: 'The backend template I reuse across my commerce apps',
      metaDescription:
        'How Managerenta became my Model, Service, Route template: rules in schema hooks, a route wrapper with CSRF before rate limiting, an IAM-style policy engine with a tenant check, and a three-pass security review.',
    },
    body: `Managerenta is a property and rental management app. It is also the thing
I have reused most, because its backend structure became the template for my
other commerce apps. This is a tour of that template.

## Why have a template

Every new product has new parts: its domain, its lifecycle, its pricing rules.
Underneath, a lot is the same. A request is authenticated, validated, sent to
the database, cached, and returned as JSON.

If I rebuild that each time, I end up debugging the new parts and the plumbing
together. Managerenta fixes the plumbing once. Chekka and Mogadget both started
from it.

## Three layers

All server code is marked server-only, so the database, storage and secrets
cannot end up in the client bundle. There are three layers:

- **Model**: schema and data access. Rules live in schema hooks.
- **Service**: business logic and caching.
- **Route**: check permission, validate, call the service, format the response.

One rule makes the layers easy to test separately: model reads never throw. Each
database function returns \`null\` or an empty result on error. The service
decides what "nothing" means, and the route decides the HTTP status:

\`\`\`ts
const timer = databaseResponseTimeHistogram.startTimer();
try {
  const result = await Property.findOneAndUpdate(
    { _id, userId, deleted: false }, { $set: payload }, { returnDocument: "after" });
  if (!result) throw ErrPropertyNotFound;
  timer({ operation, collection, method: "updatePropertyDB", success: "true" });
  return { ...result.toObject(), id: result.id };
} catch { timer({ ...,  success: "false" }); return null; }
\`\`\`

Ownership is part of the query filter (\`userId\` above). It is not a separate
check afterwards. A handler that forgets to limit its read finds nothing.

In the route wrapper, the cheap CSRF origin check runs before the rate limiter.
A rejected request does not use up a rate-limit token.

## Permissions

Access control is a policy engine modelled on AWS IAM. It works out an
"effective owner": the user's own ID, or the organization owner's ID once the
user has switched into an organization. Organization members and personal users
go through the same code.

The engine has no I/O and reads no clock, so it can be unit-tested fully. It
follows the AWS rules: deny by default, and an explicit Deny wins.

The tenant check runs before any policy is read. A request that crosses into
another organization is denied first, so even a wildcard policy cannot cross
tenants.

## Tests and the security review

- 93 Vitest files run against throwaway databases that are dropped afterwards.
- 16 Playwright specs cover auth, 2FA, passkeys, and a path through the whole
  app.
- A three-pass security review lists about forty findings.

The finding I mention most is S1: "2FA was never enforced on login; the toggle
was decorative." The feature looked finished and was not. Writing the audit down
is what caught it.`,
  },

  // ─────────────────── Chekka, published ───────────────────
  {
    title: 'Building Chekka from a written spec',
    slug: 'chekka-spec-driven-build',
    status: 'published',
    publishedAt: '2026-07-12T09:00:00.000Z',
    projectSlug: 'chekka',
    excerpt:
      'Chekka sells trust in a used-car purchase, so I wrote down what "verified" means before writing any routes.',
    tags: ['nextjs', 'spec-driven', 'mongodb', 'product'],
    seo: {
      metaTitle: 'Building Chekka from a written spec',
      metaDescription:
        'How Chekka, a car-inspection product, was built as a Next.js 16 app from a 4,700-word specification that includes its own route and model conventions.',
    },
    body: `Chekka's pitch is "before you buy, Chekka". An independent professional
inspects a used car so the buyer is not guessing. The product is trust, so what
"verified" means could not be decided halfway through the build. Chekka started
from a written spec.

## The spec

The spec is 4,728 words across 596 lines. It has twelve numbered core features
and a section on the tech stack and conventions.

The most useful part is that it includes the code skeleton. The build follows
that skeleton exactly, so scope was settled before coding started.

The conventions are not new. Chekka uses the same server-only structure, route
skeleton, schema hooks and soft-delete as Managerenta.

## The inspection lifecycle

The main record is an inspection. Its status only moves forward:
\`submitted → assigned → (declined) → scheduled → in_progress →
report_processing → completed\`. Each step records its own timestamp.

Pricing is calculated on the server from a config the admin can change, plus a
flat surcharge for urgent jobs. The client's price is never trusted.

## Reports cannot be changed

A buyer pays to trust the report. It must not change after it is filed, and its
numbers must come from the server.

When an inspector submits, Chekka recounts the pass / minor / serious items from
the checklist and refuses to change a locked report. Locking sets the status to
completed, records the timestamps, publishes an event to the admin live feed,
and notifies the buyer.

A finished report is shared through a read-only link that expires. A random
token maps to the inspection ID for seven days. The link opens one report
without login, and the real ID never appears in the URL.

## What the spec made possible

Three things carry the product: report integrity, photo evidence, and a booking
flow that schedules real people. Those were written down before the first route
existed, so I could move fast on everything else.

There are 15 Playwright specs covering booking, the inspection flow, photo
upload, the live feed and share links. There are no unit tests in this repo.`,
  },

  // ─────────────────── Golden Bite, published ───────────────────
  {
    title: 'One operation per file, for a small business',
    slug: 'golden-bite-per-operation-iam',
    status: 'published',
    publishedAt: '2026-07-11T09:00:00.000Z',
    projectSlug: 'golden-bite',
    excerpt:
      'Golden Bite runs a storefront, an operations dashboard and a staff app. Every operation gets its own file, its own role check and its own audit entry.',
    tags: ['nextjs', 'architecture', 'iam', 'redis', 'observability'],
    seo: {
      metaTitle: 'One operation per file, for a small business',
      metaDescription:
        'How Golden Bite uses one service file per operation and five roles across a storefront, operations dashboard and staff app, with the role re-checked in every handler.',
    },
    body: `Golden Bite is a premium treats and catering business in Kubwa, Abuja. One
Next.js app serves three parts: a customer storefront, an operations dashboard,
and a staff app for the kitchen and delivery. Its backend structure is stricter
than a business this size usually gets, and later apps copied it.

## One file per operation

There are no large service objects. Each operation is its own file:
\`createOrder\`, \`updateOrderStatus\`, \`checkOrderCapacity\`, \`attachDriver\`
and so on. The model layer is split the same way, and each piece reports
metrics.

The shape is always: one operation, one service call, one role check, one audit
entry.

## Five roles

There are five roles: \`customer | kitchen | delivery | manager | owner\`. Role
groups are defined once. A wrapper limits each route to the roles it allows:

\`\`\`ts
export function withAuth(handler: TAuthedHandler, ...roles: TRole[]) {
  return async (req: Request) => {
    const session = await getSessionUser();
    if (!session) return fail(401, "Not authenticated");
    if (roles.length && !roles.includes(session.role)) return fail(403, "Forbidden");
    return handler(req, session);
  };
}
\`\`\`

The edge proxy only checks that a cookie exists and redirects. The code
describes it as "not a security boundary". The role is checked again in every
handler.

The route wrapper records timing in a \`finally\` block, whether the handler
succeeds or throws.

## Known gaps

There is no unit-test runner. Automated coverage is Playwright end-to-end tests
and a type-check.

\`/api/metrics\` and the dev routes \`otp-peek\` and \`reset-token-peek\` have no
authentication. They should be disabled in production or protected at the
ingress.

## Why do this for a small app

Once it is a habit, it costs almost nothing. Each operation is separate, has
only the access it needs, and is measured separately. I use the same approach on
the larger platforms, and Adverta later copied this exact structure.`,
  },

  // ─────────────────── Prechop, published ───────────────────
  {
    title: 'Closing food listings on time',
    slug: 'prechop-cutoff-scheduling',
    status: 'published',
    publishedAt: '2026-07-09T09:00:00.000Z',
    projectSlug: 'prechop',
    excerpt:
      "Prechop lets students order campus food before it is cooked. Every listing opens and closes at set times, and closing it on time is most of the engineering.",
    tags: ['nextjs', 'mongodb', 'paystack', 'bullmq', 'cron', 'marketplace'],
    seo: {
      metaTitle: 'Closing food listings on time — Prechop',
      metaDescription:
        'How Prechop enforces listing cutoffs: a per-minute cron job with a Redis lock in the live Next.js/MongoDB app, a delayed BullMQ job in the older Fastify/Prisma service, Paystack prepayment and atomic stock reservations.',
    },
    body: `Prechop's tagline is "order before they cook". A vendor posts a listing for
a date with a cutoff time. Students order and pay in advance. The kitchen cooks
what was ordered. The main question the system has to answer is: can this
listing still be ordered?

## Two backends

The repo has two implementations of the same product. The live one is a single
Next.js app (frontend and API) on MongoDB. It closes listings with a job that
runs every minute and a Redis lock.

An earlier version is a separate Fastify service on PostgreSQL with a BullMQ job
queue. It has the cleaner data model (money as integer kobo), but it is not
live.

## Three states

A listing is:

- **Not open yet** while its start time is in the future.
- **Orderable** between the start time and the cutoff.
- **Closed** after the cutoff.

Both backends check this on every order attempt. An order that is too early or
too late is rejected, even if a background job is running late.

## Two ways to close a listing

The earlier backend queues a delayed job, keyed by the listing ID, that fires
exactly at the cutoff. The job ID prevents duplicates.

The live app runs a job every minute. Each job takes a Redis lock so only one
server instance does the work:

\`\`\`ts
const key = \`cron:lock:\${DB_NAME}:\${job}\`;
const got = await acquireLock(key, INSTANCE_ID, ttlSeconds);
if (!got) return;
try { await fn(); } finally { await releaseLock(key, INSTANCE_ID); }
\`\`\`

Several jobs pass the Lagos timezone explicitly. Cron uses the server's local
time. On a UTC server the nightly sold-out reset would fire at 01:00 Lagos time
and leave sold-out items hidden for the first hour of trading.

## After the cutoff

When a listing closes, orders the vendor was paid for but never confirmed are
cancelled and refunded. That job holds its lock long enough to cover a slow
batch of refunds, so the next run cannot overlap it.

The "30 minutes left" warning needs more care. The job runs every minute inside
a 30-minute window, so a simple version would send the same buyer 30 messages.

The fix is a Redis key per listing, set only if it does not exist, with an
expiry longer than the window. The first run to set the key sends the message.
The key is never deleted; it just expires. If Redis is down, no warning is sent.
That is better than duplicates of a message that costs money.

## Money and stock

The client sends only IDs. Prices, items and add-on ownership are worked out on
the server.

Payment goes through Paystack. The webhook verifies its signature on the raw
body with a timing-safe comparison before doing anything else. Then it checks
whether it has seen this charge before and whether the paid amount matches the
order.

Limited stock uses atomic Redis reservations. Availability is
\`maxQuantity − committed − reserved\`, so two buyers cannot both get the last
portion.`,
  },

  // ─────────────────── Adverta, published ───────────────────
  {
    title: 'One shared API behind web and native',
    slug: 'adverta-monorepo-shared-api',
    status: 'published',
    publishedAt: '2026-07-07T09:00:00.000Z',
    projectSlug: 'adverta',
    excerpt:
      'Adverta serves a website and a mobile app from one backend. They share one contract, so an API change breaks both clients in the same commit.',
    tags: ['turborepo', 'hono', 'nextjs', 'react-native', 'monorepo', 'marketplace'],
    seo: {
      metaTitle: 'One shared API behind web and native — Adverta',
      metaDescription:
        'How Adverta serves a Next.js web app and an Expo mobile app from one Hono API in a Turborepo, with shared Zod schemas, permissions loaded on every request, and atomic budget updates.',
    },
    body: `Adverta is an advertising and marketplace product for Nigeria. It has free
listings, paid boosts, in-app chat, a campaign builder and a white-label mode
for agencies. There are two clients, a Next.js web app and an Expo/React Native
mobile app, and one backend. Everything is in one monorepo.

## One contract

Both apps call the API through one shared client. Both import the same Zod
schemas, which describe every request and response.

The shared packages are plain TypeScript with no build step. A contract change
breaks the build of both apps in the same commit. The mobile app cannot fall a
version behind the endpoint, because the endpoint's schema and the client's
input type are the same object.

When the mobile app gets several 401 responses at once, it refreshes through one
shared promise. Its single-use refresh token is used exactly once.

## Budgets that cannot be overspent

A campaign has a budget, a spend and metrics. Spending from the budget is one
atomic database update. The limit is in the query filter, so two requests cannot
both pass a check and then both spend:

\`\`\`ts
const result = await Campaign.findOneAndUpdate(
  { _id: id, $expr: { $lte: [{ $add: ["$spentNaira", amountNaira] }, "$totalBudgetNaira"] } },
  { $inc: { spentNaira: amountNaira, leads: 1 } },
  { returnDocument: "after" },
).lean<ICampaign>();
\`\`\`

The server decides which campaign a lead belongs to and ignores any campaign ID
from the client. Billing happens only when a conversation starts, and it is
keyed on a billing actor ID so fake accounts cannot drain a budget. Totals are
always recomputed.

## Permissions without roles

There are no roles. There is a flat list of \`resource:action\` permissions.
Policies are Allow and Deny statements, and an explicit Deny always wins. Groups
bundle policies.

A user's permissions are loaded from the database on every request, not read
from the token. They are cached briefly. An inactive account gets no
permissions. A revoked permission or a deactivated account takes effect within
seconds.

## The agency comes from the session

Agency white-label sits on top of this. The agency ID comes from the session.
Someone with a "manage clients" permission can manage their own agency's clients
and nobody else's. Only a platform operator can look at another tenant.

A note on naming: "per-operation" in this codebase means one data-access
function and one service file per operation, plus app-level permissions. It does
not mean separate database credentials.`,
  },

  // ─────────────────── Mogadget, published ───────────────────
  {
    title: 'A catalog with no cart (on purpose)',
    slug: 'mogadget-catalog-without-cart',
    status: 'published',
    publishedAt: '2026-07-06T09:00:00.000Z',
    projectSlug: 'mogadget',
    excerpt:
      'Mogadget has no checkout. It opens WhatsApp with a ready-to-send message, and it tracks the tap without slowing the sale.',
    tags: ['nextjs', 'mongodb', 'product', 'commerce', 'whatsapp'],
    seo: {
      metaTitle: 'A catalog with no cart (on purpose) — Mogadget',
      metaDescription:
        'Why Mogadget, a Lagos gadget catalog, has no cart or checkout: a prefilled wa.me link, a non-blocking sendBeacon, a click log that expires by itself, and catalog rules checked on every write.',
    },
    body: `Most catalog apps end at a cart. Mogadget has no cart, no checkout, no
online payment and no customer accounts. The owner sells through WhatsApp and
Instagram, so the app's job is done when it opens the buyer's chat app with a
message ready to send.

## The order flow

Browse, open a product page, tap "Chat on WhatsApp" or "DM on Instagram". A link
opens with a message that names the exact product and price. The rest happens in
the chat.

The whole "checkout" is one function that builds a \`wa.me\` link. It needs no
database and is easy to unit-test.

## Tracking that cannot cost a sale

I still want to know which channel a buyer picked. But tracking must never delay
the tap. The client sends the event before navigating, using
\`navigator.sendBeacon\` (which survives the page unloading), with a keepalive
\`fetch\` as a fallback. Any failure is ignored:

\`\`\`ts
export function fireClickBeacon(slug: string, channel: TClickChannel): void {
  const path = \`/api/products/\${encodeURIComponent(slug)}/click\`;
  const body = JSON.stringify({ channel });
  try {
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon(path, new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch(path, { method: "POST", body, keepalive: true });
  } catch { /* analytics are best-effort — never interrupt the sale */ }
}
\`\`\`

The server works the same way. It increments a counter first, then tries to add
an entry to an event log. If the log write fails, the error is logged and the
click still succeeds.

The log keeps entries for 180 days using a database expiry index, so there is no
cleanup job. Each entry is a product slug, a channel and a timestamp. No
personal data.

## Catalog rules

Without a cart, the catalog data has to be right.

- A **new** item can be restocked, has no grade, and has a whole-number
  quantity.
- A **used** item is unique, has a grade, and has no quantity.

One check rejects any mix of the two on every write. A restockable listing is
hidden automatically when its quantity reaches zero. It is never unhidden
automatically, because putting something back on sale should be a decision.

## A change of plan

The product doc argued for one admin and no permission system. The shipped app
has full permissions, passkeys and TOTP. The doc has a "Historical note" that
says so.

39 Vitest files sit next to the code and cover the catalog rules, the chat
hand-off and the click tracking.`,
  },

  // ─────────────────── Humanz (Exedos, draft) ───────────────────
  {
    title: 'Why API keys are blocked from step-up actions',
    slug: 'humanz-api-key-step-up',
    status: 'draft',
    projectSlug: 'humanz',
    excerpt:
      'A step-up check asks a human for a second factor. An API key has none, so in Humanz keys are blocked from those actions completely.',
    tags: ['typescript', 'fastify', 'security', 'authorization', 'api-keys', 'postgres'],
    seo: {
      metaTitle: 'Why API keys are blocked from step-up actions — Humanz',
      metaDescription:
        'How Humanz decides API-key access from the URL and HTTP method, refuses anything unclassified, and blocks keys from the actions protected by a second factor.',
    },
    body: `Humanz is the HR platform at Exedos. Other systems want to read HR data on
a schedule: a payroll run, a scheduling app, a reporting job. That means API
keys, and API keys are where permission models often go wrong.

## The URL says which data area

A key's permissions are not a list of routes. They are a small table with five
data areas (\`employees\`, \`organisation\`, \`access\`, \`audit\`, \`contact\`), each
set to read-only or read-write.

The check uses two things every request already has. The data area is the first
URL segment after \`/api/admin/\`. The access level is the HTTP method: anything
other than GET or HEAD needs \`rw\`. Both are known before the body is parsed.

There is no per-route annotation, so nobody can forget one. A new endpoint under
a known area gets that area's rule automatically.

## Unknown means no

A URL whose first segment is not one of the five areas resolves to \`undefined\`.
No key has a permission for \`undefined\`, so every key is refused until a person
classifies the route.

A permission record that is corrupted or half-written is read as empty, not as
full access.

## Keys and the step-up check

Humanz protects its most dangerous admin actions with a step-up check. Before
creating credentials, editing pay rates, running destructive bulk operations or
restoring deleted records, a human must re-enter an authenticator code.

An API key has no authenticator. There is nothing to prompt, so a key would pass
straight through. Treating a key like a user would give every automated caller
access to exactly the actions the step-up check was meant to slow down.

Humanz handles this with a list. It keeps an explicit set of URL segments that
no key may ever touch: the credential, pay, destructive and restore surfaces. A
key is refused there before its permission table is even read.

## The general rule

Step-up authentication assumes the caller is a person. Once non-person
credentials exist, you have to decide which actions a machine may never take and
enforce that in code. In Humanz that list sits next to the permission table,
where the next person adding a route will see it.

This is a company product in a private repository, so this post stays at the
design level.`,
  },

  // ─────────────────── Squaddy (Exedos, draft) ───────────────────
  {
    title: 'Stopping two approvers from applying the same request twice',
    slug: 'squaddy-decision-core',
    status: 'draft',
    projectSlug: 'squaddy',
    excerpt:
      'Two approvers can act on the same request at the same moment. Squaddy puts the status change and its effects in one transaction so only one of them takes effect.',
    tags: ['typescript', 'fastify', 'postgres', 'concurrency', 'transactions', 'payroll'],
    seo: {
      metaTitle: 'Stopping two approvers from applying the same request twice — Squaddy',
      metaDescription:
        'How Squaddy sends every approval through one module where the pending-to-applied status change is the first statement in the same transaction as the decision, so a timesheet correction cannot apply twice.',
    },
    body: `Squaddy approves things: time off, shift swaps, timesheet corrections. Two
people can approve the same request at the same moment, for example the
employee's approver on mobile and an administrator in the back office. If both
approvals apply, a timesheet correction is added twice and someone's hours
double.

## How it started

The approver route and the admin panel each had their own copy of the payroll
logic, written in two different styles. An audit in mid-2026 flagged it: two
copies of one important decision will eventually disagree. The fix was to delete
one copy.

## One module, one rule

Every path that turns a pending request into a decision now goes through one
module. It has one rule.

The status change from \`pending\` to \`applied\` or \`denied\` is the first
statement in the database transaction, and the decision's effects are in that
same transaction.

Here is what happens when two people decide the same request. Both open a
transaction. Both try to change \`pending\` to a final state. The database lets
one succeed. The other's \`UPDATE ... WHERE status = 'pending'\` matches zero
rows. The module aborts, and everything else that transaction wrote is rolled
back.

The check and the effects succeed or fail together, so there is no gap between
"I checked it was pending" and "I wrote the payroll change".

## No permission checks inside

The module does no permission checks. Whether this caller may approve this
request is decided in the route, before the module runs. That is why the mobile
approver flow and the admin panel can share it.

## Why not make the race unlikely instead

Advisory locks, careful ordering, or reading and then writing all make a double
apply rare. They still leave a gap, and at scale the gap gets hit. Here the gap
does not exist.

The cost is two rules for the team: the status change goes first, and there is
only one place where a request becomes a decision.

One known limit in v1: leave balances do not carry over between years. That is a
product decision recorded in the same module.

This is a company product in a private repository, so this post stays at the
design level.`,
  },

  // ─────────────────── Aisolver, published ───────────────────
  {
    title: 'An architecture lint that fails the build',
    slug: 'aisolver-architecture-lint',
    status: 'published',
    publishedAt: '2026-07-13T09:00:00.000Z',
    projectSlug: 'aisolver',
    excerpt:
      'AISolver is a large AI-agent workspace. A small script fails the build whenever code crosses a layer boundary.',
    tags: ['typescript', 'fastify', 'monorepo', 'architecture', 'postgres'],
    seo: {
      metaTitle: 'An architecture lint that fails the build — Aisolver',
      metaDescription:
        'How AISolver enforces its module boundaries with a zero-dependency arch-check.ts: no route-to-route imports, no upward imports, zero import cycles, banned legacy paths, and one wrapper for model API calls.',
    },
    body: `AISolver (package \`taskwise-v2\`) is a task and project platform with
built-in AI agents that work on the user's own data. The task-manager features
(lists, nested tasks, calendar, alarms) are what the agents work with. It is a
large codebase, and a script of about 320 lines keeps its layers separate.

## A check that fails the build

\`tools/arch-check.ts\` has no dependencies. It runs as a script and exits with
an error on any violation, so CI and the pre-push hook both fail. A rule that
only lives in code review gets skipped under deadline. A failing build does not.

It enforces these rules:

- A route cannot import another route.
- A lower layer cannot import an upper one.
- No file may be part of an import cycle. The limit is 0.
- Old legacy paths are banned.
- Every raw call to the model API must go through one wrapper.

It also prints a few reports that do not affect the exit code.

## The cycle rule

The script builds the full internal import graph, looks for cycles (with a loop,
not recursion, so a deep graph cannot overflow the stack), and fails if any file
is in one. A comment records how the count came down:
\`106 → 43 → 13 → 10 → 0\`.

Only static imports count. A dynamic \`import()\` runs later, so it cannot cause
the load-order problem that makes cycles dangerous. It is the approved way to
break a static cycle.

The legacy-path and raw-call rules check every kind of import.

## Two exceptions

A strict "no route imports a route" rule would block a reasonable refactor:
splitting one huge route file into smaller files in the same folder. So the
check allows two cases: a file importing a sibling in the same module folder,
and the thin composer file importing its own module.

The model-API rule is a product rule. Every non-streaming model call must go
through one wrapper that handles credit accounting, retries and telemetry. Any
other file that calls the model's messages endpoint is a violation, apart from a
few exceptions that each have a comment explaining why.

## Reports that do not fail the build

A few reports run every time: a summary of cycles, a list of oversized files
that could be split, and a list of cycles that only appear when dynamic imports
are counted.

The script's header says it is a temporary guard. When a fuller module structure
is in place, it will be replaced by an off-the-shelf tool.`,
  },

  // ─────────────────── Fivestick, published ───────────────────
  {
    title: 'When a static site is enough',
    slug: 'fivestick-static-landing',
    status: 'published',
    publishedAt: '2026-07-05T09:00:00.000Z',
    projectSlug: 'fivestick',
    excerpt:
      'Fivestick is a marketing site for an AI automation consultancy. It is static content with no backend, because that is all it needs.',
    tags: ['nextjs', 'tailwind', 'static', 'marketing'],
    seo: {
      metaTitle: 'When a static site is enough',
      metaDescription:
        'Why Fivestick, a consultancy landing site, is static Next.js content with Tailwind v4 and hand-written components, and why it is not a static export.',
    },
    body: `Fivestick is the landing site for an AI automation consultancy. Its job is
to send a visitor to a WhatsApp chat or a free 30-minute audit call. I built it
as static content, not as an application.

## What the page needs

A marketing page has to load fast, read clearly, and get people to click. None
of that needs a database, a session, or a server request.

Fivestick has no backend: no API routes, no server actions, no external fetches.
Next.js renders the page at build time. The one interactive piece is an SVG
animation with no dependencies. Leads go to a WhatsApp link, so there is no
server code that can fail.

## Static content, not a static export

The README calls the site "statically rendered", and it is. But the Next config
does not set \`output: 'export'\`. The build is a normal Next.js server bundle
that expects a Node runtime, not an exported \`/out\` folder.

Styling is Tailwind v4 with no config file. shadcn was set up, but no UI
components were ever generated. The page is hand-written Tailwind.

## Knowing when to stop

This project is a document, not an application. Building less than I could have
was the right call.`,
  },

  // ─────────────── AiSolver CRM, published ───────────────
  {
    title: 'A lead enrichment crawler that follows the rules',
    slug: 'aisolver-crm-open-web-enrichment',
    status: 'published',
    publishedAt: '2026-10-13T09:00:00.000Z',
    projectSlug: 'aisolver-crm',
    excerpt:
      'AiSolver CRM fills in lead details from the public web. The crawler only takes what a bot is allowed to take and records where every fact came from.',
    tags: ['typescript', 'fastify', 'postgres', 'crawler', 'ssrf', 'gdpr'],
    seo: {
      metaTitle: 'A lead enrichment crawler that follows the rules — AiSolver CRM',
      metaDescription:
        'How AiSolver CRM enriches leads from the public web: an SSRF guard that rejects private addresses before fetching, robots.txt and per-domain rate limits, providers that stay off until configured, and a source record for every fact.',
    },
    body: `AiSolver CRM fills in sales lead details from the public web. Fetching a
page is easy. Most of the work went into making the crawler safe, well-behaved
and traceable. It runs as a BullMQ worker next to the API and follows three
rules:

1. Take only what a bot is allowed to take.
2. Never fetch from somewhere it should not reach.
3. Record where every fact came from.

## The SSRF guard runs before the fetch

A lead can contain a URL an attacker chose. Fetching it blindly is a server-side
request forgery (SSRF) risk: the attacker could point the crawler at an internal
address.

The crawler resolves each target and checks the resolved address before opening
a connection. It rejects private, loopback and link-local ranges in IPv4 and
IPv6: \`127.0.0.0/8\`, \`10/8\`, \`172.16/12\`, \`192.168/16\`, \`169.254/16\`,
\`0.0.0.0/8\` and the IPv6 equivalents. An address it cannot parse is treated as
unsafe.

Then it fetches with a plain \`GET\`, a 10-second timeout, a 2 MiB size limit and
a small limit on redirects.

## Following the rules for bots

The crawler reads and follows \`robots.txt\` for each site, including
\`crawl-delay\`. It rate-limits requests to the same host and sends a user-agent
that says it is a bot.

It uses no headless browser, no cookies or login, and no anti-bot tricks.
Platforms behind a login are reached only through a public OpenGraph card or a
licensed provider.

Paid providers (Brave, Tavily, PDL, Apollo) stay off until their API key is set.
Asking for one that is not configured returns \`400 provider_not_configured\`.

## Every fact has a source

Each discovered record becomes an \`enrichment_sources\` row with the provider,
the \`source_url\` and \`fetched_at\`. The original fetched page is kept in object
storage.

The lead gets only the merged business fields: name, company, email, phone and
title. Every value on a lead can be traced back to the page it came from, and a
field can be worked out again without another crawl.

## Deletion

The data is business-contact only, processed on a stated legitimate-interest
basis. So deletion has to work.

\`DELETE /api/leads/:id/enrichment\` permanently deletes that lead's source rows
and writes an audit entry with the number removed. For a full erasure request,
the lead is deleted too, so the merged fields and their sources are both gone.`,
  },

  // ─────────────────── Maitura, published ───────────────────
  {
    title: 'How Maitura keeps its money correct',
    slug: 'maitura-ledger-projection-invariant',
    status: 'published',
    publishedAt: '2026-10-13T09:00:00.000Z',
    projectSlug: 'maitura',
    excerpt:
      'Maitura is a parcel delivery marketplace. Its money handling rests on three decisions: integer kobo everywhere, one module that writes the ledger, and a test that stops the wallet from disagreeing with it.',
    tags: ['go', 'mongodb', 'ledger', 'event-sourcing', 'property-testing', 'fintech'],
    seo: {
      metaTitle: 'How Maitura keeps its money correct',
      metaDescription:
        'How Maitura handles money in a Go application: integer kobo with a visible suffix, a ledger that is the only writer, a wallet calculated from it, a transactional outbox, and a property test that the two never disagree.',
    },
    body: `Maitura is a parcel-courier marketplace for Nigeria, built as one Go
application. The customer names a price and riders bid. It holds money in escrow
and pays riders, so its books have to be right.

## Kobo, with a suffix

Every money field is an integer in kobo (one hundredth of a naira). Every such
field has a name ending in \`Kobo\`.

This makes code review easier. A float used for money stands out in a diff
because its name will not end in \`Kobo\`. Integers also avoid the rounding
errors floats have.

## One writer

The \`ledger\` module is the only module allowed to write a money entry. The
\`wallet\` is not a second record of balances. It is calculated from the ledger's
journal.

Settleo uses the same rule. When only one thing can move money, there is one
place to look to know a balance.

## A test that the wallet matches the ledger

The risk with a calculated view is that it slowly stops matching its source.
Maitura has a property test for this, using \`rapid\` to generate inputs.
Whatever sequence of entries the test produces, replaying them into the wallet
must give the same balance as the journal.

The test is named after the rule it checks, and it fails the build the day the
two disagree.

## Nothing lost between modules

Modules do not read each other's collections. A module calls another through an
interface or listens for its events.

Events go over Redis Streams using a transactional outbox. A state change and
its event are saved in one MongoDB transaction, in the module's collections and
an \`outbox\` collection. A separate relay publishes the events.

So no event is sent for a write that did not commit, and no committed write
loses its event. Consumers skip events they have already handled. For money,
"the payout happened but the event did not" is the bug that matters most, and
the outbox prevents it.`,
  },
];
