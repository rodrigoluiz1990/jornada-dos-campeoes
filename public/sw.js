// Service worker: guarda no navegador o que o jogo já baixou, para abrir rápido e funcionar sem internet.
// Sprites e fontes de fora e os arquivos com hash no nome não mudam: valem os guardados. As imagens do jogo abrem da
// cópia e são atualizadas por trás. A página vem sempre da internet quando há conexão, para pegar a versão nova.
const VERSAO = 'v1'
/** Quantos arquivos cada gaveta guarda; passando disso, saem os mais antigos. */
const LIMITES = { codigo: 120, imagens: 3000, sprites: 3000 }
const DE_FORA = ['raw.githubusercontent.com', 'play.pokemonshowdown.com', 'fonts.gstatic.com', 'fonts.googleapis.com']

const nome = (gaveta) => `jornada-${gaveta}-${VERSAO}`

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  const atuais = Object.keys(LIMITES).map(nome)
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('jornada-') && !atuais.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

let gravadas = 0
async function guardar(gaveta, chave, resposta) {
  // Só respostas completas e legíveis: as opacas ocupariam muito mais espaço do que têm.
  if (resposta.status !== 200 || resposta.type === 'opaque') return
  const cache = await caches.open(nome(gaveta))
  await cache.put(chave, resposta)
  if (++gravadas % 50) return
  const chaves = await cache.keys()
  await Promise.all(chaves.slice(0, Math.max(0, chaves.length - LIMITES[gaveta])).map((c) => cache.delete(c)))
}

const seFalhar = () => undefined

async function guardadoPrimeiro(e, gaveta, buscar) {
  const achado = await caches.match(e.request.url)
  if (achado) return achado
  const resposta = await buscar()
  e.waitUntil(guardar(gaveta, e.request.url, resposta.clone()).catch(seFalhar))
  return resposta
}

async function guardadoEAtualiza(e, gaveta) {
  const achado = await caches.match(e.request.url)
  const rede = fetch(e.request).then((r) => {
    e.waitUntil(guardar(gaveta, e.request.url, r.clone()).catch(seFalhar))
    return r
  })
  if (!achado) return rede
  e.waitUntil(rede.catch(seFalhar))
  return achado
}

async function pagina(e) {
  const chave = self.registration.scope
  try {
    const r = await fetch(e.request)
    e.waitUntil(guardar('codigo', chave, r.clone()).catch(seFalhar))
    return r
  } catch (erro) {
    const achado = await caches.match(chave)
    if (achado) return achado
    throw erro
  }
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  if (DE_FORA.includes(url.host)) {
    // As imagens pedem sem CORS; pedindo com ele, a resposta pode ser guardada. Se o site recusar, vai como veio.
    const buscar = () => fetch(request.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(request))
    e.respondWith(guardadoPrimeiro(e, 'sprites', buscar))
  } else if (url.origin === self.location.origin && request.url.startsWith(self.registration.scope)) {
    if (request.mode === 'navigate') e.respondWith(pagina(e))
    else if (url.pathname.includes('/assets/')) e.respondWith(guardadoPrimeiro(e, 'codigo', () => fetch(request)))
    else if (/\.(webp|png|svg|jpg|gif)$/.test(url.pathname) || url.pathname.includes('/modelos/')) e.respondWith(guardadoEAtualiza(e, 'imagens'))
  }
})
