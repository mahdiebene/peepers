# Contributing to Peepers

Thank you for helping make open-source customer discovery better and free for developers!

## Ground Rules for Contributions

1. **Purely Potential Customers Only** — Every source plugin must target real paying customers (businesses with actionable website/tech gaps, founders commissioning projects, or paid bounties). Please do not add W2 full-time job boards.
2. **100% Free & Ethical Sources** — Default sources must work without paid scraping services or paid API subscriptions, and must never bypass CAPTCHAs, paywalls, or login walls.
3. **Zero Native Build Friction** — Keep dependencies pure JS/TS or WebAssembly so contributors on Windows, macOS, and Linux can run `npm install && npm test` with zero C++ toolchain setup.

## Development Setup

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Adding a New Free Customer Source Plugin

1. Create a new file in `src/sources/<your-source>.ts` implementing `LeadSourcePlugin` from `src/types.ts`:

```ts
import type { LeadSourcePlugin } from '../types.js';

export const myCustomSource: LeadSourcePlugin = {
  id: 'my-source',
  name: 'My Free Customer Source',
  description: 'Describes what paying customers this plugin discovers.',
  isEnabled(config) {
    return true;
  },
  async collect({ config, logger, signal }) {
    logger('[my-source] Fetching candidates...');
    return [
      // Return RawCandidate[] objects; Peepers automatically deduplicates,
      // filters non-customers, scores against developer expertise, and drafts pitches.
    ];
  }
};
```

2. Register the plugin in `src/sources/registry.ts` and add its config schema to `src/types.ts` and `src/config/presets.ts`.
3. Add unit tests with fixture data in `tests/sources.test.ts` (never depend on flaky live network calls inside unit tests).
4. Run `npm run typecheck && npm test && npm run build` and open a Pull Request!
