import { useRef, useState } from 'react'
import './App.css'

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(
  /\/$/,
  '',
)
const maxPhotos = 20
const maxPhotoSize = 5 * 1024 * 1024

function localDate() {
  const date = new Date()
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function App() {
  const photoInput = useRef<HTMLInputElement>(null)
  const [date, setDate] = useState(localDate)
  const [location, setLocation] = useState('')
  const [vaccinationLocation, setVaccinationLocation] = useState('')
  const [responsible, setResponsible] = useState('')
  const [vaccinatorName, setVaccinatorName] = useState('')
  const [vaccinesPerformed, setVaccinesPerformed] = useState('')
  const [remainingStock, setRemainingStock] = useState('')
  const [vaccinationInfo, setVaccinationInfo] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function selectPhotos(files: FileList | null) {
    const selected = Array.from(files ?? [])
    if (selected.length > maxPhotos) {
      setError(`Selecione no máximo ${maxPhotos} fotos por registro.`)
      setPhotos([])
      return
    }
    if (selected.some((file) => file.size > maxPhotoSize)) {
      setError('Cada foto deve ter no máximo 5 MB.')
      setPhotos([])
      return
    }
    if (selected.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('Use fotos nos formatos JPG, PNG ou WebP.')
      setPhotos([])
      return
    }
    setError('')
    setPhotos(selected)
  }

  function submitRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setProgress(0)
    setMessage('')
    setError('')

    const body = new FormData()
    body.append('date', date)
    body.append('location', location)
    body.append('vaccinationLocation', vaccinationLocation)
    body.append('responsible', responsible)
    body.append('vaccinatorName', vaccinatorName)
    body.append('vaccinesPerformed', vaccinesPerformed)
    body.append('remainingStock', remainingStock)
    body.append('vaccinationInfo', vaccinationInfo)
    photos.forEach((photo) => body.append('photos', photo))

    const request = new XMLHttpRequest()
    request.open('POST', `${apiUrl}/api/records`)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    request.onload = () => {
      setSubmitting(false)
      try {
        const result = JSON.parse(request.responseText) as {
          error?: string
          message?: string
          folderName?: string
        }
        if (request.status >= 200 && request.status < 300) {
          setMessage(`Enviado para a pasta “${result.folderName}”.`)
          setLocation('')
          setVaccinationLocation('')
          setResponsible('')
          setVaccinatorName('')
          setVaccinesPerformed('')
          setRemainingStock('')
          setVaccinationInfo('')
          setPhotos([])
          if (photoInput.current) photoInput.current.value = ''
        } else {
          setError(result.error ?? 'Não foi possível enviar o registro.')
        }
      } catch {
        setError('O servidor retornou uma resposta inválida.')
      }
    }
    request.onerror = () => {
      setSubmitting(false)
      setError('Não foi possível conectar ao servidor. Tente novamente.')
    }
    request.send(body)
  }

  return (
    <main className="page">
      <header className="header">
        <div className="brand-mark" aria-hidden="true">RD</div>
        <div>
          <p className="eyebrow">REGISTRO ZAP</p>
          <h1>Registro de vacinação</h1>
          <p className="intro">
            Envie as informações e fotos da ação. O registro será organizado no Cloudflare R2.
          </p>
        </div>
      </header>

      <form className="record-form" onSubmit={submitRecord}>
        <div className="form-grid">
          <label>
            Data da vacinação
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>
          <label>
            Local
            <input
              type="text"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              maxLength={200}
              placeholder="Ex.: UBS Central"
              required
            />
          </label>
          <label>
            Local de vacinação
            <input
              type="text"
              value={vaccinationLocation}
              onChange={(event) => setVaccinationLocation(event.target.value)}
              maxLength={200}
              placeholder="Ex.: sala de vacinação da UBS"
              required
            />
          </label>
        </div>

        <label>
          Responsável <span className="optional">(opcional)</span>
          <input
            type="text"
            value={responsible}
            onChange={(event) => setResponsible(event.target.value)}
            maxLength={200}
            placeholder="Nome de quem está enviando"
          />
        </label>

        <label>
          Nome de quem fez a vacina <span className="optional">(opcional)</span>
          <input
            type="text"
            value={vaccinatorName}
            onChange={(event) => setVaccinatorName(event.target.value)}
            maxLength={200}
            placeholder="Nome de quem aplicou a vacina"
          />
        </label>

        <label>
          Número de vacinas realizadas
          <input
            type="number"
            value={vaccinesPerformed}
            onChange={(event) => setVaccinesPerformed(event.target.value)}
            min="0"
            step="1"
            required
          />
        </label>

        <label>
          Estoque restante
          <input
            type="number"
            value={remainingStock}
            onChange={(event) => setRemainingStock(event.target.value)}
            min="0"
            step="1"
            required
          />
        </label>

        <label>
          Informações da vacinação <span className="optional">(opcional)</span>
          <textarea
            value={vaccinationInfo}
            onChange={(event) => setVaccinationInfo(event.target.value)}
            maxLength={5000}
            rows={5}
            placeholder="Informe vacinas, público atendido ou outras informações básicas."
          />
        </label>

        <label className="upload-field">
          Fotos <span className="optional">(JPG, PNG ou WebP; até 20 fotos de 5 MB)</span>
          <input
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => selectPhotos(event.target.files)}
          />
          {photos.length > 0 && (
            <span className="file-summary">
              {photos.length} {photos.length === 1 ? 'foto selecionada' : 'fotos selecionadas'}
            </span>
          )}
        </label>

        {submitting && (
          <div className="progress-wrap" aria-live="polite">
            <div className="progress-track">
              <div className="progress-value" style={{ width: `${progress}%` }} />
            </div>
            <span>{progress}%</span>
          </div>
        )}

        {error && <p className="notice error" role="alert">{error}</p>}
        {message && <p className="notice success" role="status">{message}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Enviando…' : 'Enviar registro'}
        </button>
        <p className="privacy-note">
          Os arquivos são enviados ao armazenamento R2 configurado pelo responsável pelo aplicativo.
        </p>
      </form>
    </main>
  )
}

export default App
