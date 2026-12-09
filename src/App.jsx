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