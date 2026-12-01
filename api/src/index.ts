import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadAuth } from './auth.js'
import { one } from './db.js'
import { HttpError } from './http.js'
import { seedDatabase } from './seed.js'
import { adminRouter } from './routes/admin.js'
import { adoptionsRouter } from './routes/adoptions.js'
import { authRouter } from './routes/auth.js'
import { clientRouter } from './routes/client.js'
import { clinicRouter } from './routes/clinic.js'
import { paymentsRouter } from './routes/payments.js'
import { publicRouter } from './routes/public.js'
import { shelterRouter } from './routes/shelter.js'

const app = express()
const port = Number(process.env.PORT ?? 4000)
const currentDir = dirname(fileURLToPath(import.meta.url))
const webDist = join(currentDir, '..', '..', 'web', 'dist')

app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') ?? ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
}))
app.use(express.json({ limit: '4mb' }))
app.use(cookieParser())
app.use(loadAuth)

// En planes sin disco persistente (p. ej. el plan gratuito de Render) la base se crea
// vacía en cada arranque. Sembramos datos de ejemplo solo si aún no hay usuarios, para
// que la demo sea usable sin ejecutar el seed a mano.
const existingUsers = one<{ count: number }>('SELECT COUNT(*) AS count FROM users')
if (!existingUsers || existingUsers.count === 0) {
  seedDatabase()
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'huellitas-api' }))
app.use('/api/auth', authRouter)
app.use('/api/public', publicRouter)
app.use('/api/client', clientRouter)
app.use('/api/adoptions', adoptionsRouter)
app.use('/api/clinic', clinicRouter)
app.use('/api/shelter', shelterRouter)
app.use('/api/admin', adminRouter)
app.use('/api/payments', paymentsRouter)

app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }))

// En producción sirve la web compilada (web/dist) bajo el mismo origen que la API,
// con fallback SPA para las rutas del router de React. En desarrollo la sirve Vite.
if (existsSync(webDist)) {
  app.use(express.static(webDist))
  app.get('*', (_req, res) => {
    res.sendFile(join(webDist, 'index.html'))
  })
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message })
    return
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'JSON inválido' })
    return
  }
  const message = error instanceof Error ? error.message : 'Error inesperado'
  if (/UNIQUE constraint failed/i.test(message)) {
    res.status(409).json({ error: 'Ya existe un registro con esos datos' })
    return
  }
  if (/FOREIGN KEY constraint failed/i.test(message)) {
    res.status(400).json({ error: 'Existen registros relacionados que impiden esta operación' })
    return
  }
  console.error(error)
  res.status(500).json({ error: 'Ocurrió un error interno' })
})

app.listen(port, () => {
  console.log(`Huellitas API escuchando en http://localhost:${port}`)
})
