# `@typehuman/honeypot`

Defensive security library for **TypeHuman (`.th`)** apps to detect automated scraping and slow down abusive bots without affecting real humans:

1. **Canary Red-Flag Tokens:** Decoy keys/fields that trigger instant alerts if extracted and used.
2. **Verifiable Math Tarpit:** SHA-256 Proof-of-Work challenges (`O(1)` server verification, tunable compute cost for flagged scrapers).
