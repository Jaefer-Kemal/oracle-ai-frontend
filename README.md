# Oracle AI: front end

The website and dashboard for [Oracle AI](https://github.com/Jaefer-Kemal/oracle-ai-backend), an assistant that answers customers from a company's own documents.

- **Homepage:** a working chat for a sample company. Each answer shows the passage it came from, and the document list highlights which files were used.
- **Dashboard:** upload documents, add question-and-answer entries, read every conversation with the passages used, and adjust the greeting and match strictness.
- **Read-only demo:** visitors can open the dashboard with sample data from the homepage or the sign-in page. Nothing can be changed.
- **Chat box for other websites:** `/iframe/chat` can be embedded on a client's site.

Built with Next.js 16, React 19 and Tailwind CSS 4. Fonts (Hanken Grotesk, Literata) are self-hosted.

## Run locally

```bash
cp .env.example .env.local   # point NEXT_PUBLIC_API_URL at the API
npm install
npm run dev
```

## Deploy on Vercel

Import the repository and set:

| Variable | Example |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://oracle-ai-api.onrender.com` |
| `NEXT_PUBLIC_PORTFOLIO_URL` | `https://jaeferkemal.pro.et` |

Then add the Vercel address to the API's `ALLOWED_ORIGINS`.

## License

MIT
