import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import type { Express } from 'express'
import { createR2Upload } from '../services/r2.js'

test('uploads the record and photos under a unique R2 prefix', async (context) => {
  const previousBucket = process.env.CLOUDFLARE_R2_BUCKET
  process.env.CLOUDFLARE_R2_BUCKET = 'vaccination-records'
  context.after(() => {
    if (previousBucket === undefined) {
      delete process.env.CLOUDFLARE_R2_BUCKET
    } else {
      process.env.CLOUDFLARE_R2_BUCKET = previousBucket
    }
  })

  const commands: (ListObjectsV2Command | PutObjectCommand)[] = []
  const client = {
    send: async (command: ListObjectsV2Command | PutObjectCommand) => {
      commands.push(command)
      if (command instanceof ListObjectsV2Command) {
        return command.input.Prefix === 'REGISTROS/2026-02-28 - UBS Central/'
          ? { Contents: [{ Key: 'REGISTROS/2026-02-28 - UBS Central/registro.txt' }] }
          : { Contents: [] }
      }
      return {}
    },
  } as unknown as S3Client

  const result = await createR2Upload(
    {
      date: '2026-02-28',
      location: 'UBS Central',
      vaccinationLocation: 'Sala 2 da UBS Central',
      responsible: 'Ana',
      vaccinatorName: 'João Silva',
      vaccinesPerformed: 12,
      remainingStock: 35,
      vaccinationInfo: 'Ação realizada pela manhã',
      photos: [
        {
          buffer: Buffer.from([0xff, 0xd8, 0xff]),
          mimetype: 'image/jpeg',
        } as Express.Multer.File,
      ],
    },
    client,
  )

  assert.equal(result.folderName, '2026-02-28 - UBS Central (2)')
  const uploads = commands.filter(
    (command): command is PutObjectCommand =>
      command instanceof PutObjectCommand,
  )
  assert.deepEqual(
    uploads.map((command) => command.input.Key),
    [
      'REGISTROS/2026-02-28 - UBS Central (2)/registro.txt',
      'REGISTROS/2026-02-28 - UBS Central (2)/foto-01.jpg',
    ],
  )
  assert.equal(uploads[0].input.ContentType, 'text/plain; charset=utf-8')
  assert.equal(uploads[1].input.ContentType, 'image/jpeg')
})
