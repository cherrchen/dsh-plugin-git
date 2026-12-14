import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { defineConfig } from 'vitest/config'

const require = createRequire(import.meta.url)
const clientSource = (name: string) => {
  const root = dirname(require.resolve(`${name}/package.json`))
  const modern = join(root, 'src/client/index.ts')
  return existsSync(modern) ? modern : join(root, 'src/index.ts')
}

export default defineConfig({
  resolve: {
    alias: [
      { find: '@deepseek-ai/dsh-client-ui-primitives', replacement: clientSource('@deepseek-ai/dsh-client-ui-primitives') },
      { find: '@deepseek-ai/dsh-client-ui-slots', replacement: clientSource('@deepseek-ai/dsh-client-ui-slots') },
    ],
  },
  test: {
    include: ['tests/**/*.spec.{ts,tsx}'],
    exclude: ['tests/client-bundle.spec.ts'],
    pool: 'forks',
    server: {
      deps: {
        inline: [/@deepseek-ai\/dsh-client-/],
      },
    },
  },
})
