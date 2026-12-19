import { useRef, useState } from 'react'
import './App.css'

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')
const maxPhotos = 20
const maxPhotoSize = 5 * 1024 * 1024

function localDate() {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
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
        const result = JSON.parse(request.responseText) as { error?: string; message?: string; folderName?: string }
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

  const dateLabel = date ? new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informada'

  return (
    <div className="workspace">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Registro Zap - início">
          <span className="brand-mark">rz<span>.</span></span>
          <span className="brand-name">registro<span>zap</span><small>SAÚDE • OPERAÇÕES</small></span>
        </a>
        <div className="sidebar-rule" />
        <p className="side-label">ÁREA DE TRABALHO</p>
        <div className="side-current"><span className="side-current-icon">＋</span><span><strong>Novo registro</strong><small>Ação de vacinação</small></span></div>
        <p className="side-label side-label-progress">ETAPAS DO FORMULÁRIO</p>
        <nav className="step-nav" aria-label="Etapas do formulário">
          <a href="#identificacao"><span>01</span><span>Identificação</span></a>
          <a href="#equipe"><span>02</span><span>Equipe responsável</span></a>
          <a href="#producao"><span>03</span><span>Produção e estoque</span></a>
          <a href="#anexos"><span>04</span><span>Observações e fotos</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-mark">i</div>
          <div><strong>Precisa de ajuda?</strong><small>Preencha os dados e envie ao final.</small></div>
        </div>
        <div className="sidebar-version">REGISTRO ZAP <span>•</span> 2026</div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Registros <span>/</span> <strong>Novo registro</strong></div>
          <div className="topbar-right"><span className="connection"><i /> Sistema operacional</span><span className="user-avatar">RZ</span></div>
        </header>

        <main className="content">
          <div className="page-heading">
            <div><p className="overline">REGISTRO DE CAMPO</p><h1>Nova ação de vacinação</h1><p className="page-subtitle">Cadastre as informações da atividade realizada pela equipe.</p></div>
            <div className="heading-date"><span>DATA DO REGISTRO</span><strong>{new Date().toLocaleDateString('pt-BR')}</strong></div>
          </div>

          <div className="content-grid">
            <form className="record-form" onSubmit={submitRecord}>
              <section className="form-card" id="identificacao">
                <div className="card-heading"><div className="card-number">01</div><div><h2>Identificação da ação</h2><p>Informações gerais sobre a atividade.</p></div><span className="card-status">OBRIGATÓRIO</span></div>
                <div className="fields fields-identification">
                  <label className="field"><span>Data da vacinação <b>*</b></span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
                  <label className="field"><span>Local da vacinação <b>*</b></span><input type="text" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={200} placeholder="Ex.: UBS Central" required /></label>
                  <label className="field field-wide"><span>Tipo de vacina <b>*</b></span><input type="text" value={vaccineType} onChange={(event) => setVaccineType(event.target.value)} maxLength={200} placeholder="Ex.: Influenza, COVID-19, Hepatite B" required /></label>
                </div>
              </section>

              <section className="form-card" id="equipe">
                <div className="card-heading"><div className="card-number">02</div><div><h2>Equipe responsável</h2><p>Profissionais envolvidos no registro e na aplicação.</p></div><span className="card-status optional">OPCIONAL</span></div>
                <div className="fields fields-two">
                  <label className="field"><span>Responsável pelo registro</span><input type="text" value={responsible} onChange={(event) => setResponsible(event.target.value)} maxLength={200} placeholder="Nome de quem está enviando" /></label>
                  <label className="field"><span>Profissional vacinador</span><input type="text" value={vaccinatorName} onChange={(event) => setVaccinatorName(event.target.value)} maxLength={200} placeholder="Nome de quem aplicou" /></label>
                </div>
              </section>

              <section className="form-card" id="producao">
                <div className="card-heading"><div className="card-number">03</div><div><h2>Produção e estoque</h2><p>Quantitativos da ação de vacinação.</p></div><span className="card-status">OBRIGATÓRIO</span></div>
                <div className="fields fields-two">
                  <label className="field"><span>Doses aplicadas <b>*</b></span><div className="input-suffix"><input type="number" value={vaccinesPerformed} onChange={(event) => setVaccinesPerformed(event.target.value)} min="0" step="1" placeholder="0" required /><span>doses</span></div></label>
                  <label className="field"><span>Estoque restante <b>*</b></span><div className="input-suffix"><input type="number" value={remainingStock} onChange={(event) => setRemainingStock(event.target.value)} min="0" step="1" placeholder="0" required /><span>doses</span></div></label>
                </div>
              </section>

              <section className="form-card" id="anexos">
                <div className="card-heading"><div className="card-number">04</div><div><h2>Observações e fotos</h2><p>Registre detalhes adicionais e evidências da atividade.</p></div><span className="card-status optional">OPCIONAL</span></div>
                <label className="field"><span>Observações</span><textarea value={vaccinationInfo} onChange={(event) => setVaccinationInfo(event.target.value)} maxLength={5000} rows={4} placeholder="Informações sobre o público atendido, ocorrências ou detalhes relevantes." /></label>
                <div className="photo-area"><div className="photo-label"><span>FOTOS DA AÇÃO</span><small>Até 20 arquivos • 5 MB por foto</small></div><label className="photo-picker" htmlFor="photo-upload"><span className="photo-plus">＋</span><span><strong>Adicionar fotos</strong><small>JPG, PNG ou WebP</small></span><span className="photo-browse">Procurar arquivos</span></label><input id="photo-upload" className="file-input" ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => selectPhotos(event.target.files)} />{photos.length > 0 && <div className="selected-files"><strong>{photos.length} {photos.length === 1 ? 'foto selecionada' : 'fotos selecionadas'}</strong><span>{photos.map((photo) => photo.name).join(' · ')}</span></div>}</div>
              </section>

              {submitting && <div className="upload-progress"><div><span>Enviando registro</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div>}
              {error && <p className="notice error" role="alert">{error}</p>}
              {message && <p className="notice success" role="status">{message}</p>}
              <div className="form-actions"><span><b>*</b> Campos obrigatórios</span><button type="submit" disabled={submitting}>{submitting ? 'Enviando…' : 'Enviar registro'} <span>→</span></button></div>
            </form>

            <aside className="summary-column">
              <div className="summary-card">
                <div className="summary-top"><span>RESUMO</span><span className="summary-dot" /></div>
                <h2>Seu registro</h2><p className="summary-intro">Confira os dados principais antes de enviar.</p>
                <div className="summary-item"><span>Data</span><strong>{dateLabel}</strong></div>
                <div className="summary-item"><span>Local</span><strong>{location || 'Aguardando preenchimento'}</strong></div>
                <div className="summary-item"><span>Vacina</span><strong>{vaccineType || 'Aguardando preenchimento'}</strong></div>
                <div className="summary-divider" />
                <div className="summary-stats"><div><strong>{vaccinesPerformed || '—'}</strong><span>Doses aplicadas</span></div><div><strong>{remainingStock || '—'}</strong><span>Estoque restante</span></div></div>
                <div className="summary-attachment"><span className="attachment-icon">▧</span><span><strong>{photos.length} arquivo(s)</strong><small>Anexados ao registro</small></span></div>
              </div>
              <div className="privacy-card"><span className="privacy-icon">✓</span><div><strong>Armazenamento seguro</strong><p>Os dados e fotos são enviados para o ambiente de armazenamento da equipe.</p></div></div>
              <div className="summary-footnote">Os campos com <b>*</b> precisam ser preenchidos para concluir o envio.</div>
            </aside>
          </div>
          <footer className="page-footer"><span>REGISTRO ZAP</span><span>Plataforma de registro de ações de vacinação</span></footer>
        </main>
      </div>
    </div>
  )
}

export default App
