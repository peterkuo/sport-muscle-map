# Sport Muscle Map

[Open the app](https://peterkuo.github.io/sport-muscle-map/) · [More web apps](https://peterkuo.github.io/webApps/)

An offline-first 2D bilateral muscle activation explorer across 64 sports. Spot left-right load imbalances, compare two sports for complementarity or overuse overlap, and look up which sports load any of 25 muscle groups.

- **Balance Mirror**: Inspect left vs. right muscle load across 64 sports and representative movements, with a one-tap left-handed mirror toggle.
- **Compare 2 Sports**: Visualize shared high-load zones, complementary muscles, and undertrained cold zones side by side.
- **By Muscle**: Tap any muscle on the 2D front/back body map to rank the sports that load it most.
- **Works offline**: Zero build, zero tracking scripts in the offline HTML file, 18 UI languages.

## Author

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

## License & Data Attribution

- **App code, 2D SVG artwork & documentation**: [MIT License](./LICENSE) — Copyright © 2026–2027 TaiOne.
- **Curated muscle activation dataset (`data.js`)**: Adapted from [Booca All Sports (booca.org)](https://booca.org), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: curated 64-sport subset with up to 5 representative movements per sport, normalized to `[left, right]` bilateral pairs. This project is an independent work and is not affiliated with or endorsed by Booca, Inc.
- **Disclaimer**: Muscle load figures are model approximations (only a subset are EMG-measured) for educational and reference use only — not medical advice, diagnosis, or training prescription.

## Privacy

The hosted site records anonymous page counts using a GoatCounter pixel endpoint without loading third-party scripts or collecting URL parameters, user inputs, or preferences. The downloadable `offline.html` file makes no network requests at all.

## Using the app

On desktop or mobile, open the site in a browser. Use Add to Home Screen or download the offline HTML from Help.

Run `node --test tools/verify.mjs` with Node.js 24. See [credits](docs/RIGHTS.md).
