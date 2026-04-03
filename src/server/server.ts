import Fastify from 'fastify'
import path from 'path'
import fs from 'fs'

const PORT = parseInt(process.env.PORT || '5003', 10)
const ENVIRONMENT = process.env.ENVIRONMENT || 'development'
const AGENT_HOST = process.env.AGENT_HOST || 'http://localhost:8081'

const fastify = Fastify({ logger: true })

// Serve static frontend files in production
const distDir = path.join(__dirname, '../../frontend')
if (fs.existsSync(distDir)) {
  fastify.register(require('@fastify/static'), {
    root: distDir,
    prefix: '/',
  })
}

// Health check
fastify.get('/api/health', async () => {
  return { status: 'healthy', service: 'str-ui', environment: ENVIRONMENT }
})

// Config endpoint — injects API URL into the frontend
fastify.get('/api/config', async () => {
  return { apiUrl: AGENT_HOST }
})

// Proxy stream requests to the agent (avoids CORS in production)
fastify.post('/api/stream', async (request, reply) => {
  const body = JSON.stringify(request.body)

  const response = await fetch(`${AGENT_HOST}/v1/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(request.headers['x-token'] ? { 'X-Token': request.headers['x-token'] as string } : {}),
    },
    body,
  })

  reply.headers({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })

  return reply.send(response.body)
})

// SPA fallback — serve index.html for any unmatched route (production only)
fastify.setNotFoundHandler(async (request, reply) => {
  const indexPath = path.join(distDir, 'index.html')
  if (fs.existsSync(indexPath)) {
    return reply.type('text/html').send(fs.readFileSync(indexPath))
  }
  return reply.status(404).send({ error: 'Not found' })
})

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' })
    console.log(`STR UI server running on http://localhost:${PORT}`)
    console.log(`Agent host: ${AGENT_HOST}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()
