;(() => {
  'use strict'
  const room = document.getElementById('castleRoom')
  const status = room.querySelector('.hc-loading span')
  const retry = document.getElementById('hcRetry')
  const frame = document.createElement('iframe')
  const base = '/hartcrown/?v=02a42f6'
  const destination = () => (['#gallery', '#music'].includes(location.hash) ? location.hash : '')
  let check, timer
  function stopWatching() {
    clearInterval(check)
    clearTimeout(timer)
  }
  function showError(text) {
    status.textContent = text
    retry.hidden = false
  }
  function reveal() {
    if (room.classList.contains('ready')) return
    stopWatching()
    room.classList.add('ready')
    frame.focus({ preventScroll: true })
    frame.contentWindow.focus()
  }
  function probe() {
    try {
      if (frame.contentWindow?.ready) return reveal()
      if (frame.contentDocument?.querySelector('#message')?.textContent.includes('失败')) {
        stopWatching()
        showError('暂时无法显示城堡，请检查浏览器是否支持 WebGL 2 和硬件加速')
      }
    } catch {
      stopWatching()
      showError('未能连接城堡，请稍后重试')
    }
  }
  function open(fresh) {
    stopWatching()
    room.classList.remove('ready')
    status.textContent =
      destination() === '#music'
        ? '鹿冠堡 · 正在布置庭院琴台'
        : destination()
          ? '鹿冠堡 · 正在点亮展室'
          : '鹿冠堡 · 正在打开城门'
    retry.hidden = true
    frame.src = base + (fresh ? '&retry=' + Date.now() : '') + destination()
    check = setInterval(probe, 160)
    timer = setTimeout(() => showError('加载时间较长，可继续等待或重试'), 35000)
  }
  frame.title = '鹿冠堡 · 三维漫游'
  frame.allow = 'fullscreen'
  frame.allowFullscreen = true
  frame.addEventListener('load', () => {
    if (!frame.contentDocument?.querySelector('#world')) {
      showError('未能连接城堡，请稍后重试')
      return
    }
    probe()
  })
  room.showModal()
  retry.addEventListener('click', () => open(true))
  room.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (room.classList.contains('ready'))
      frame.contentWindow.postMessage({ type: 'hartcrown:escape' }, location.origin)
  })
  window.addEventListener('hashchange', () => {
    if (!room.classList.contains('ready')) open(false)
    else if (destination())
      frame.contentWindow.postMessage({ type: 'hartcrown:' + destination().slice(1) }, location.origin)
  })
  open(false)
  room.append(frame)
})()
