import {startGuide} from './guide.js?v=2'

const form = document.querySelector('#unlock')
const field = document.querySelector('#password')
const message = document.querySelector('#gate-message')
const submit = document.querySelector('#enter')
const reveal = document.querySelector('#reveal')

function visibility(show) {
  field.type = show ? 'text' : 'password'
  reveal.title = (show ? 'Hide ' : 'Show ') + field.placeholder
  reveal.setAttribute('aria-label', reveal.title)
}
reveal.onclick = () => {
  visibility(field.type === 'password')
  field.focus({preventScroll:true})
}
field.oninput = () => {
  message.textContent = ''
  field.removeAttribute('aria-invalid')
}

async function readFile(url) {
  const response = await fetch(url, {credentials:'omit'})
  if (!response.ok) throw Error('Guide unavailable')
  return new Uint8Array(await response.arrayBuffer())
}

// A fresh salt prefixes the guide. Every file has its own 96-bit IV and GCM tag.
async function deriveKey(password, salt) {
  const bytes = new TextEncoder().encode(password)
  const input = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey'])
  bytes.fill(0)
  return crypto.subtle.deriveKey(
    {name:'PBKDF2', hash:'SHA-256', salt, iterations:600000}, input,
    {name:'AES-GCM', length:256}, false, ['decrypt']
  )
}

function decrypt(key, packet) {
  return crypto.subtle.decrypt({name:'AES-GCM', iv:packet.subarray(0,12)}, key, packet.subarray(12))
}

// Keep photos in memory for this document. A second selection supersedes a pending load.
function photoLoader(key) {
  const cache = new Map()
  const selected = new WeakMap()
  async function load(path) {
    const bytes = await decrypt(key, await readFile(path))
    return URL.createObjectURL(new Blob([bytes], {type:'image/webp'}))
  }
  return async function setPhoto(img, path) {
    selected.set(img, path)
    img.removeAttribute('src')
    if (!cache.has(path)) cache.set(path, load(path))
    try {
      const url = await cache.get(path)
      if (selected.get(img) === path) img.src = url
    } catch {
      cache.delete(path)
      if (selected.get(img) === path) img.alt = 'Photo unavailable'
    }
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (submit.disabled) return
  submit.disabled = true
  field.readOnly = true
  reveal.disabled = true
  visibility(false)
  form.setAttribute('aria-busy', 'true')
  message.textContent = 'Unlocking…'
  let key, places
  try {
    const data = await readFile('guide.bin')
    key = await deriveKey(field.value, data.subarray(0,16))
    const content = await decrypt(key, data.subarray(16))
    places = JSON.parse(new TextDecoder().decode(content))
  } catch (error) {
    if (error.name === 'OperationError') {
      field.setAttribute('aria-invalid', 'true')
      message.textContent = 'Wrong ' + field.placeholder + '.'
      field.value = ''
    } else {
      message.textContent = 'Can’t load the map. Try again.'
    }
    field.readOnly = false
    submit.disabled = false
    reveal.disabled = false
    form.removeAttribute('aria-busy')
    field.focus({preventScroll:true})
    return
  }
  field.value = ''
  document.querySelector('#guide').inert = false
  document.body.classList.remove('locked')
  document.querySelector('#access').remove()
  startGuide(places, photoLoader(key))
  if (!document.querySelector('#restaurant').open) {
    document.querySelector('nav a[aria-current]').focus({preventScroll:true})
  }
})

if (globalThis.crypto?.subtle) {
  submit.disabled = false
  if (matchMedia('(pointer:fine)').matches) field.focus({preventScroll:true})
} else {
  message.textContent = 'Open this page in a browser over HTTPS.'
}
