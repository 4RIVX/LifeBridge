import { createApp } from './app.js';
import { getServerConfig } from './config.js';

const { port } = getServerConfig();

createApp().listen(port, '0.0.0.0', () => {
  console.log(`LifeBridge server listening on 0.0.0.0:${port}`);
});
