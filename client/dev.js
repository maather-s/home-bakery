import { createServer } from 'vite'

export async function startClient() {
  const vite = await createServer({ root: import.meta.dirname })
  await vite.listen()
  vite.printUrls()
}
