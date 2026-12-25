import { lazy, Suspense, useEffect, useRef } from 'react'
import { definirEstiloSprite } from './data/especies'
import { escalaDoHud, FONTES_HUD, fundoDoHud, HUD_REALISTA, hudPorId, paraHex, solida } from './data/huds'
import { ehClara, useConfig } from './store/config'
import { useImagemHud } from './store/hudImagens'
import { useJogo } from './store/jogo'
import { useUi } from './store/ui'
import Inicio from './telas/Inicio'

const Central = lazy(() => import('./telas/Central'))
const NovoJogo = lazy(() => import('./telas/NovoJogo'))

export default function App() {
  const emJogo = useUi((s) => s.emJogo)
  const telaInicio = useUi((s) => s.telaInicio)
  const aviso = useUi((s) => s.aviso)
  const temJogo = useJogo((s) => s.jogo !== null)
  const carregado = useJogo((s) => s.carregado)
  const tema = useConfig((c) => c.tema)
  const corTema = useConfig((c) => c.corTema)
  const iconesItens = useConfig((c) => c.iconesItens)
  const hud = hudPorId(useConfig((c) => c.hud), useConfig((c) => c.hudsProprios))
  const urlFundo = useImagemHud(hud.fundo.tipo === 'imagem' ? hud.imagemFundo : undefined)
  // Os sprites do HUD valem já neste desenho (as telas pedem o endereço do sprite ao desenhar).
  definirEstiloSprite(hud.sprites)
  const aplicadas = useRef<string[]>([])

  useEffect(() => {
    const raiz = document.documentElement
    let vars: Record<string, string>
    if (hud.id === HUD_REALISTA) {
      // O visual de sempre: segue o Fundo do jogo (escuro, claro ou uma cor).
      const personalizado = tema === 'personalizado'
      raiz.dataset.tema = personalizado ? (ehClara(corTema) ? 'claro' : 'escuro') : tema
      vars = personalizado
        ? {
            '--fundo': `radial-gradient(circle at top, color-mix(in srgb, ${corTema} 80%, white) 0%, color-mix(in srgb, ${corTema} 70%, black) 100%)`,
            '--painel-fundo': `color-mix(in srgb, color-mix(in srgb, ${corTema} 75%, ${ehClara(corTema) ? 'white' : 'black'}) 88%, transparent)`,
            '--painel-borda': `color-mix(in srgb, ${corTema} 55%, ${ehClara(corTema) ? 'black' : 'white'} 25%)`,
          }
        : {}
      delete raiz.dataset.moldura
      delete raiz.dataset.hud
    } else {
      // Os outros HUDs: a escala de cinzas sai das cores dele (todas as telas usam essa escala), mais o destaque, a
      // moldura, a fonte e o fundo da tela.
      const c = hud.cores
      raiz.dataset.tema = hud.base
      raiz.dataset.moldura = hud.moldura
      raiz.dataset.hud = 'sim'
      vars = {
        ...escalaDoHud(hud),
        '--fundo': fundoDoHud(hud, urlFundo ?? undefined),
        '--painel-fundo': c.painel,
        '--painel-solido': solida(c.painel),
        '--painel-borda': c.borda,
        '--hud-linha': c.linha,
        '--hud-destaque': c.destaque,
        '--hud-destaque-texto': c.destaqueTexto,
        '--color-forte': c.texto,
        '--color-rose-300': `color-mix(in oklab, ${c.destaque} 70%, white)`,
        '--color-rose-400': `color-mix(in oklab, ${c.destaque} 85%, white)`,
        '--color-rose-500': c.destaque,
        '--color-rose-600': `color-mix(in oklab, ${c.destaque} 85%, black)`,
        '--font-sans': `'${hud.fonte}', system-ui, sans-serif`,
        '--hud-fonte-titulo': `'${hud.fonteTitulo || hud.fonte}', system-ui, sans-serif`,
        // O que fica direto sobre o fundo da tela (título e subtítulo): a cor que contrasta com o fundo, não a dos painéis.
        '--hud-sobre-fundo': hud.fundo.tipo !== 'imagem' && ehClara(paraHex(hud.fundo.cor)) ? '#1f2937' : '#ffffff',
      }
    }
    raiz.dataset.sprites = hud.sprites
    vars['--icone-lupa'] = `url("${new URL(`${import.meta.env.BASE_URL}pequenos/${iconesItens}/lupa.webp`, document.baseURI).href}")`
    for (const k of aplicadas.current) if (!(k in vars)) raiz.style.removeProperty(k)
    for (const [k, v] of Object.entries(vars)) raiz.style.setProperty(k, v)
    aplicadas.current = Object.keys(vars)

    // As fontes do HUD (a Inter já vem com o jogo) e a do pergaminho da Loja, na moldura de papel.
    const familias = [...new Set([hud.fonte, hud.fonteTitulo, hud.moldura === 'papel' ? 'Shippori Mincho' : undefined].filter((f): f is string => !!f && f !== 'Inter'))]
    let link = document.getElementById('fonte-hud') as HTMLLinkElement | null
    if (familias.length) {
      if (!link) {
        link = document.createElement('link')
        link.id = 'fonte-hud'
        link.rel = 'stylesheet'
        document.head.appendChild(link)
      }
      link.href = `https://fonts.googleapis.com/css2?${familias.map((f) => `family=${FONTES_HUD.find((x) => x.nome === f)?.css ?? f.replace(/ /g, '+')}`).join('&')}&display=swap`
    } else link?.remove()
  }, [hud, tema, corTema, urlFundo, iconesItens])

  return (
    <>
      <Suspense>{!carregado ? null : emJogo && temJogo ? <Central /> : telaInicio === 'novo-jogo' ? <NovoJogo /> : <Inicio />}</Suspense>
      {/* Aviso no meio da tela, mais visível; não bloqueia os cliques. */}
      {aviso && (
        <div
          key={aviso.id}
          className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[80] pointer-events-none max-w-md px-5 py-4 rounded-2xl bg-slate-900 border-2 text-forte text-sm font-bold text-center shadow-[0_20px_50px_-10px_#000] ${
            aviso.tipo === 'ok' ? 'border-emerald-500/60' : 'border-rose-500/60'
          }`}
        >
          {aviso.texto}
        </div>
      )}
    </>
  )
}
