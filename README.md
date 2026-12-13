# Akella Satya Vijay | Portfolio

[GitHub Pages](https://satya7745.github.io/Portfolio/) · [Deploy with Gemini on Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FSatya7745%2FPortfolio&env=GEMINI_API_KEY&envDescription=Server-only%20Gemini%20API%20key&envLink=https%3A%2F%2Faistudio.google.com%2Fapikey)

The animated sphere links to four of seven project case studies. The site uses vanilla JS, Canvas, CSS and a local copy of Space Grotesk under the SIL Open Font License. The animation pauses offscreen and follows the visitor's reduced-motion preference.

## Edit the agent

Edit [context.txt](context.txt) in plain text. Use short paragraphs separated by blank lines. This is **public** portfolio material, so exclude keys, internal data and private details. The chat uses the same file for local keyword matches and for Gemini grounding.

## Enable live Gemini answers

1. [Import this repository into Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2FSatya7745%2FPortfolio) with the Other preset and root directory unchanged. Importing keeps deployments connected to this repo. The clone link above makes a separate copy.
2. Set **GEMINI_API_KEY** as a sensitive server environment variable for production. Get a fresh, restricted key in [AI Studio](https://aistudio.google.com/apikey). Keep it out of JS, HTML, public environment variables, committed files and build output.
3. Deploy. Open the Vercel site, ask a question, and check for the Gemini label. Check provider quotas and configure a host-wide rate limit on POST /api/chat before sharing the endpoint broadly. The included in-memory throttle is per running instance only.
4. GitHub Pages hosts static files and cannot read runtime secrets. To also enable Gemini on Pages, set the public **remote** constant in script.js to the deployed HTTPS URL ending in /api/chat. Leave it empty to use local search on Pages. The API permits requests from the original Pages origin and the deployment's own origin.

The Python function calls gemini-3.5-flash-lite through Google GenAI Interactions with storage disabled. It accepts up to 500 characters per question, two previous exchanges and 350 output tokens. Chat history stays in page memory until cleared or reloaded. Requests to Gemini include recent exchanges and the public context. The local fallback is labeled separately. No client-side keys or external agents are required.

## Development

Use Python 3.12 in a virtual environment. For the full site, install the Vercel CLI and run these commands with GEMINI_API_KEY injected by a local secret manager.

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests
vercel dev
```

For static preview, run `python -m http.server 5500` and open http://localhost:5500. Without a backend, chat falls back to local search. The tests intercept the SDK's HTTP transport and require no key.
