import { useEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { DECORACOES, peca, PECAS_INSTALACAO, PISO_DO_CAMPO, PISOS } from '../../data/decoracoes'
import { spriteHdUrl } from '../../data/especies'
import { comprarDecoracao, salvarPlanta, titulares } from '../../game/acoes'
import { INSTALACOES, instalacaoInfo } from '../../game/ginasio'
import type { InstalacaoId, ObjetoPlanta, Planta as TPlanta } from '../../game/modelo'
import { decoracoesNoMapa, entrada, ocupacao, problemaPosicao, problemasPlanta } from '../../game/planta'
import { formatarDinheiro, novoId } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Painel } from '../../ui/componentes'
import MapaGinasio, { celulaDoPonteiro } from '../../ui/planta/MapaGinasio'
import { AmostraPiso, DesenhoPeca, T, type Tema } from '../../ui/planta/pecas'
import { useAcao } from '../../ui/useAcao'

type Ferramenta = { tipo: 'selecionar' } | { tipo: 'colocar'; ref: string; rot: ObjetoPlanta['rot'] } | { tipo: 'pintar'; piso: string; balde: boolean }
type AbaPaleta = 'decoracao' | 'instalacoes' | 'pisos'

const girar = (rot: ObjetoPlanta['rot']): ObjetoPlanta['rot'] => ((rot + 90) % 360) as ObjetoPlanta['rot']

export default function Planta() {
  const s = useEstado()
  const g = s.ginasio
  const [editando, setEditando] = useState(false)
  const [passando, setPassando] = useState<ObjetoPlanta | null>(null)

  if (!g.planta) return <p className="text-xs text-slate-400">O ginásio ainda não tem planta.</p>
  const tema: Tema = { cor: g.insigniaCor, tipo: g.tipo, campo: g.campo }

  if (editando) return <Editor planta={g.planta} tema={tema} aoSair={() => setEditando(false)} />

  const emObra = g.obra && g.obra.alvo !== 'fundacao' ? g.obra.alvo : null
  const info = passando ? descreverObjeto(passando, g.instalacoes, emObra) : null
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-400">
          Passe o mouse sobre uma instalação para ver o nível. Decorações são compradas e posicionadas no editor.
        </p>
        <Botao variante="primario" onClick={() => setEditando(true)}>✏️ Editar planta</Botao>
      </div>
      <Painel className="p-3">
        <div className="max-w-4xl mx-auto">
          <MapaGinasio
            planta={g.planta}
            tema={tema}
            niveis={g.instalacoes}
            emObra={emObra}
            aoPassar={setPassando}
            extras={<Vida planta={g.planta} lider={titulares(s).slice(0, 2).map((p) => p.dex)} desafiantes={g.desafiantes.map((d) => d.avatar)} />}
          />
        </div>
        <div className="h-10 mt-2 text-xs text-center">
          {info ? (
            <>
              <div className="font-extrabold text-forte">{info.titulo}</div>
              <div className="text-slate-400">{info.detalhe}</div>
            </>
          ) : (
            <span className="text-slate-500">{g.desafiantes.length > 0 ? `${g.desafiantes.length} desafiante(s) esperando na entrada.` : 'Nenhum desafiante na entrada.'}</span>
          )}
        </div>
      </Painel>
    </div>
  )
}

function descreverObjeto(o: ObjetoPlanta, niveis: Record<InstalacaoId, number>, emObra: InstalacaoId | null): { titulo: string; detalhe: string } {
  if (!o.ref.startsWith('inst:')) return { titulo: peca(o.ref).nome, detalhe: 'Decoração' }
  const id = o.ref.slice(5) as InstalacaoId
  const info = instalacaoInfo(id)
  const nivel = niveis[id]
  if (emObra === id) return { titulo: `${info.nome} — em obra`, detalhe: `Indo para o nível ${nivel + 1}: ${info.niveis[nivel + 1].efeito}` }
  return { titulo: `${info.nome} — nível ${nivel}`, detalhe: info.niveis[nivel].efeito }
}

