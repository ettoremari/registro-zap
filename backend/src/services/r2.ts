import {
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import type { Express } from 'express'
import {
  createRecordDocument,
  getPhotoExtension,
  makeFolderName,
} from '../utils/record.js'

function getR2Client() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Configure CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_R2_ACCESS_KEY_ID e CLOUDFLARE_R2_SECRET_ACCESS_KEY no ambiente do backend.',
    )
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  })
}

async function createUniqueRecordFolder(
  client: S3Client,
  bucket: string,
  date: string,
  location: string,
) {
  const baseName = makeFolderName(date, location)

  let name = baseName
  let suffix = 2
  while (
    (
      await client.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: `REGISTROS/${name}/`,
          MaxKeys: 1,
        }),
      )
    ).Contents?.length
  ) {
    name = `${baseName} (${suffix})`
    suffix += 1
  }
  return name
}

export async function createR2Upload(input: {
  date: string
  location: string
  vaccinationLocation: string
  responsible: string
  vaccinatorName: string
  vaccinesPerformed: number
  remainingStock: number
  vaccinationInfo: string
  photos: Express.Multer.File[]
}, client = getR2Client()) {
  const bucket = process.env.CLOUDFLARE_R2_BUCKET
  if (!bucket) {
    throw new Error('Configure CLOUDFLARE_R2_BUCKET no ambiente do backend.')
  }

  const folderName = await createUniqueRecordFolder(
    client,
    bucket,
    input.date,
    input.location,
  )
  const prefix = `REGISTROS/${folderName}/`

  const photoNames = input.photos.map((_photo, index) =>
    `foto-${String(index + 1).padStart(2, '0')}.${getPhotoExtension(_photo.mimetype)}`,
  )
  const document = createRecordDocument({
    date: input.date,
    location: input.location,
    vaccinationLocation: input.vaccinationLocation,
    responsible: input.responsible,
    vaccinatorName: input.vaccinatorName,
    vaccinesPerformed: input.vaccinesPerformed,
    remainingStock: input.remainingStock,
    vaccinationInfo: input.vaccinationInfo,
    photoNames,
  })

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: `${prefix}registro.txt`,
      Body: Buffer.from(document, 'utf8'),
      ContentType: 'text/plain; charset=utf-8',
    }),
  )

  for (const [index, photo] of input.photos.entries()) {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: `${prefix}${photoNames[index]}`,
        Body: photo.buffer,
        ContentType: photo.mimetype,
      }),
    )
  }

  return { folderName }
}
