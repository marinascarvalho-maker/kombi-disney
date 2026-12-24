/** Centraliza a aba ativa na barra inferior deslizante. */
export function centerActiveTab() {
  const tab = document.querySelector('.tabbar [aria-current="page"]')
  if (!tab) return
  try {
    tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  } catch {
    const row = tab.parentElement
    if (row) row.scrollLeft = tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2
  }
}

/** Rola a página e os containers internos de volta ao topo. */
export function scrollPageToTop() {
  const smooth = { top: 0, left: 0, behavior: 'smooth' }
  try {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch {
    window.scrollTo(0, 0)
  }
  for (const el of [document.documentElement, document.body]) {
    if (!el) continue
    try {
      el.scrollTo(smooth)
    } catch {
      el.scrollTop = 0
      el.scrollLeft = 0
    }
  }
  document.querySelectorAll('.content, .sheet, .app-shell, main, [data-scroll]').forEach((el) => {
    try {
      el.scrollTo(smooth)
    } catch {
      el.scrollTop = 0
    }
  })
}
