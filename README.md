# alechoey.dev

Interactive indie pixel-art platformer personal site for Alec Hoey, built with [Astro](https://astro.build) and configured for Cloudflare Workers Static Assets.

Run and jump with a minimalist pixel avatar and a brindle Cardigan Welsh Corgi across four biomes (**Brooklyn / Bio**, **Career**, **Projects**, and **Summit / Contact**), or switch to **Plain view** anytime.

## Development

```sh
pnpm install
pnpm dev
```

## Check & Build

```sh
pnpm check
pnpm build
pnpm preview
```

## Deploy to Cloudflare

```sh
npx wrangler deploy
```

`wrangler.jsonc` serves `./dist` via Cloudflare Workers Static Assets on `alechoey.dev` and `www.alechoey.dev`.