/** Pokémon do líder na arena e desafiantes esperando na porta. */
function Vida({ planta, lider, desafiantes }: { planta: TPlanta; lider: number[]; desafiantes: string[] }) {
  const arena = planta.objetos.find((o) => o.ref === PECAS_INSTALACAO.arena.ref)
  const porta = entrada(planta)
  if (!arena) return null
  const deitada = arena.rot === 90 || arena.rot === 270
  const [aw, ah] = deitada ? [4 * T, 6 * T] : [6 * T, 4 * T]
  return (
    <g pointerEvents="none">
      {lider.map((dex, i) => {
        // Do lado direito da arena (ou de baixo, se ela estiver girada).
        const x = arena.x * T + (deitada ? aw / 2 - 40 + i * 40 : aw * 0.62 + i * 34)
        const y = arena.y * T + (deitada ? ah * 0.62 : ah / 2 - 30 + i * 4)
        return <image key={i} href={spriteHdUrl(dex)} x={x} y={y} width="44" height="44" />
      })}
      {desafiantes.slice(0, 3).map((src, i) => (
        <g key={i}>
          <clipPath id={`desafiante-${i}`}>
            <circle cx={(porta[0].x + 1) * T + (i - 1) * 26} cy={(planta.altura - 1) * T + 14} r="11" />
          </clipPath>
          <circle cx={(porta[0].x + 1) * T + (i - 1) * 26} cy={(planta.altura - 1) * T + 14} r="12.5" fill="#0f172a" />
          <image
            href={src}
            x={(porta[0].x + 1) * T + (i - 1) * 26 - 11}
            y={(planta.altura - 1) * T + 3}
            width="22"
            height="22"
            clipPath={`url(#desafiante-${i})`}
            preserveAspectRatio="xMidYMin slice"
          />
        </g>
      ))}
    </g>
  )
}

// ---------- Editor ----------

