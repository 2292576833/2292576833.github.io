(() => {
  'use strict'
  const portal = document.querySelector('#portal')
  const archive = document.querySelector('#pEnter')
  const castle = document.querySelector('#pCastle')
  const room = document.querySelector('#castleRoom')
  const status = room.querySelector('.hc-loading span')
  const cancel = document.querySelector('#hcCancel')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sections = new Set(['home', 'about', 'journey', 'works', 'creed', 'skills', 'contact', 'index'])
  const title = document.title
  let frame, originLink, loaded, watch, initialized = false, failTimer

  function initArchive() {
    if (initialized) return
    initialized = true
    window.initCathedral3D?.(document.querySelector('#cathedral-gl'))
  }
  function setPortal(visible) {
    document.documentElement.classList.remove('hc-first')
    document.body.classList.toggle('portal-open',visible)
    for(const el of document.querySelectorAll('nav, main, footer, .player, #menu, #helpBtn, #toTop')) el.inert=visible
    portal.inert=!visible
    if (visible) {
      portal.classList.remove('gone','opening')
      archive.classList.remove('chosen')
      document.title=title
    } else {
      portal.classList.add('gone')
      document.title='胡方耀 · 个人档案'
    }
  }
  function sectionAt(id) {
    const el=document.getElementById(id)
    if (!el) return
    const top = id==='home'?0:el.getBoundingClientRect().top+scrollY-58
    window.scrollTo({top,behavior:'instant'})
  }
  function read(id, animate = false) {
    document.body.classList.add('entered')
    document.getElementById('loader')?.classList.add('done')
    if (animate && !reduced.matches) {
      portal.classList.add('opening')
      archive.classList.add('chosen')
    }
    setPortal(false)
    initArchive()
    if (id) sectionAt(id)
  }
  function showCastle() {
    if (room.open) return
    window.__archivePaused=true
    loaded=false
    document.title='胡方耀 · 鹿冠堡'
    document.documentElement.classList.add('hc-active')
    status.textContent='鹿冠堡 · 正在打开城门'
    room.classList.remove('ready')
    room.showModal()
    const current=frame=document.createElement('iframe')
    current.title='鹿冠堡 · 三维漫游'
    current.allow='fullscreen'
    current.allowFullscreen=true
    current.src='/hartcrown/?visit=archive&v=c993213'
    room.append(current)
    function reveal() {
      if (current!==frame||loaded) return
      loaded=true
      clearInterval(watch)
      clearTimeout(failTimer)
      room.classList.add('ready')
      frame.focus({preventScroll:true})
      frame.contentWindow.focus()
    }
    // A readiness check also supports cached earlier builds of the standalone tour.
    watch=setInterval(()=>{
      try{
        if(current.contentWindow?.ready)reveal()
        else if(current.contentDocument?.querySelector('#message')?.textContent.includes('失败')){
          status.textContent='当前设备无法打开三维场景，请检查硬件加速'
        }
      }catch{clearInterval(watch)}
    },110)
    failTimer=setTimeout(()=>{
      if (!loaded)status.textContent='加载时间较长，可以稍后再试'
    },35000)
    current.addEventListener('load',()=>{
      if (current!==frame) return
      try{
        if (current.contentWindow.ready) reveal()
        else if (!current.contentDocument.querySelector('#world'))status.textContent='暂时无法连接城堡，请稍后再试'
      } catch {status.textContent='暂时无法连接城堡，请稍后再试'}
    })
  }
  function removeCastle() {
    if (!room.open) return
    clearInterval(watch)
    clearTimeout(failTimer)
    room.close()
    frame?.remove()
    frame=null
    window.__archivePaused=false
    document.documentElement.classList.remove('hc-active')
    if (originLink?.isConnected) originLink.focus({preventScroll:true})
  }
  function restore() {
    const id=location.hash.slice(1)
    if(!id||id==='hartcrown') {showCastle();return}
    removeCastle()
    if (sections.has(id)) {
      const y=history.state?.archiveScroll
      read(Number.isFinite(y)?null:id)
      if(Number.isFinite(y))window.scrollTo({top:y,behavior:'instant'})
    } else {
      setPortal(true)
    }
  }
  function openFrom(link) {
    originLink=link
    const inPortal=link===castle
    if(!inPortal)history.replaceState({...history.state,archiveScroll:scrollY},'',location.href)
    history.pushState({tour:true,from:inPortal?'portal':'archive'},'','#hartcrown')
    showCastle()
  }
  function returnTo(destination) {
    if(!room.open)return
    if(destination==='back'&&history.state?.tour){
      history.back()
      return
    }
    const id=sections.has(destination)?destination:'home'
    history.replaceState({archive:true},'','#'+id)
    removeCastle()
    read(id)
  }

  archive.addEventListener('click',()=>{
    if(portal.inert)return
    history.pushState({archive:true},'','#home')
    read('home',true)
  })
  document.querySelectorAll('[data-castle]').forEach(link=>link.addEventListener('click',e=>{
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
    e.preventDefault()
    openFrom(link)
  }))
  room.addEventListener('cancel',e=>{
    e.preventDefault()
    if(loaded&&frame)frame.contentWindow.postMessage({type:'hartcrown:escape'},location.origin)
    else returnTo('back')
  })
  cancel.addEventListener('click',()=>returnTo('home'))
  window.addEventListener('message',e=>{
    if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow)return
    if(e.data?.type==='hartcrown:return'){
      const dest=e.data.target
      if(dest==='archive')returnTo(history.state?.from==='archive'?'back':'home')
      else if(sections.has(dest))returnTo(dest)
    }
  })
  window.addEventListener('keydown',e=>{
    if(portal.inert||room.open||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Tab'){
      e.preventDefault()
      const cur=document.activeElement
      const next=cur===archive?castle:cur===castle?archive:e.shiftKey?castle:archive
      next.focus({preventScroll:true})
    } else if((e.key==='Enter'||e.key===' ')&&document.activeElement!==archive){
      e.preventDefault()
      if(!e.repeat)(document.activeElement===castle?castle:archive).click()
    }
  })
  window.addEventListener('popstate',restore)
  window.addEventListener('hashchange',restore)
  restore()
})()
