import { once } from 'node:events'
import { server, close } from './server/index.js'
import { startClient } from './client/dev.js'

if (!server.listening) await once(server, 'listening')
process.env.API_TARGET = 'http://127.0.0.1:' + server.address().port
try {
  await startClient()
} catch (error) {
  await close()
  throw error
}