function Editor({ planta, tema, aoSair }: { planta: TPlanta; tema: Tema; aoSair: () => void }) {
  const s = useEstado()
  const g = s.ginasio
  const acao = useAcao()
  const svg = useRef<SVGSVGElement>(null)
  const [rascunho, setRascunho] = useState<TPlanta>(() => structuredClone(planta))
  const [historico, setHistorico] = useState<TPlanta[]>([])
  const [ferramenta, setFerramenta] = useState<Ferramenta>({ tipo: 'selecionar' })
  const [aba, setAba] = useState<AbaPaleta>('decoracao')
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [arrasto, setArrasto] = useState<{ uid: string; dx: number; dy: number } | null>(null)
  const [pintando, setPintando] = useState(false)

  const salvas = decoracoesNoMapa(planta)
  const noRascunho = decoracoesNoMapa(rascunho)
  const disponivel = (ref: string) => (g.decoracoes[ref] ?? 0) + (salvas[ref] ?? 0) - (noRascunho[ref] ?? 0)
  const construidas = INSTALACOES.filter((i) => g.instalacoes[i.id] > 0 || g.obra?.alvo === i.id)
  const foraDoMapa = construidas.filter((i) => !rascunho.objetos.some((o) => o.ref === `inst:${i.id}`))
  const problemas = problemasPlanta(rascunho)
  const mudou = JSON.stringify(rascunho) !== JSON.stringify(planta)
  const sel = rascunho.objetos.find((o) => o.uid === selecionado) ?? null

  function mudar(nova: TPlanta) {
    setHistorico((h) => [...h.slice(-49), rascunho])
    setRascunho(nova)
  }

  function desfazer() {
    setHistorico((h) => {
      if (!h.length) return h
      setRascunho(h[h.length - 1])
      return h.slice(0, -1)
    })
  }

  function remover(uid: string) {
    const o = rascunho.objetos.find((x) => x.uid === uid)
    if (!o) return
    if (o.ref === PECAS_INSTALACAO.arena.ref) return
    mudar({ ...rascunho, objetos: rascunho.objetos.filter((x) => x.uid !== uid) })
    setSelecionado(null)
  }

  function girarSelecionado() {
    if (ferramenta.tipo === 'colocar') {
      setFerramenta({ ...ferramenta, rot: girar(ferramenta.rot) })
      return
    }
    if (!sel) return
    const novo = { ...sel, rot: girar(sel.rot) }
    const teste = { ...rascunho, objetos: rascunho.objetos.map((o) => (o.uid === sel.uid ? novo : o)) }
    if (!problemaPosicao(teste, novo)) mudar(teste)
  }

  // Atalhos: R gira, Delete remove, Ctrl+Z desfaz, Esc volta para a seleção.
  const atalhos = useRef<(e: KeyboardEvent) => void>(() => {})
  atalhos.current = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return
    if (e.key === 'r' || e.key === 'R') girarSelecionado()
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selecionado) remover(selecionado)
    else if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      desfazer()
    } else if (e.key === 'Escape') {
      setFerramenta({ tipo: 'selecionar' })
      setSelecionado(null)
    }
  }
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => atalhos.current(e)
    window.addEventListener('keydown', ouvir)
    return () => window.removeEventListener('keydown', ouvir)
  }, [])

  const dentro = (c: { x: number; y: number }) => c.x >= 0 && c.y >= 0 && c.x < rascunho.largura && c.y < rascunho.altura

  function pintar(base: TPlanta, c: { x: number; y: number }, piso: string, balde: boolean): TPlanta {
    const p = { ...base, piso: [...base.piso] }
    const valor = piso === (PISO_DO_CAMPO[tema.campo] ?? 'madeira') ? '' : piso
    if (!balde) {
      p.piso[c.y * p.largura + c.x] = valor
      return p
    }
    // Balde: pinta a região contígua do mesmo piso.
    const alvo = p.piso[c.y * p.largura + c.x]
    if (alvo === valor) return p
    const fila = [c]
    while (fila.length) {
      const { x, y } = fila.pop()!
      if (x < 0 || y < 0 || x >= p.largura || y >= p.altura || p.piso[y * p.largura + x] !== alvo) continue
      p.piso[y * p.largura + x] = valor
      fila.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 })
    }
    return p
  }

  function aoApertar(e: PE<SVGSVGElement>) {
    if (e.button !== 0 || !svg.current) return
    const c = celulaDoPonteiro(svg.current, e, rascunho)
    if (!dentro(c)) return
    if (ferramenta.tipo === 'colocar') {
      const novo: ObjetoPlanta = { uid: novoId('obj'), ref: ferramenta.ref, x: c.x, y: c.y, rot: ferramenta.rot }
      const teste = { ...rascunho, objetos: [...rascunho.objetos, novo] }
      if (problemaPosicao(teste, novo)) return
      if (ferramenta.ref.startsWith('deco:') && disponivel(ferramenta.ref) <= 0) return
      mudar(teste)
      // Instalação entra uma vez; decoração continua na mão enquanto houver no depósito.
      if (ferramenta.ref.startsWith('inst:') || disponivel(ferramenta.ref) <= 1) setFerramenta({ tipo: 'selecionar' })
      return
    }
    if (ferramenta.tipo === 'pintar') {
      mudar(pintar(rascunho, c, ferramenta.piso, ferramenta.balde))
      if (!ferramenta.balde) {
        setPintando(true)
        svg.current.setPointerCapture(e.pointerId)
      }
      return
    }
    const o = ocupacao(rascunho).get(`${c.x},${c.y}`)
    setSelecionado(o?.uid ?? null)
    if (o) {
      setArrasto({ uid: o.uid, dx: c.x - o.x, dy: c.y - o.y })
      svg.current.setPointerCapture(e.pointerId)
    }
  }

  function aoMover(e: PE<SVGSVGElement>) {
    if (!svg.current) return
    const c = celulaDoPonteiro(svg.current, e, rascunho)
    if (cursor?.x === c.x && cursor?.y === c.y) return
    setCursor(c)
    // Enquanto pinta, o rascunho muda sem entrar no histórico (o clique inicial já entrou).
    if (pintando && ferramenta.tipo === 'pintar' && dentro(c)) setRascunho((r) => pintar(r, c, ferramenta.piso, false))
  }

  function aoSoltar() {
    setPintando(false)
    if (!arrasto || !cursor) {
      setArrasto(null)
      return
    }
    const o = rascunho.objetos.find((x) => x.uid === arrasto.uid)
    if (o) {
      const movido = { ...o, x: cursor.x - arrasto.dx, y: cursor.y - arrasto.dy }
      const teste = { ...rascunho, objetos: rascunho.objetos.map((x) => (x.uid === o.uid ? movido : x)) }
      if ((movido.x !== o.x || movido.y !== o.y) && !problemaPosicao(teste, movido)) mudar(teste)
    }
    setArrasto(null)
  }

  // Peça fantasma: a que está sendo colocada ou arrastada.
  let fantasma: { objeto: ObjetoPlanta; valido: boolean } | null = null
  if (cursor && dentro(cursor)) {
    let objeto: ObjetoPlanta | null = null
    if (ferramenta.tipo === 'colocar') objeto = { uid: 'fantasma', ref: ferramenta.ref, x: cursor.x, y: cursor.y, rot: ferramenta.rot }
    else if (arrasto) {
      const o = rascunho.objetos.find((x) => x.uid === arrasto.uid)
      if (o) objeto = { ...o, x: cursor.x - arrasto.dx, y: cursor.y - arrasto.dy }
    }
    if (objeto) {
      const teste = { ...rascunho, objetos: [...rascunho.objetos.filter((x) => x.uid !== objeto!.uid), objeto] }
      fantasma = { objeto, valido: !problemaPosicao(teste, objeto) }
    }
  }

  function salvar() {
    acao((e) => {
      const r = salvarPlanta(e, rascunho)
      if (r.ok) aoSair()
      return r
    })
  }

  const emObra = g.obra && g.obra.alvo !== 'fundacao' ? g.obra.alvo : null
  const ferramentaAtiva = (f: Ferramenta) => JSON.stringify(f) === JSON.stringify(ferramenta)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Botao variante={ferramenta.tipo === 'selecionar' ? 'primario' : 'secundario'} onClick={() => setFerramenta({ tipo: 'selecionar' })} title="Esc">
          🖱️ Selecionar
        </Botao>
        <Botao onClick={girarSelecionado} disabled={!sel && ferramenta.tipo !== 'colocar'} title="Tecla R">⟳ Girar</Botao>
        <Botao onClick={() => selecionado && remover(selecionado)} disabled={!sel || sel.ref === PECAS_INSTALACAO.arena.ref} title="Tecla Delete">
          ✖ Guardar peça
        </Botao>
        <Botao onClick={desfazer} disabled={!historico.length} title="Ctrl+Z">↶ Desfazer</Botao>
        <div className="flex-1" />
        <Botao onClick={aoSair}>Cancelar</Botao>
        <Botao variante="sucesso" onClick={salvar} disabled={!mudou || problemas.length > 0}>💾 Salvar planta</Botao>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-3">
        <Painel className="p-3">
          <MapaGinasio
            ref={svg}
            planta={rascunho}
            tema={tema}
            niveis={g.instalacoes}
            emObra={emObra}
            selecionado={selecionado}
            fantasma={fantasma}
            oculto={arrasto && fantasma ? arrasto.uid : null}
            className={ferramenta.tipo === 'selecionar' ? 'cursor-pointer' : 'cursor-crosshair'}
            onPointerDown={aoApertar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerLeave={() => !arrasto && !pintando && setCursor(null)}
            onContextMenu={(e) => {
              e.preventDefault()
              if (!svg.current) return
              const o = ocupacao(rascunho).get(Object.values(celulaDoPonteiro(svg.current, e, rascunho)).join(','))
              if (o) remover(o.uid)
            }}
          />
          <div className="mt-2 text-[11px] min-h-4">
            {problemas.length > 0 ? (
              <span className="text-rose-400 font-bold">⚠️ {problemas[0]}</span>
            ) : (
              <span className="text-slate-500">
                Clique numa peça para selecionar e arraste para mover. R gira, Delete ou botão direito guarda, Ctrl+Z desfaz.
              </span>
            )}
          </div>
        </Painel>

        <Painel className="p-3 space-y-3">
          <div className="flex gap-1">
            {(
              [
                ['decoracao', '🌿 Decoração'],
                ['instalacoes', '🏗️ Instalações'],
                ['pisos', '🧱 Pisos'],
              ] as const
            ).map(([id, rotulo]) => (
              <Botao key={id} className="flex-1 px-1 text-[11px] whitespace-nowrap" variante={aba === id ? 'primario' : 'secundario'} onClick={() => setAba(id)}>
                {rotulo}
              </Botao>
            ))}
          </div>

          {aba === 'decoracao' && (
            <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
              <p className="text-[11px] text-slate-400">
                Saldo: <b className="text-emerald-400">{formatarDinheiro(s.jogador.dinheiro)}</b>. Compras ficam no depósito até irem para o mapa.
              </p>
              {DECORACOES.map((d) => {
                const n = disponivel(d.ref)
                const ativa = ferramenta.tipo === 'colocar' && ferramenta.ref === d.ref
                return (
                  <div key={d.ref} className={`flex items-center gap-2 p-1.5 rounded-lg border ${ativa ? 'border-sky-500 bg-sky-500/10' : 'border-slate-800 bg-slate-900/60'}`}>
                    <MiniPeca refPeca={d.ref} tema={tema} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-forte truncate">{d.nome}</div>
                      <div className="text-[10px] text-slate-500 whitespace-nowrap">
                        {d.largura}×{d.altura} • {formatarDinheiro(d.preco)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        No depósito: <b className={n > 0 ? 'text-slate-200' : ''}>{n}</b>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <Botao className="px-2 py-1" onClick={() => acao((e) => comprarDecoracao(e, d.ref))} disabled={s.jogador.dinheiro < d.preco}>
                        Comprar
                      </Botao>
                      <Botao className="px-2 py-1" variante={ativa ? 'primario' : 'secundario'} disabled={n <= 0} onClick={() => setFerramenta({ tipo: 'colocar', ref: d.ref, rot: 0 })}>
                        Colocar
                      </Botao>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {aba === 'instalacoes' && (
            <div className="space-y-1.5">
              <p className="text-[11px] text-slate-400">Novas instalações e melhorias são feitas na aba Instalações. Aqui você escolhe onde cada uma fica.</p>
              {construidas.map((i) => {
                const fora = foraDoMapa.includes(i)
                const ref = `inst:${i.id}`
                return (
                  <div key={i.id} className="flex items-center gap-2 p-1.5 rounded-lg border border-slate-800 bg-slate-900/60">
                    <MiniPeca refPeca={ref} tema={tema} nivel={Math.max(1, g.instalacoes[i.id])} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-forte truncate">{i.nome}</div>
                      <div className="text-[10px] text-slate-500">{fora ? 'Fora do mapa' : 'No mapa'}</div>
                    </div>
                    {fora ? (
                      <Botao className="px-2 py-1" variante="primario" onClick={() => setFerramenta({ tipo: 'colocar', ref, rot: 0 })}>Colocar</Botao>
                    ) : (
                      <Botao className="px-2 py-1" onClick={() => setSelecionado(rascunho.objetos.find((o) => o.ref === ref)?.uid ?? null)}>Selecionar</Botao>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {aba === 'pisos' && (
            <div className="space-y-2">
              <div className="flex gap-1">
                {[false, true].map((balde) => (
                  <Botao
                    key={String(balde)}
                    className="flex-1 px-2"
                    variante={ferramenta.tipo === 'pintar' && ferramenta.balde === balde ? 'primario' : 'secundario'}
                    onClick={() => setFerramenta({ tipo: 'pintar', piso: ferramenta.tipo === 'pintar' ? ferramenta.piso : PISOS[0].id, balde })}
                  >
                    {balde ? '🪣 Balde' : '🖌️ Pincel'}
                  </Botao>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PISOS.map((p) => {
                  const f: Ferramenta = { tipo: 'pintar', piso: p.id, balde: ferramenta.tipo === 'pintar' && ferramenta.balde }
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setFerramenta(f)}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border text-[10px] font-bold cursor-pointer ${ferramentaAtiva(f) ? 'border-sky-500 bg-sky-500/10 text-forte' : 'border-slate-800 bg-slate-900/60 text-slate-400'}`}
                    >
                      <AmostraPiso id={p.id} cor={tema.cor} />
                      {p.nome}
                      {PISO_DO_CAMPO[tema.campo] === p.id && <span className="text-[9px] text-amber-300">padrão</span>}
                    </button>
                  )
                })}
              </div>
              <p className="text-[11px] text-slate-500">Pintar é grátis. O pincel pinta arrastando; o balde preenche a área do mesmo piso.</p>
            </div>
          )}
        </Painel>
      </div>
    </div>
  )
}

/** Miniatura de uma peça para a paleta. */
function MiniPeca({ refPeca, tema, nivel = 1 }: { refPeca: string; tema: Tema; nivel?: number }) {
  const p = peca(refPeca)
  return (
    <svg viewBox={`-2 -2 ${p.largura * T + 4} ${p.altura * T + 4}`} width="40" height="40" className="shrink-0 rounded bg-slate-800">
      <DesenhoPeca refPeca={refPeca} tema={tema} nivel={nivel} />
    </svg>
  )
}
