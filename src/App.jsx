import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Gift, Heart, MapPin, RefreshCw, Sparkles, X } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const welcome = '¡Estamos muy felices de compartir este momento con ustedes y celebrar juntos nuestro aparta shower! 🏡💛\n\nLa lista de regalos es completamente opcional y solo una guía; no tienen que elegir exactamente lo que aparece en los enlaces. Todo lo que quieran regalarnos será recibido con muchísimo cariño y gratitud. ¡Lo más importante es contar con su compañía!'

const fallbackCategories = ['Todos', 'Cocina', 'Electrodomésticos', 'Vajilla', 'Organización cocina', 'Baño', 'Decoración', 'Otros']

function normalizeGift(gift) {
  return {
    ...gift,
    available_quantity: Number(gift.available_quantity ?? gift.quantity ?? 1),
    quantity: Number(gift.quantity ?? 1),
    type: String(gift.type || 'unico').toLowerCase(),
  }
}

export default function App() {
  const [gifts, setGifts] = useState([])
  const [category, setCategory] = useState('Todos')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [amount, setAmount] = useState(1)
  const [booking, setBooking] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [toast, setToast] = useState('')
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminPin, setAdminPin] = useState('')
  const [adminLogged, setAdminLogged] = useState(false)
  const [adminError, setAdminError] = useState('')
  const [adminMessage, setAdminMessage] = useState('')
  const [adminReservations, setAdminReservations] = useState([])
  const [editingGiftId, setEditingGiftId] = useState(null)
  const [giftDraft, setGiftDraft] = useState({ name: '', category: 'cocina', type: 'unico', quantity: 1, reference_description: '', reference_url: '' })

  const loadGifts = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      setError('La conexión con la lista aún se está configurando.')
      return
    }
    setError('')
    const { data, error: queryError } = await supabase
      .from('gifts')
      .select('id,name,category,type,quantity,available_quantity,reference_url,reference_description,sort_order')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
    if (queryError) setError('No pudimos cargar los regalos. Intenta actualizar la página.')
    else setGifts((data || []).map(normalizeGift))
    setLoading(false)
  }, [])

  useEffect(() => { loadGifts() }, [loadGifts])

  useEffect(() => {
    if (!supabase) return
    const channel = supabase.channel('public-gifts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gifts' }, loadGifts)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [loadGifts])

  const categories = useMemo(() => {
    const fromGifts = [...new Set(gifts.map(g => g.category).filter(Boolean))]
    return ['Todos', ...fromGifts]
  }, [gifts])

  const visibleGifts = useMemo(() => gifts.filter(g => category === 'Todos' || g.category === category), [gifts, category])
  const categoryName = (value) => ({ electrodomesticos: 'Electrodomésticos', cocina: 'Cocina', vajilla: 'Vajilla', 'organización cocina': 'Organización cocina', baño: 'Baño', habitacion: 'Habitación', lavanderia: 'Lavandería', detalles: 'Detalles' }[value] || value)

  async function reserveGift(event) {
    event.preventDefault()
    if (!selected || !supabase) return
    setBooking(true)
    setToast('')
    const { data, error: reserveError } = await supabase.rpc('reserve_gift', {
      p_gift_id: selected.id,
      p_quantity: amount,
    })
    setBooking(false)
    if (reserveError) {
      setToast(reserveError.message?.toLowerCase().includes('stock') || reserveError.message?.toLowerCase().includes('available')
        ? 'Alguien acaba de reservar este regalo. Actualizamos la lista para que elijas otro.'
        : 'No fue posible completar la reserva. Intenta de nuevo.')
      await loadGifts()
      setSelected(null)
      return
    }
    const result = Array.isArray(data) ? data[0] : data
    setConfirmation({
      code: result?.release_code || result?.code || '',
      quantity: amount,
      name: selected.name,
    })
    setSelected(null)
    await loadGifts()
  }

  function closeConfirmation() { setConfirmation(null) }

  async function openAdmin() {
    setAdminOpen(true)
    setAdminError('')
    setAdminMessage('')
  }

  async function loginAdmin(event) {
    event.preventDefault()
    if (adminPin === '220340') {
      setAdminLogged(true)
      setAdminError('')
      setAdminPin('')
      await loadAdminReservations()
    } else {
      setAdminError('El PIN no es correcto. Intenta de nuevo.')
    }
  }

  async function loadAdminReservations() {
    const { data, error: reservationsError } = await supabase
      .from('admin_reservations')
      .select('id,gift_id,gift_name,quantity,created_at')
      .order('created_at', { ascending: false })
    if (reservationsError) setAdminError('No pudimos cargar las reservas: ' + reservationsError.message)
    else setAdminReservations(data || [])
  }

  function startNewGift() {
    setEditingGiftId(null)
    setGiftDraft({ name: '', category: 'cocina', type: 'unico', quantity: 1, reference_description: '', reference_url: '' })
    setAdminMessage('')
  }

  function startEditGift(gift) {
    setEditingGiftId(gift.id)
    setGiftDraft({
      name: gift.name || '',
      category: gift.category || 'cocina',
      type: gift.type || 'unico',
      quantity: gift.quantity || 1,
      reference_description: gift.reference_description || '',
      reference_url: gift.reference_url || '',
    })
    setAdminMessage('')
  }

  async function saveGift(event) {
    event.preventDefault()
    const quantity = Math.max(1, Number(giftDraft.quantity) || 1)
    const values = {
      name: giftDraft.name.trim(),
      category: giftDraft.category.trim().toLowerCase(),
      type: giftDraft.type,
      quantity,
      reference_description: giftDraft.reference_description.trim() || null,
      reference_url: giftDraft.reference_url.trim() || null,
    }
    if (!values.name || !values.category) {
      setAdminError('Escribe el nombre y la categoría del regalo.')
      return
    }
    let result
    if (editingGiftId) {
      const current = gifts.find(g => g.id === editingGiftId)
      const reserved = current ? Math.max(0, current.quantity - current.available_quantity) : 0
      if (quantity < reserved) {
        setAdminError(`No puedes reducir la cantidad por debajo de las ${reserved} unidades ya reservadas.`)
        return
      }
      result = await supabase.from('gifts').update({
        ...values,
        available_quantity: values.type === 'libre' ? quantity : quantity - reserved,
      }).eq('id', editingGiftId)
    } else {
      const maxOrder = gifts.reduce((max, g) => Math.max(max, Number(g.sort_order) || 0), 0)
      result = await supabase.from('gifts').insert({
        ...values, available_quantity: quantity, sort_order: maxOrder + 1,
      })
    }
    if (result.error) setAdminError('No se pudo guardar: ' + result.error.message)
    else {
      setAdminError('')
      const savedMessage = editingGiftId ? 'Regalo actualizado.' : 'Regalo agregado.'
      startNewGift()
      setAdminMessage(savedMessage)
      await loadGifts()
    }
  }

  async function deleteGift(gift) {
    const hasReservation = adminReservations.some(r => r.gift_id === gift.id)
    if (hasReservation) {
      setAdminError('Este regalo tiene reservas activas. Libera primero sus reservas antes de eliminarlo.')
      return
    }
    if (!window.confirm(`¿Seguro que quieres eliminar “${gift.name}”?`)) return
    const { error: deleteError } = await supabase.from('gifts').delete().eq('id', gift.id)
    if (deleteError) setAdminError('No se pudo eliminar: ' + deleteError.message)
    else {
      setAdminMessage('Regalo eliminado.')
      await loadGifts()
    }
  }

  async function releaseReservation(reservation) {
    if (!window.confirm(`¿Liberar la reserva de “${reservation.gift_name}”?`)) return
    const { data, error: releaseError } = await supabase.rpc('admin_release_reservation', { p_reservation_id: reservation.id })
    if (releaseError) setAdminError('No se pudo liberar la reserva: ' + releaseError.message)
    else if (!data) setAdminError('No encontramos esa reserva; puede que ya se haya liberado.')
    else {
      setAdminMessage('Reserva liberada y unidades devueltas a la lista.')
      await Promise.all([loadAdminReservations(), loadGifts()])
    }
  }

  return (
    <main>
      <header className="hero">
        <div className="hero-inner">
          <span className="eyebrow"><Heart size={14} fill="currentColor" /> UN NUEVO HOGAR, MUCHAS HISTORIAS</span>
          <h1>Aparta Shower<br /><em>Johan & Laura</em></h1>
          <div className="hero-rule"><span /></div>
          <p className="hero-date">12 DE DICIEMBRE</p>
          <p className="hero-intro">¡Nuestro hogar se llena de ilusión y queremos celebrarlo contigo!</p>
          <a className="map-link" href="https://maps.app.goo.gl/J3b63iimMxAsqnB47" target="_blank" rel="noreferrer">
            <MapPin size={17} /> Calle 95 #71-45, Interior 8, Apto 1404 <ArrowUpRight size={15} />
          </a>
        </div>
        <div className="hero-deco deco-one">✳</div><div className="hero-deco deco-two">✳</div>
      </header>

      <section className="welcome section-wrap">
        <div className="section-kicker"><Sparkles size={15} /> CON MUCHO CARIÑO</div>
        <h2>Tu compañía es<br /><em>nuestro mejor regalo</em></h2>
        <p>{welcome}</p>
      </section>

      <div className="admin-entry"><button className="admin-link" onClick={openAdmin}>Administración</button></div>

      {adminOpen && <div className="modal-backdrop admin-backdrop">
        <section className="admin-panel">
          <button className="close-button" onClick={() => { setAdminOpen(false); setAdminLogged(false); setAdminError(''); setAdminMessage('') }} aria-label="Cerrar"><X size={19} /></button>
          {!adminLogged ? <>
            <div className="section-kicker">ACCESO PRIVADO</div>
            <h2>Administración</h2>
            <p>Ingresa el PIN para gestionar la lista de regalos.</p>
            <form className="admin-login" onSubmit={loginAdmin}>
              <input aria-label="PIN de administración" type="password" inputMode="numeric" value={adminPin} onChange={e => setAdminPin(e.target.value)} placeholder="PIN de acceso" />
              {adminError && <div className="inline-error">{adminError}</div>}
              <button className="primary-button" type="submit">Entrar</button>
            </form>
          </> : <>
            <div className="section-kicker">PANEL PRIVADO</div>
            <h2>Gestionar regalos</h2>
            <p>Los cambios se reflejan en la lista pública.</p>
            {adminError && <div className="inline-error">{adminError}</div>}
            {adminMessage && <div className="admin-success">{adminMessage}</div>}
            <div className="admin-actions">
              <button className="primary-button" type="button" onClick={startNewGift}>+ Nuevo regalo</button>
              <button className="secondary-button" type="button" onClick={loadAdminReservations}>Actualizar reservas</button>
            </div>
            <form className="admin-gift-form" onSubmit={saveGift}>
              <h3>{editingGiftId ? 'Editar regalo' : 'Agregar regalo'}</h3>
              <label>Nombre<input required value={giftDraft.name} onChange={e => setGiftDraft({ ...giftDraft, name: e.target.value })} /></label>
              <div className="admin-form-row">
                <label>Categoría<input required value={giftDraft.category} onChange={e => setGiftDraft({ ...giftDraft, category: e.target.value })} placeholder="ej. cocina" /></label>
                <label>Tipo<select value={giftDraft.type} onChange={e => setGiftDraft({ ...giftDraft, type: e.target.value })}><option value="unico">Único</option><option value="libre">Libre</option></select></label>
                <label>Cantidad<input type="number" min="1" required value={giftDraft.quantity} onChange={e => setGiftDraft({ ...giftDraft, quantity: e.target.value })} /></label>
              </div>
              <label>Descripción de referencia<input value={giftDraft.reference_description} onChange={e => setGiftDraft({ ...giftDraft, reference_description: e.target.value })} /></label>
              <label>Enlace de referencia (opcional)<input type="url" value={giftDraft.reference_url} onChange={e => setGiftDraft({ ...giftDraft, reference_url: e.target.value })} placeholder="https://" /></label>
              <div className="admin-actions"><button className="primary-button" type="submit">Guardar regalo</button>{editingGiftId && <button className="secondary-button" type="button" onClick={startNewGift}>Cancelar edición</button>}</div>
            </form>
            <h3 className="admin-subtitle">Regalos actuales ({gifts.length})</h3>
            <div className="admin-list">{gifts.map(g => <div className="admin-list-item" key={g.id}><div><strong>{g.name}</strong><small>{g.type === 'libre' ? 'Libre' : `${g.available_quantity} de ${g.quantity} disponibles`}</small></div><div className="admin-item-actions"><button type="button" onClick={() => startEditGift(g)}>Editar</button><button type="button" onClick={() => deleteGift(g)}>Eliminar</button></div></div>)}</div>
            <h3 className="admin-subtitle">Reservas activas ({adminReservations.length})</h3>
            {adminReservations.length === 0 ? <p>No hay reservas activas.</p> : <div className="admin-list">{adminReservations.map(r => <div className="admin-list-item" key={r.id}><div><strong>{r.gift_name || 'Regalo'}</strong><small>{r.quantity} unidad(es) · {new Date(r.created_at).toLocaleString('es-CO')}</small></div><button className="release-button" type="button" onClick={() => releaseReservation(r)}>Liberar</button></div>)}</div>}
            <button className="secondary-button logout-button" onClick={() => setAdminLogged(false)}>Cerrar sesión</button>
          </>}
        </section>
      </div>}

      <section className="gift-section section-wrap">
        <div className="section-heading">
          <div><div className="section-kicker">UN DETALLE PARA NUESTRO HOGAR</div><h2>Lista de <em>regalos</em></h2></div>
          <span className="gift-count"><Gift size={16} /> {gifts.length} ideas</span>
        </div>

        <div className="legend">
          <div><span className="legend-dot unique" /> <b>Regalos únicos</b><small>Se reservan para evitar duplicados.</small></div>
          <div><span className="legend-dot free" /> <b>Regalos libres</b><small>Son ideas abiertas: ¡cualquier detalle es bienvenido!</small></div>
        </div>

        <div className="filter-row" aria-label="Filtrar por categoría">
          {categories.length > 1 ? categories.map(item => (
            <button key={item} className={category === item ? 'filter active' : 'filter'} onClick={() => setCategory(item)}>{item === 'Todos' ? item : categoryName(item)}</button>
          )) : fallbackCategories.map(item => (
            <button key={item} className={category === item ? 'filter active' : 'filter'} onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>

        {loading ? <div className="empty"><span className="loader" /> Cargando ideas de regalos…</div> : error ? (
          <div className="notice"><p>{error}</p><button className="text-button" onClick={loadGifts}><RefreshCw size={15} /> Intentar de nuevo</button></div>
        ) : visibleGifts.length === 0 ? (
          <div className="empty">{gifts.length ? 'No hay regalos en esta categoría por ahora.' : 'Estamos preparando nuestra lista de regalos. ¡Vuelve pronto!'}</div>
        ) : (
          <div className="gift-grid">
            {visibleGifts.map(gift => {
              const free = gift.type === 'libre'
              const unavailable = !free && gift.available_quantity <= 0
              return <article className="gift-card" key={gift.id}>
                <div className="gift-card-top"><span className={free ? 'type-tag free-tag' : 'type-tag'}>{free ? 'REGALO LIBRE' : 'REGALO ÚNICO'}</span><span className="category-label">{categoryName(gift.category)}</span></div>
                <div className="gift-icon"><Gift size={22} strokeWidth={1.4} /></div>
                <h3>{gift.name}</h3>
                {gift.reference_description && <p className="reference-description">{gift.reference_description}</p>}
                {gift.reference_url && /^https?:\/\//i.test(gift.reference_url) && <a className="reference-link" href={gift.reference_url} target="_blank" rel="noreferrer">Ver referencia <ArrowUpRight size={14} /></a>}
                <div className="card-bottom">
                  {free ? <span className="availability free-availability">¡Cualquier detalle cuenta!</span> : <span className="availability">{unavailable ? 'Ya reservado' : `${gift.available_quantity} disponible(s)`}</span>}
                  {!free && <button className="reserve-button" disabled={unavailable} onClick={() => { setSelected(gift); setAmount(1); setToast('') }}>{unavailable ? 'Agotado' : 'Reservar'}</button>}
                </div>
              </article>
            })}
          </div>
        )}
      </section>

      <footer><Heart size={15} fill="currentColor" /><p>Gracias por ser parte de este nuevo comienzo.</p><span>Con cariño, Johan & Laura</span></footer>

      {selected && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null) }}>
        <form className="modal" onSubmit={reserveGift}>
          <button type="button" className="close-button" onClick={() => setSelected(null)} aria-label="Cerrar"><X size={19} /></button>
          <div className="section-kicker">RESERVAR REGALO</div><h2>{selected.name}</h2>
          <p>Tu reserva es anónima. No necesitamos tu nombre. 💛</p>
          {selected.reference_description && <p className="reference-description">{selected.reference_description}</p>}
          {selected.reference_url && /^https?:\\/\\//i.test(selected.reference_url)
            ? <a className="reference-link" href={selected.reference_url} target="_blank" rel="noreferrer">Abrir enlace del producto <ArrowUpRight size={14} /></a>
            : <p className="reference-description">Este regalo no tiene un enlace de compra agregado todavía.</p>}
          {selected.available_quantity > 1 && <label className="quantity-label">Cantidad
            <select value={amount} onChange={e => setAmount(Number(e.target.value))}>{Array.from({ length: selected.available_quantity }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select><ChevronDown size={15} />
          </label>}
          {toast && <div className="inline-error">{toast}</div>}
          <button className="primary-button" disabled={booking} type="submit">{booking ? 'Reservando…' : 'Confirmar reserva'}</button>
        </form>
      </div>}

      {confirmation && <div className="modal-backdrop">
        <div className="modal confirmation">
          <div className="success-icon"><Check size={25} /></div><div className="section-kicker">¡GRACIAS DE CORAZÓN!</div><h2>Regalo reservado</h2>
          <p>Tu detalle ({confirmation.quantity} × {confirmation.name}) quedó reservado de forma anónima.</p>
          {confirmation.code ? <div className="release-code"><small>GUARDA ESTE CÓDIGO POR SI NECESITAS LIBERAR TU RESERVA</small><strong>{confirmation.code}</strong></div> : <p className="inline-error">No pudimos mostrar el código de liberación. Escríbenos si necesitas cambiar tu reserva.</p>}
          <button className="primary-button" onClick={closeConfirmation}>Listo</button>
        </div>
      </div>}
    </main>
  )
}