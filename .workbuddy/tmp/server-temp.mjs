import { startServer } from '../../server/index.js';
await startServer({ port: 8124, accountsFile: '.workbuddy/tmp/accounts.json', quiet: false });
