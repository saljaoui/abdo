// Stands in for the Telegram API. POST /control {"mode":"ok"|"fail"} and GET /messages.
import { createServer } from 'node:http'
let mode = 'ok'
let messages = []
createServer(async (request, response) => {
  let body = ''
  for await (const chunk of request) body += chunk
  const send = (status, json) => {
    response.writeHead(status, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify(json))
  }
  if (request.url === '/messages') return send(200, messages)
  if (request.url === '/control') {
    mode = JSON.parse(body).mode
    return send(200, {})
  }
  if (request.url !== '/bottest-token/sendMessage') return send(404, { ok: false })
  if (mode === 'fail') return send(500, { ok: false, description: 'test outage' })
  messages.push(JSON.parse(body))
  messages = messages.slice(-500)
  // A slow provider makes overlapping workers more likely to collide.
  setTimeout(() => send(200, { ok: true }), 60)
}).listen(3199, '127.0.0.1')
