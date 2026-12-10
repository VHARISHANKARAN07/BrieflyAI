# BrieflyAI

BrieflyAI is a responsive text summarization web application designed for students and professionals. Paste or type long articles, notes, or reports, choose a target length (**Short**, **Medium**, or **Detailed**) and output format (**Paragraph** or **Key Points**), and receive a clear summary.

## Architecture

- **`client/`** — React + TypeScript + Vite frontend (`src/components/`, `src/pages/`, `src/services/`, `src/styles/`). Handles input validation, live word/character counting, accessible controls, copy feedback, and result presentation.
- **`server/`** — Node.js + Express + TypeScript backend (`src/routes/`, `src/controllers/`, `src/middleware/`, `src/services/`, `src/utils/`). Validates requests, logs operational metadata only (never submitted text), and delegates summarization to a provider-agnostic service.
- **`shared/`** — Shared TypeScript types and input limit constants (`@briefly/shared`).

## Prerequisites

- Node.js `>= 20.0.0`
- npm `>= 10.0.0`

## Setup & Installation

1. Install all workspace dependencies from the repository root:

   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   By default, BrieflyAI runs in **extractive** mode with zero external API keys required.

## Development, Build, and Run Commands

- **Run development servers** (Express API on `http://localhost:3001` + Vite client on `http://localhost:5173` with `/api` proxy):

  ```bash
  npm run dev
  ```

- **Typecheck all workspaces**:

  ```bash
  npm run typecheck
  ```

- **Run backend unit & API tests**:

  ```bash
  npm test
  ```

- **Build all workspaces for production**:

  ```bash
  npm run build
  ```

- **Start production server** (serves both `/api/*` and the built `client/dist` static files):

  ```bash
  npm start
  ```

## Environment Variables & Provider Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | Port for the Express server |
| `NODE_ENV` | `development` | Node environment (`development` or `production`) |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the frontend |
| `REQUEST_TIMEOUT_MS` | `25000` | Timeout in milliseconds for external LLM provider requests |
| `SUMMARIZER_PROVIDER` | `extractive` | Summarization mode: `extractive`, `openai`, or `gemini` |
| `OPENAI_API_KEY` | — | API key when `SUMMARIZER_PROVIDER=openai` |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model name for OpenAI-compatible provider |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Base URL for OpenAI-compatible endpoints |
| `GEMINI_API_KEY` | — | API key when `SUMMARIZER_PROVIDER=gemini` |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Model name for Google Gemini provider |

### Default Mode (Extractive)

When `SUMMARIZER_PROVIDER=extractive` (or when no valid API key is provided), BrieflyAI uses a deterministic extractive summarizer that scores sentences by term importance, numeric/entity density, and document position, returning complete sentences in their original order. The UI labels these results as **Extractive**.

### Enabling an Optional AI Provider

1. Set `SUMMARIZER_PROVIDER=openai` (or `gemini`) in `.env`.
2. Set `OPENAI_API_KEY` (or `GEMINI_API_KEY`) to your real API key.
3. Restart the server. Results will be labeled **AI-generated** in the UI.

## API Usage

### `POST /api/summarize`

Summarizes submitted text.

**Request Body:**

```json
{
  "text": "Long article or document text...",
  "length": "medium",
  "format": "paragraph"
}
```

- `text`: non-empty string, up to `10,000` words / `60,000` characters.
- `length`: `"short"` | `"medium"` | `"detailed"`
- `format`: `"paragraph"` | `"key_points"`

**Success Response (`200 OK`):**

```json
{
  "summary": "...",
  "inputWordCount": 1200,
  "summaryWordCount": 140,
  "format": "paragraph",
  "mode": "extractive"
}
```

**Error Response (`400 Bad Request`, `413 Payload Too Large`, `502`/`504`):**

```json
{
  "status": 400,
  "error": "EMPTY_TEXT",
  "message": "Please enter or paste some text to summarize."
}
```

### `GET /api/health`

Returns server status and the active summarization mode (`"extractive"` or `"ai"`).
