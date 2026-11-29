# Deploying Eve Music Station on Cloudflare Pages

GitHub Spark has been shut down, so the app now runs on Cloudflare Pages.
Two Pages Functions replace what Spark used to provide:

| Route | Replaces | What it does |
|---|---|---|
| `POST /api/llm` | `window.spark.llm` | Sends lyrics, enhance, style and slider prompts to Ollama Cloud (`kimi-k3.1-pro:cloud`) |
| `/api/kv/:key` | `window.spark.kv` | Stores the music library in Cloudflare KV (reads are public so share links work) |

Form settings and your ElevenLabs key stay in your browser's local storage.

## One-time setup (Cloudflare dashboard)

1. **Workers & Pages → Create → Pages → Connect to Git**, pick `S0LF0RG3/eve-music-station`.
   - Build command: `npm run build`
   - Build output directory: `dist`
2. **Storage & Databases → KV → Create namespace**, name it `eve-music-station`.
3. In the Pages project, **Settings → Bindings → Add → KV namespace**:
   variable name `EVE_KV`, namespace `eve-music-station`.
4. **Settings → Variables and Secrets**, add as *Secrets*:
   - `OLLAMA_API_KEY`: your Ollama Cloud key
   - `APP_PASSCODE`: any passphrase. The app asks for it once per browser before using the AI or changing the library, so strangers can't spend your Ollama credits.
   - Optional plain variable `OLLAMA_MODEL` to change models without a code change (default `kimi-k3.1-pro:cloud`).
5. Redeploy so the bindings and secrets take effect.

## Local development

```bash
npm install
npm run build
printf 'APP_PASSCODE=dev\nOLLAMA_API_KEY=your-key\n' > .dev.vars   # gitignored
npx wrangler pages dev dist --kv EVE_KV
```

## Notes

- Tracks saved on Spark are not carried over; Spark's storage went away with it.
- Each track's audio is stored under its own KV key (`eve-audio-<id>`) because a single KV value is limited to 25 MB.
