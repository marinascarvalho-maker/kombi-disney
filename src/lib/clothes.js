function matchCond(condicao, { max, min, rainPct }) {
  const c = String(condicao || '').toLowerCase().replace('º', '°')
  let m
  if ((m = c.match(/máx\s*≥\s*(\d+(?:[.,]\d+)?)/))) {
    return typeof max === 'number' && max >= Number(m[1].replace(',', '.'))
  }
  if ((m = c.match(/máx\s*<\s*(\d+(?:[.,]\d+)?)/))) {
    return typeof max === 'number' && max < Number(m[1].replace(',', '.'))
  }
  if ((m = c.match(/máx\s*(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)/))) {
    if (typeof max !== 'number') return false
    const a = Number(m[1].replace(',', '.'))
    const b = Number(m[2].replace(',', '.'))
    // O teto do intervalo encontra a faixa seguinte (ex.: 18–23 e depois ≥ 24) sem buraco.
    return max >= a && max < b + 1
  }
  if ((m = c.match(/mín\s*<\s*(\d+(?:[.,]\d+)?)/))) {
    return typeof min === 'number' && min < Number(m[1].replace(',', '.'))
  }
  if ((m = c.match(/chuva\s*≥\s*(\d+(?:[.,]\d+)?)/))) {
    return typeof rainPct === 'number' && rainPct >= Number(m[1].replace(',', '.'))
  }
  return false
}

export function clothingAdvice(rules, temps) {
  if (!Array.isArray(rules)) return []
  return rules.filter((rule) => matchCond(rule.condicao, temps)).map((rule) => rule.sugestao)
}
