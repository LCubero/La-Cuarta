import { version } from '../package.json';

const proxy = { '/api': 'http://127.0.0.1:3000' };

export default {
  define: { __VERSION__: JSON.stringify(version) },
  server: { proxy },
  preview: { proxy },
  plugins: [{
    // Rapier carries its engine as text inside the code: a third heavier, and read twice. Here it travels as the file it is.
    name: 'rapier-wasm',
    apply: 'build',
    transform(code, id) {
      if (!/rapier3d-compat[\\/]dist[\\/]rapier\.mjs$/.test(id)) return;
      const parts = code.split(/\w+\.toByteArray\("[\w+/=]{99999,}"\)\.buffer/);
      if (parts.length !== 2) this.error('Rapier changed how it carries its engine');
      return { code: `import engine from './rapier_wasm3d_bg.wasm?url';\n${parts.join('fetch(engine)')}`, map: null };
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html, { bundle }) => Object.keys(bundle ?? {}).filter(f => f.endsWith('.wasm')).map(f => ({
        tag: 'link', injectTo: 'head', attrs: { rel: 'preload', as: 'fetch', type: 'application/wasm', crossorigin: '', href: '/' + f },
      })),
    },
  }, {
    name: 'version',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
    },
  }],
};
