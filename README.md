# Akella Satya Vijay | Portfolio

[Live portfolio](https://satya7745.github.io/Portfolio/)

GitHub Pages serves the static frontend. A hosted Worker handles Gemini chat at https://satya7745-portfolio-ai.dazzlingdrake5.chatgpt.site/api/chat. It uses the Gemini Interactions API with gemini-3.5-flash-lite, a 1,024-token generation budget (2,048 for the backup) and a limit of 800 characters per reply, and up to four recent exchanges as alternating user and assistant messages. Chat history is held in browser memory and the model request sets store to false. There is no keyword fallback.

The hosted server reads GEMINI_API_KEY from a secret. Never put credentials in frontend files or Git. D1 enforces a shared limit of 10 requests per UTC minute and 100 per UTC day. For an incomplete reply or transient failure, the Worker can retry once on gemini-3.8-flash. Both attempts count toward the shared quota. Backup traffic is additionally capped at four per UTC minute and 18 per UTC day. The usage table stores aggregate counters only. Limits count requests before calling Google, including unsuccessful attempts.

## Recruiter role match

[Open the matcher](https://satya7745.github.io/Portfolio/#match) and paste a public job posting or load one of the two samples. Only submitting the form sends its description to the hosted Worker at `/api/match`. Samples simply fill the editor. The matcher accepts 40–6,000 characters, compares up to six requirements against public evidence, and returns three interview questions. It uses separate requests from chat and saves no reports in the app database. The optional download is created in the browser.

Match attempts share the chat budget and have an additional ceiling of five per minute and 40 per UTC day. The production Worker validates the role excerpts and source identifiers. Keep the IDs in `match.js` aligned with the Worker and page anchors. Local static previews and the optional Python chat endpoint do not provide the match API. Mock `/api/match` locally for UI tests.

## Update the public context

Edit [context.txt](context.txt) in plain text. The Worker checks the published file at most once every five minutes per running instance. Keep it under 6,000 characters. It uses a bundled snapshot when the file is unavailable on cold start. Do not include sensitive information.

## Optional Python deployment

The included Python endpoint is for same-origin hosting outside GitHub Pages. Set GEMINI_API_KEY in the host's secret settings. The Python throttle is per warm instance. The shared production limits above apply to the hosted Worker.

## Development

Use Python 3.12 in a virtual environment. For the full site, install the Vercel CLI and run these commands with GEMINI_API_KEY injected by a local secret manager.

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests
vercel dev
```

For static preview, run `python -m http.server 5500` and open http://localhost:5500. Chat requires a running backend. The tests intercept the SDK's HTTP transport and require no key.
