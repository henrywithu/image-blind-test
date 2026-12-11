# Blind Pick

Blind Pick compares image generation models using four images from the same prompt per round. It shuffles the quadrants independently for each round and reveals the model names, vote counts, and vote shares after the final selection. The current ballot is kept in the browser tab across reloads. The results reflect that ballot.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check and generate the static site in `dist/`.

## Add a comparison sheet

Place a 2×2 JPEG, PNG, WebP, or AVIF in `images/`. Keep the sheet centered with four equal quadrants and a four-pixel divider. The model mapping in the input is fixed.

| Quadrant | Model |
| --- | --- |
| Top left | Midjourney V9 |
| Top right | Nano Banana 3 |
| Bottom left | GPT Image 2.6 Sunburst |
| Bottom right | Seedream 5.5 |

The build crops the quadrants, encodes them as individual WebP files, and serves those files under anonymous names. Add a file stem and short description to `scripts/prepare-images.mjs` to control where a round appears and label its subject. Sheets without a description appear after the listed rounds.
