import { version } from '../package.json';

const proxy = { '/api': 'http://127.0.0.1:3000' };

export default {
  define: { __VERSION__: JSON.stringify(version) },
  server: { proxy },
  preview: { proxy },
  plugins: [{
    name: 'version',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
    },
  }],
};
