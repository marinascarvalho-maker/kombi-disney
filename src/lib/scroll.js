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
