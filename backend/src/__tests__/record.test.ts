import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createRecordDocument,
  isValidVaccinationDate,
  makeFolderName,
  sanitizeFolderName,
  validateImage,
} from '../utils/record.js'

test('validates calendar dates instead of accepting impossible dates', () => {
  assert.equal(isValidVaccinationDate('2026-02-28'), true)
  assert.equal(isValidVaccinationDate('2026-02-30'), false)
  assert.equal(isValidVaccinationDate('28/02/2026'), false)
})

test('builds a safe folder name from the date and location', () => {
  assert.equal(makeFolderName('2026-02-28', 'UBS Central / Ala A'), '2026-02-28 - UBS Central Ala A')
  assert.equal(sanitizeFolderName(' /:*? '), 'Local sem nome')
})

test('writes the submitted fields and attached photos into the text document', () => {
  const content = createRecordDocument({
    date: '2026-02-28',
    location: 'UBS Central',
    vaccinationLocation: 'Sala 2 da UBS Central',
    responsible: 'Ana',
    vaccinatorName: 'João Silva',
    vaccinesPerformed: 12,
    remainingStock: 35,
    vaccinationInfo: 'Ação realizada pela manhã',
    photoNames: ['foto-01.jpg'],
  })
  assert.match(content, /Data: 2026-02-28/)
  assert.match(content, /Local: UBS Central/)
  assert.match(content, /Local de vacinação: Sala 2 da UBS Central/)
  assert.match(content, /Nome de quem fez a vacina: João Silva/)
  assert.match(content, /Número de vacinas realizadas: 12/)
  assert.match(content, /Estoque restante: 35/)
  assert.match(content, /Informações da vacinação:\nAção realizada pela manhã/)
  assert.match(content, /foto-01\.jpg/)
})

test('rejects a photo whose bytes do not match its declared image type', () => {
  assert.throws(
    () => validateImage({ mimetype: 'image/jpeg', buffer: Buffer.from('not an image') }),
    /imagem válida/,
  )
})
