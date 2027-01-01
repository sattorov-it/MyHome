// Сохраняет 2D план (svg на странице) как картинку PNG
export function downloadPlan(svg, fileName) {
  const [, , width, height] = svg.getAttribute('viewBox').split(' ').map(Number)
  const copy = svg.cloneNode(true)
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', 1600)
  copy.setAttribute('height', Math.round(1600 * height / width))

  // стили сайта в картинку не попадают, поэтому стиль подписей добавляем сами
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = '.label{font-family:sans-serif;font-weight:600;fill:#1f2733;text-anchor:middle;paint-order:stroke;stroke:#ffffffd0;stroke-width:.09px}'
  copy.prepend(style)

  const image = new Image()
  image.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const c = canvas.getContext('2d')
    c.fillStyle = '#f3f1ec'
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.drawImage(image, 0, 0)
    const link = document.createElement('a')
    link.download = fileName
    link.href = canvas.toDataURL('image/png')
    link.click()
  }
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
}
