/**
 * Bon Plan API : contenu central « Bons Plans & ZenCard » du groupe OSEOR.
 *
 * Un seul réglage : VITE_BONPLAN_URL, le lien de connexion généré dans l'admin Bon Plan
 * (Sites → le site → Connexion du site), ex. https://api.exemple/v1/sites/daba?key=pk_…
 * Sans ce lien, ou si l'API ne répond pas, la page garde les bons plans du backend DABA.
 * La mise en page (textes, blocs, colonnes) se règle par site dans l'admin et arrive avec le contenu.
 */

function parseLink(link) {
  try {
    const u = new URL(link)
    const m = u.pathname.match(/^(.*)\/v1\/sites\/([^/]+)\/?$/)
    return m ? { base: u.origin + m[1], site: decodeURIComponent(m[2]), key: u.searchParams.get('key') || '' } : null
  } catch {
    return null
  }
}

const LINK = parseLink(import.meta.env.VITE_BONPLAN_URL || '')

export const bonPlanEnabled = Boolean(LINK?.base && LINK?.key)

/** Mise en page tant que l'API n'a pas répondu (ou sans API) : tout affiché, textes du site. */
export const DEFAULT_PAGE = {
  showCounter: true,
  showZencardButton: true,
  showCards: true,
  columns: 4,
  texts: {
    heroEyebrow: null,
    heroTitle: null,
    heroText: null,
    buttonLabel: null,
    sectionEyebrow: null,
    sectionTitle: null,
  },
}

/**
 * Les bons plans visibles du site, au format de la page DABA (affiche = imageUrl, carte texte =
 * sans image), avec la mise en page. Renvoie null si l'API est désactivée ou indisponible.
 */
export async function fetchBonPlan(locale = 'fr', signal) {
  if (!bonPlanEnabled) return null
  try {
    const items = []
    let cursor = null
    let page = DEFAULT_PAGE
    do {
      const q = new URLSearchParams({ locale, limit: '50' })
      if (cursor) q.set('cursor', cursor)
      const res = await fetch(`${LINK.base}/v1/sites/${encodeURIComponent(LINK.site)}/promotions?${q}`, {
        headers: { 'X-BonPlan-Key': LINK.key },
        signal,
      })
      if (!res.ok) throw new Error(`Bon Plan API : HTTP ${res.status}`)
      const data = await res.json()
      items.push(...data.items)
      cursor = data.nextCursor
      if (data.page) page = data.page
    } while (cursor)
    const deals = items
      .filter((p) => (p.kind === 'poster' ? p.image : p.kind === 'card'))
      .map((p) => ({
        id: p.id,
        title: p.title,
        imageUrl: p.kind === 'poster' ? p.image.url : null,
        badge: p.badge,
        summary: p.excerpt,
        ctaUrl: p.ctaUrl,
        ctaLabel: p.ctaLabel,
      }))
    return { page, deals }
  } catch (e) {
    if (e?.name !== 'AbortError') console.warn('[bon plan] API indisponible, bons plans locaux affichés', e)
    return null
  }
}
