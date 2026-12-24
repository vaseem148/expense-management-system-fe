# Masroof, the app

**Photograph the receipt, and a strip prints what Masroof has read: the shop, its tax number, the VAT, and what the company's rules
will say about it. One tap submits it. The manager approves with another, and the money is on its way.** Masroof (مصروف, _expense_)
is the expense app of a consulting company in Dubai.

This repository is the app for everybody in that company: employees, managers, finance and the administrator. Expo and React Native,
one code for the web and the phone, in English and Arabic.
Server (Kotlin, Ktor, PostgreSQL): **[expense-management-system-be](https://github.com/vaseem148/expense-management-system-be)**

![Three phones: the printed strip of a receipt, the claim it went into, the first page in Arabic](docs/pictures/receipt.webp)

_What was read stands on the strip, and what the rules think of it below, before anybody submits anything._

![The approvals on a wide screen: the claims that wait, one claim with its receipts, its budget and its way](docs/pictures/approvals.webp)

_The same receipt on the desk of the manager. Clean claims go through together, odd ones say what is odd about them._

> "Seventh Dune Consulting", its people, the shops, the receipts, the cards and all numbers are made up. The tax rules are real, as far
> as we understand them; no tax adviser has checked them.

[See it in two minutes](#see-it-in-two-minutes) · [Once, and only once](#once-and-only-once) ·
[Eight seconds to change your mind](#eight-seconds-to-change-your-mind) · [A rule is a sentence](#a-rule-is-a-sentence) ·
[Two directions](#two-directions-one-page) · [Quick start](#quick-start) · [Tests](#tests) · [Deploy](#deploy) · [Limits](#limits)

## See it in two minutes

1. On the first page choose **Employee**. You get a person of your own, with a manager, a card and a few weeks of spending behind you.
2. Press **Add receipt** and take one of the **samples** (_Lunch with clients_ is a good one). The strip prints what the server finds in the
   picture. Something is missing: a rule asks who was at the table. Answer it and press **Add to claim**.
3. Open the claim and submit it. Nobody else is there, so in this demo a simulated manager answers after about half a minute, and the
   claim moves on while you watch.
4. Come back as **Manager**: approve the clean claims together, then open the odd one. The keys work too: `J` and `K` move, `A`
   approves. As **Finance** look at **Cards**, where payments have found their receipts, and at **VAT**, where every line says why.

|                                                                                                                                 |                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| ![Card payments of the whole company; those with a green mark have found their receipt by themselves](docs/pictures/cards.webp) | ![The VAT of a quarter: what can be reclaimed, what cannot, and which proof is missing](docs/pictures/vat.webp) |

## Once, and only once

Receipts are photographed in taxis, in basements and at the airport, so the network is a guest here and not a condition. Nothing may be
lost, and nothing may be claimed twice:

- **The device gives the numbers.** A receipt, its expense and every request have their id before anything leaves the phone. An answer that
  got lost, a reload or a closed app change nothing: the same request goes out again, and the server does it once.
  ([`outbox/steps.ts`](src/outbox/steps.ts))
- **It lies on the device first**, the picture too: in SQLite on the phone and in IndexedDB in the browser. The strip prints what is known
  without a network, the rest can be typed, and it goes up by itself later, with the time at which it was taken.
- **Two tabs do not fight.** One receipt after the other finds its claim, over all tabs, so that two of them never begin two claims.
- **The whole app is there without a network**, pages that were never opened included. ([`public/sw.js`](public/sw.js))

```mermaid
flowchart LR
  P["Photo, file, PDF<br/>or a sample"] --> D["Kept on the device<br/>outbox/"]
  D -- "with its own id,<br/>again until it is there" --> S["Server"]
  S -- "what it read,<br/>and how sure it is" --> K["The strip<br/>screens/capture"]
  T["What was typed"] -- "wins over what was read" --> K
  K -- "expense, then claim" --> D
  S -- "codes and numbers" --> W["Sentences<br/>i18n/"]
  W --> K
```

## Eight seconds to change your mind

The server knows no way to take an approval back, because a real one has none either. So a decision rests on the device for eight seconds
before it is sent, and **Undo** really undoes it. It goes out when the time is over, when the next decision is made or when the page is
left, always with the same key. When somebody else was faster, the page says who and when.
([`desk/heldBack.ts`](src/desk/heldBack.ts), [`desk/decisions.ts`](src/desk/decisions.ts))

## A rule is a sentence

The server answers with codes and numbers, never with text: `over_limit`, 266.00, 200.00, one person. The app makes a sentence of it, in the
language of the page: _AED 66.00 over the limit of AED 200.00 for a client meal._ Every sentence stands in
[`i18n/en`](src/i18n/en/sentences.ts) and [`i18n/ar`](src/i18n/ar/sentences.ts), and both have the same type. A code that the contract
learns does not compile here until it can be said in both languages, and each finding brings the button that helps: say why, take it
out, show the other receipt.

## Two directions, one page

The app opens in English on every device, and in Arabic only under `/ar` or with the switch. Then all of it is mirrored, and a sentence
can still hold a tax number, an English shop name and an amount, each of which reads from left to right and stays in one piece. Counting
has six plural forms. The [checks in the browser](scripts/lib/checks.mjs) run on a Chrome that asks for Arabic: no Arabic letter on
an English page, no English sentence on an Arabic one.

One typeface, Cairo, carries both scripts, and the strips are printed in Azeret Mono. Every pair of colours that meets is
[measured](src/design/contrast.test.ts), in both themes. `/gallery` shows all components in all their states.

## Quick start

Needs Node 22.18 or newer.

```bash
npm ci
npm run web:fake         # http://localhost:3017 without a server: the examples of the contract answer
```

With the real one, start the [server](https://github.com/vaseem148/expense-management-system-be) on port 4017 first (its README has two
commands for it), then:

```bash
npm run web              # http://localhost:3017, everything under /api goes to the server
```

**On a phone:** install Expo Go and connect the phone to the network of your computer. Copy `.env.example` to `.env`, write the address of
the computer there as `EXPO_PUBLIC_API_URL` (for example `http://192.168.1.20:4017`), start the server with `HOST=0.0.0.0` so that the phone
reaches it, then `npm start` and scan the code.

| Concern  | Choice                                                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pages    | expo-router. Every claim, every expense and every month of a budget has an address, in Arabic the same one behind `/ar`                              |
| Contract | [Types](src/api/schema.d.ts) are generated from the server's `openapi.yaml`; the client is `openapi-fetch`. A page never sees a URL or a status code |
| Data     | TanStack Query. While a page is open it asks again every few seconds with an ETag, and an unchanged answer costs nothing                             |
| Session  | A short access token in memory only. The refresh token is in an httpOnly cookie in the browser and in the secure storage of the phone                |
| Money    | Whole fils with their currency, never a floating number                                                                                              |
| Look     | NativeWind and [one file of tokens](src/design/tokens.json) for colours, sizes and both themes                                                       |

```
src/
  app/        the addresses, each in both languages
  api/        types of the contract, session, reading and sending
  outbox/     receipts that wait on the device
  desk/       what approvals, cards, budgets and VAT think, without a page
  screens/    the pages
  parts/      what several pages show: a claim's way, its receipts, its findings
  design/     colours, type and every component
  i18n/       every word in both languages, money, days, plurals
  device/     what differs between phone and browser
  test/       the fake server, a page in a test
public/       the web app that can be installed: first paint, icons, service worker
scripts/      the drive through the browser, pictures, icons
```

## Tests

```bash
npm run format:check && npm run lint && npm run types
npm test                 # more than 350 tests
npm run build            # the web app in dist/
npm run serve            # that build on http://localhost:3017, with the headers and addresses of vercel.json
npm run drive            # the finished app in a real browser; needs that build and the server
FAKE=1 npm run drive -- pages states    # those that need no server
npm run screenshots      # the pictures of this page
```

- **The fake server** ([`fakeApi.ts`](src/test/fakeApi.ts)) answers with the examples of the contract, so a test breaks when the contract
  changes. It can be empty, slow, broken, refuse everything or be unreachable, in tests and by hand (`npm run web:fake -- slow`).
- **The outbox** ([`outbox.web.test.ts`](src/outbox/outbox.web.test.ts)) loses answers, networks and tabs, and still every receipt
  arrives once.
- **The drive** ([`scripts/drive.mjs`](scripts/drive.mjs)) uses the finished app in Chrome or Edge: every door, every page of every role at 390
  and 1440 pixels, light and dark, in both languages, with axe; a receipt on its whole way from the sample to the approval; no network and
  back; the keyboard alone. A line in the console is a failure, and so is a word that is cut off.

GitHub runs all of it that needs no server with every push. `npm run drive` uses the browser that is installed; set `CHROME` if it is
somewhere else.

## Deploy

[`vercel.json`](vercel.json) holds everything for Vercel: `/api` is passed on to the server, so that the cookie of the session belongs to this
site, every address answers with the app, and the headers let the page talk to itself only.

1. Deploy the server first (its README says how).
2. If it is not at `masroof-api.onrender.com`, change the host in `vercel.json`.
3. `npx vercel deploy --prod`

The free server sleeps after a quarter of an hour. The app says so when it has to wait, and goes on when the server is awake.

## Limits

- **Never deployed yet.** Everything here was tried and photographed on one computer.
- **Seen in Chrome only.** Safari and Firefox have not shown it, and no phone has run the app yet; Android and iOS come from the same code.
- **Reading is as good as the picture.** Without a key for Claude the server's own reader does it. How well it does stands in the README of the
  server, measured on drawn receipts, not on crumpled ones.
- **The app asks, nobody calls.** There are no push messages and no e-mails: a decision is seen when the app is open.
- **Left out on purpose:** mileage and daily allowances, somebody who approves while the manager is away, import from a real bank, export to a
  ledger, several companies in one installation. Paying means a file for the bank; no money moves.
- **The VAT is worked out from the law as we read it.** Where a line is our own judgement, the page says "not checked".

## License

[MIT](LICENSE). Cairo and Azeret Mono are under the SIL Open Font License, the icons of Lucide under the ISC licence.
