import type { Express } from 'express'

export function isValidVaccinationDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function sanitizeFolderName(location: string) {
  const safe = location
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)
  return safe || 'Local sem nome'
}

export function makeFolderName(date: string, location: string) {
  return `${date} - ${sanitizeFolderName(location)}`
}

export function getPhotoExtension(mimeType: string) {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    default:
      throw new Error('Formato de imagem não aceito.')
  }
}

export function validateImage(
  file: Pick<Express.Multer.File, 'buffer' | 'mimetype'>,
) {
  const { buffer, mimetype } = file
  const valid =
    (mimetype === 'image/jpeg' &&
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff) ||
    (mimetype === 'image/png' &&
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )) ||
    (mimetype === 'image/webp' &&
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP')

  if (!valid) throw new Error('Uma das fotos está corrompida ou não é uma imagem válida.')
}

export function createRecordDocument(input: {
  date: string
  location: string
  vaccinationLocation: string
  responsible: string
  vaccinatorName: string
  vaccinesPerformed: number
  remainingStock: number
  vaccinationInfo: string
  photoNames: string[]
}) {
  const lines = [
    'Registro de vacinação',
    `Data: ${input.date}`,
    `Local: ${input.location}`,
    `Local de vacinação: ${input.vaccinationLocation}`,
    `Responsável: ${input.responsible || 'Não informado'}`,
    `Nome de quem fez a vacina: ${input.vaccinatorName || 'Não informado'}`,
    `Número de vacinas realizadas: ${input.vaccinesPerformed}`,
    `Estoque restante: ${input.remainingStock}`,
    '',
    'Informações da vacinação:',
    input.vaccinationInfo || 'Nenhuma informação informada.',
    '',
    'Fotos:',
    ...(input.photoNames.length > 0 ? input.photoNames : ['Nenhuma foto anexada.']),
    '',
  ]
  return lines.join('\n')
}
