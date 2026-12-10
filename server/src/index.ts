import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { getActiveSummarizationMode } from './services/summarizationService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const port = Number(process.env.PORT ?? '3001');
const app = createApp();

app.listen(port, () => {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      event: 'server_started',
      port,
      mode: getActiveSummarizationMode(),
    }),
  );
});
