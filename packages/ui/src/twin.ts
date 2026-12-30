/** A copy of an element that only looks like it. It cannot be focused, clicked or read out. */
export function twin(el: HTMLElement) {
  const double = el.cloneNode(true) as HTMLElement
  const live = el.querySelectorAll<HTMLInputElement>('input,textarea,select')
  // Ids and names must go first. A second radio with the same name would clear the real one.
  for (const node of [double, ...double.querySelectorAll('[id],[name]')]) {
    node.removeAttribute('id')
    node.removeAttribute('name')
  }
  double.querySelectorAll<HTMLInputElement>('input,textarea,select').forEach((field, i) => {
    if (field.type !== 'file') field.value = live[i].value
    field.checked = live[i].checked
  })
  // Live regions would repeat their message, and canvases would copy as blanks.
  double.querySelectorAll('canvas,[role=status],[role=alert],[aria-live]').forEach((el) => el.remove())
  double.setAttribute('aria-hidden', 'true')
  double.inert = true
  double.dataset.mvGhost = ''
  delete double.dataset.mvPiece
  double.style.cssText += `;position:absolute;left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;margin:0;pointer-events:none;transition:none;box-sizing:border-box`
  return double
}
