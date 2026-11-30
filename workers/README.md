# OSRS Hiscores proxy setup

The Jagex Hiscores API does not send browser CORS headers, so the GitHub Pages app cannot call it directly. The app uses a small Cloudflare Worker as a safe, public-data-only relay.

## Deploy the Worker (free Cloudflare account)

1. Open https://dash.cloudflare.com/ and sign in or create a free account.
2. In the left menu, open **Workers & Pages**.
3. Choose **Create** → **Create Worker**.
4. Name it something like `gielinor-hiscores`.
5. Choose **Deploy**, then open **Edit code**.
6. Replace the starter code with the contents of [workers/hiscores-proxy.js](../workers/hiscores-proxy.js).
7. Choose **Deploy**.
8. Copy the Worker URL. It will look like `https://gielinor-hiscores.YOUR-SUBDOMAIN.workers.dev`.

The Worker only relays public Hiscores information. It does not ask for or store Jagex credentials.

## Connect the app

Once the Worker is deployed, replace the `proxyUrl` placeholder in `src/App.jsx` with your exact Worker URL, then commit the change to GitHub. The GitHub Pages workflow will publish the updated app.

## Test

Open:

`https://YOUR-WORKER-URL.workers.dev/hiscores?player=Letstrygamin`

A successful response is JSON containing a `skills` array. The app reads the Farming entry from that response.

The normal Hiscores update after a player logs out or hops worlds; they are not a live in-game XP feed.
