import { useRef, useState } from 'react'
import './App.css'

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')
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
  const [vaccineType, setVaccineType] = useState('')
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
    body.append('vaccineType', vaccineType)
    body.append('responsible', responsible)
    body.append('vaccinatorName', vaccinatorName)
    body.append('vaccinesPerformed', vaccinesPerformed)
    body.append('remainingStock', remainingStock)
    body.append('vaccinationInfo', vaccinationInfo)
    photos.forEach((photo) => body.append('photos', photo))

    const request = new XMLHttpRequest()
    request.open('POST', `${apiUrl}/api/records`)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100))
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
          setVaccineType('')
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
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Registro Zap - início">
          <span className="brand-symbol" aria-hidden="true">RZ</span>
          <span className="brand-copy">
            <strong>Registro Zap</strong>
            <small>Gestão de ações de vacinação</small>
          </span>
        </a>
        <span className="secure-label"><span className="secure-dot" /> Formulário de registro</span>
      </header>

      <section className="page-intro">
        <div className="intro-copy">
          <p className="eyebrow">NOVO REGISTRO</p>
          <h1>Registrar ação de vacinação</h1>
          <p>Preencha os dados da ação e anexe as fotos. As informações serão organizadas automaticamente no armazenamento da equipe.</p>
        </div>
        <div className="intro-art" aria-hidden="true">
          <span className="art-cross">+</span>
          <span className="art-circle" />
          <span className="art-caption">VACINA<br />&amp; CUIDADO</span>
        </div>
      </section>

      <form className="record-form" onSubmit={submitRecord}>
        <div className="form-heading">
          <div>
            <span className="form-kicker">INFORMAÇÕES DA AÇÃO</span>
            <h2>Dados do atendimento</h2>
            <p>Os campos marcados com <span className="required-mark">*</span> são obrigatórios.</p>
          </div>
          <span className="step-indicator"><span>01</span> / 04</span>
        </div>

        <section className="form-section" aria-labelledby="action-title">
          <div className="section-heading">
            <span className="section-icon" aria-hidden="true">01</span>
            <div><h3 id="action-title">Identificação da ação</h3><p>Quando e onde a vacinação aconteceu.</p></div>
          </div>
          <div className="field-grid field-grid-three">
            <label className="field">
              <span>Data da vacinação <b>*</b></span>
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
            </label>
            <label className="field field-span-two">
              <span>Local da vacinação <b>*</b></span>
              <input type="text" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={200} placeholder="Ex.: UBS Central, escola ou unidade móvel" required />
            </label>
            <label className="field field-span-three">
              <span>Tipo de vacina <b>*</b></span>
              <input type="text" value={vaccineType} onChange={(event) => setVaccineType(event.target.value)} maxLength={200} placeholder="Ex.: Influenza, COVID-19, Hepatite B" required />
            </label>
          </div>
        </section>

        <section className="form-section" aria-labelledby="team-title">
          <div className="section-heading">
            <span className="section-icon" aria-hidden="true">02</span>
            <div><h3 id="team-title">Equipe responsável</h3><p>Identifique quem registrou e quem realizou a aplicação.</p></div>
          </div>
          <div className="field-grid field-grid-two">
            <label className="field">
              <span>Responsável pelo registro <small>Opcional</small></span>
              <input type="text" value={responsible} onChange={(event) => setResponsible(event.target.value)} maxLength={200} placeholder="Nome de quem está enviando" />
            </label>
            <label className="field">
              <span>Profissional vacinador <small>Opcional</small></span>
              <input type="text" value={vaccinatorName} onChange={(event) => setVaccinatorName(event.target.value)} maxLength={200} placeholder="Nome de quem aplicou a vacina" />
            </label>
          </div>
        </section>

        <section className="form-section" aria-labelledby="volume-title">
          <div className="section-heading">
            <span className="section-icon" aria-hidden="true">03</span>
            <div><h3 id="volume-title">Produção e estoque</h3><p>Informe os quantitativos da ação realizada.</p></div>
          </div>
          <div className="field-grid field-grid-two">
            <label className="field">
              <span>Vacinas aplicadas <b>*</b></span>
              <div className="number-field"><input type="number" value={vaccinesPerformed} onChange={(event) => setVaccinesPerformed(event.target.value)} min="0" step="1" placeholder="0" required /><small>doses</small></div>
            </label>
            <label className="field">
              <span>Estoque restante <b>*</b></span>
              <div className="number-field"><input type="number" value={remainingStock} onChange={(event) => setRemainingStock(event.target.value)} min="0" step="1" placeholder="0" required /><small>doses</small></div>
            </label>
          </div>
        </section>

        <section className="form-section" aria-labelledby="details-title">
          <div className="section-heading">
            <span className="section-icon" aria-hidden="true">04</span>
            <div><h3 id="details-title">Detalhes e evidências</h3><p>Acrescente observações e imagens para documentar a ação.</p></div>
          </div>
          <label className="field">
            <span>Informações complementares <small>Opcional</small></span>
            <textarea value={vaccinationInfo} onChange={(event) => setVaccinationInfo(event.target.value)} maxLength={5000} rows={4} placeholder="Descreva o público atendido, ocorrências ou outras informações relevantes." />
          </label>
          <div className="field upload-field">
            <span className="upload-label">Fotos da ação <small>Opcional</small></span>
            <label className="upload-dropzone" htmlFor="photo-upload">
              <span className="upload-icon" aria-hidden="true">↑</span>
              <span className="upload-copy"><strong>Toque para selecionar fotos</strong><small>JPG, PNG ou WebP · até 20 imagens · 5 MB por foto</small></span>
              <span className="upload-action">Selecionar</span>
            </label>
            <input id="photo-upload" className="file-input" ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => selectPhotos(event.target.files)} />
            {photos.length > 0 && <div className="selected-files"><strong>{photos.length} {photos.length === 1 ? 'foto selecionada' : 'fotos selecionadas'}</strong><span>{photos.map((photo) => photo.name).join(' · ')}</span></div>}
          </div>
        </section>

        {submitting && <div className="progress-wrap" aria-live="polite"><div className="progress-track"><div className="progress-value" style={{ width: `${progress}%` }} /></div><span>Enviando {progress}%</span></div>}
        {error && <p className="notice error" role="alert">{error}</p>}
        {message && <p className="notice success" role="status">{message}</p>}

        <footer className="form-footer">
          <p><strong>Revise os dados antes de enviar.</strong><span>O envio pode levar alguns instantes, dependendo da quantidade de fotos.</span></p>
          <button type="submit" disabled={submitting}>{submitting ? 'Enviando registro…' : 'Enviar registro'} <span aria-hidden="true">→</span></button>
        </footer>
      </form>

      <footer className="page-footer"><span>REGISTRO ZAP</span><span>Dados organizados com segurança no armazenamento da equipe.</span></footer>
    </main>
  )
}

export default App
