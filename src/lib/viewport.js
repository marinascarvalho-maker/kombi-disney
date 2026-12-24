/** Mantém a altura do app alinhada à viewport visível, inclusive no iOS. */
export function bindAppHeight() {
  const root = document.documentElement

  const apply = () => {
    const visible = window.visualViewport?.height || window.innerHeight
    const layout = window.innerHeight || visible
    const height = Math.round(Math.max(visible, layout))
    root.style.setProperty('--app-height', `${height}px`)
  }

  apply()
  window.addEventListener('resize', apply)
  window.addEventListener('orientationchange', apply)
  window.visualViewport?.addEventListener('resize', apply)
  window.visualViewport?.addEventListener('scroll', apply)
}
