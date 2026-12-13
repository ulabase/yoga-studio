# Yoga Studio

The app of the video series **Build a yoga studio app with Ulabase**: a small yoga studio whose
members sign up, see this week's classes, book a spot, and can book from Claude too. The studio
sees how full each class is.

**Try it live: [yoga.ulabase.net](https://yoga.ulabase.net)** (payments in Stripe's test mode: pay with the
card 4242 4242 4242 4242).

It is a React app on a [Ulabase](https://ulabase.com) service, started from the
[React starter](https://github.com/ulabase/starter-react). The backend is a folder of setup files,
written by an AI coding agent: there is no server of yours to write, deploy or pay for.

## The episodes

| # | Episode | What the app gains |
|---|---|---|
| 0 | What we'll build | |
| 1 | From zero to a running app | the starter, renamed Yoga Studio |
| 2 | Classes as JSON documents | the classes of the week |
| 3 | Who can do what | booking; each member sees only their own bookings |
| 4 | Aggregations | free spots, and the studio's weekly report |
| 5 | Free spots, live | the free spots update by themselves (change streams) |
| 6 | Members and emails | sign-up with email verification, the studio's brand |
| 7 | A class pack with Stripe | a 10-class pack, paid through Stripe |
| 8 | Book from Claude | classes and bookings published for AI agents (MCP) |
| 9 | Keys for an integration | an API key for the studio's morning script |
| 10 | Going live | the same setup on a production service |

Add `?ep=N` to the address to see the app as episode N left it: `http://localhost:5173/?ep=3`.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or later and a free Ulabase service
(`npx ulabase signup`, then `npx ulabase srv new`).

```bash
npx ulabase login --new-token
npx ulabase app new --name my-studio --starter yoga-studio
cd my-studio
npm run dev
```

`app new` downloads this app, installs its packages and runs its setup on the service you pick:
the collections, the permissions, the reports and the live updates. To add three demo members,
`ada@example.com`, `ben@example.com` and `maria@example.com` (the studio), run the setup again
with a password of your choice: `MEMBER_PASSWORD='choose-one' npx ulabase setup --srv <your-service-id>`. Run it again whenever you like: it changes only what is missing, and
`--dry-run` shows what that is first.

The class pack of episode 7 needs your Stripe test keys: set them on the service's Stripe page in
the console, or export `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, then run the setup with
`STUDIO_PAYMENTS=1`.

## Where things are

- `ulabase.setup.ts`, `backend/`: the backend, as setup files.
- `src/pages/schedule`, `bookings`, `report`, `pack`: the studio's screens.
- `src/studio/data.ts`: the classes, the bookings, the free spots and their live updates.
- `scripts/morning-schedule.mjs`: the studio's morning script, with an API key.

## Learn more

- [Ulabase documentation](https://ulabase.com/docs)
- [Build your apps with AI agents](https://ulabase.com/docs/build-with-an-agent)

MIT licensed.
