import cors from 'cors'
import express from 'express'
import multer from 'multer'
import { rateLimit } from 'express-rate-limit'
import { createR2Upload } from './services/r2.js'
import {
  createRecordDocument,
  isValidVaccinationDate,
  sanitizeFolderName,
  validateImage,
} from './utils/record.js'

export const app = express()
const allowedOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173'
const configuredFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB ?? 5)
const maxFileSizeMb =
  Number.isFinite(configuredFileSizeMb) && configuredFileSizeMb > 0
    ? configuredFileSizeMb
    : 5
const configuredMaxPhotos = Number(process.env.MAX_PHOTOS_PER_RECORD ?? 20)
const maxPhotos =
  Number.isFinite(configuredMaxPhotos) && configuredMaxPhotos > 0
    ? configuredMaxPhotos
    : 20
const uploadLimit = Number(process.env.UPLOAD_RATE_LIMIT_PER_WINDOW ?? 10)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSizeMb * 1024 * 1024,
    files: maxPhotos,
    fields: 8,
    fieldSize: 20000,
  },
  fileFilter: (_request, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new Error('Envie somente imagens JPG, PNG ou WebP'))
      return
    }
    callback(null, true)
  },
})
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number.isFinite(uploadLimit) && uploadLimit > 0 ? uploadLimit : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: 'Limite de envios atingido. Aguarde antes de tentar novamente.',
    })
  },
})

app.use(cors({ origin: allowedOrigin }))

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', service: 'registro-zap-backend' })
})

app.post(
  '/api/records',
  uploadLimiter,
  upload.array('photos', maxPhotos),
  async (request, response) => {
    try {
      const {
        date,
        location,
        vaccinationLocation,
        responsible = '',
        vaccinatorName = '',
        vaccinesPerformed,
        remainingStock,
        vaccinationInfo = '',
      } = request.body
      if (typeof date !== 'string' || !isValidVaccinationDate(date)) {
        response.status(400).json({ error: 'Informe uma data válida.' })
        return
      }
      if (typeof location !== 'string' || !location.trim() || location.length > 200) {
        response.status(400).json({
          error: 'Informe um local com até 200 caracteres.',
        })
        return
      }
      if (
        typeof vaccinationLocation !== 'string' ||
        !vaccinationLocation.trim() ||
        vaccinationLocation.length > 200
      ) {
        response.status(400).json({
          error: 'Informe o local de vacinação com até 200 caracteres.',
        })
        return
      }
      if (typeof responsible !== 'string' || responsible.length > 200) {
        response.status(400).json({
          error: 'O nome do responsável deve ter até 200 caracteres.',
        })
        return
      }
      if (typeof vaccinatorName !== 'string' || vaccinatorName.length > 200) {
        response.status(400).json({
          error: 'O nome de quem aplicou a vacina deve ter até 200 caracteres.',
        })
        return
      }
      const isNonNegativeInteger = (value: unknown) =>
        typeof value === 'string' &&
        /^\d+$/.test(value) &&
        Number.isSafeInteger(Number(value))
      if (!isNonNegativeInteger(vaccinesPerformed)) {
        response.status(400).json({
          error: 'Informe um número inteiro válido de vacinas realizadas.',
        })
        return
      }
      if (!isNonNegativeInteger(remainingStock)) {
        response.status(400).json({
          error: 'Informe um número inteiro válido para o estoque restante.',
        })
        return
      }
      if (typeof vaccinationInfo !== 'string' || vaccinationInfo.length > 5000) {
        response.status(400).json({
          error: 'As informações da vacinação devem ter até 5000 caracteres.',
        })
        return
      }

      const files = (request.files as Express.Multer.File[] | undefined) ?? []
      for (const file of files) validateImage(file)

      const result = await createR2Upload({
        date,
        location: location.trim(),
        vaccinationLocation: vaccinationLocation.trim(),
        responsible: responsible.trim(),
        vaccinatorName: vaccinatorName.trim(),
        vaccinesPerformed: Number(vaccinesPerformed),
        remainingStock: Number(remainingStock),
        vaccinationInfo: vaccinationInfo.trim(),
        photos: files,
      })
      response.status(201).json({
        message: 'Registro enviado ao Cloudflare R2.',
        folderName: result.folderName,
      })
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('imagem válida')
      ) {
        response.status(400).json({ error: error.message })
        return
      }
      console.error(
        'Falha ao enviar registro ao Cloudflare R2:',
        error instanceof Error ? error.message : 'Erro desconhecido',
      )
      response.status(502).json({
        error: 'Não foi possível concluir o envio ao Cloudflare R2.',
      })
    }
  },
)

app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof multer.MulterError) {
      const message =
        error.code === 'LIMIT_FILE_SIZE'
          ? `Cada foto deve ter no máximo ${maxFileSizeMb} MB.`
          : error.code === 'LIMIT_FILE_COUNT'
            ? `Envie no máximo ${maxPhotos} fotos.`
            : 'Não foi possível processar as fotos enviadas.'
      response.status(400).json({ error: message })
      return
    }
    if (error instanceof Error && error.message.startsWith('Envie somente')) {
      response.status(400).json({ error: error.message })
      return
    }
    console.error('Erro inesperado na API:', error)
    response.status(500).json({ error: 'Erro interno ao processar o pedido.' })
  },
)
