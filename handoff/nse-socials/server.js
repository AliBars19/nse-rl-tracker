// NSE Socials: node server.js, then open http://127.0.0.1:4317
import { createApp } from './lib/app.js';

const port = Number(process.env.PORT) || 4317;
const app = createApp();
app.listen(port, '127.0.0.1').then(() => {
  console.log(`NSE Socials editor: http://127.0.0.1:${port}`);
}).catch((err) => {
  console.error(`Could not start on port ${port}: ${err.message}`);
  process.exit(1);
});
