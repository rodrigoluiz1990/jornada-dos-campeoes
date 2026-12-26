import { useEffect, useMemo, useState } from 'react'
import type { Hud } from '../../data/huds'
import { formatarData } from '../../game/util'
import { useConfig, VELOCIDADES_PARTIDA } from '../../store/config'
import { useEstado } from '../../store/jogo'
import CartaoPokemon from '../../ui/CartaoPokemon'
import { Abas, Avatar, Botao, Painel } from '../../ui/componentes'
import { Confronto } from '../../ui/placares'
import { batalhaDeAmostra, FUNDOS_PARTIDA, usePokemonDeAmostra } from '../../ui/amostras'
import { Insignia } from '../../ui/componentes'
import { Modelo3D } from '../../ui/Modelo3D'
import { SeletorPostura } from '../../ui/postura'
import type { Linha } from './Linha'
import { FundoProprio, IconesProprios } from './HudProprio'
import { DarPokemon } from './DarPokemon'
import { TodosOsIcones } from './TodosOsIcones'

/** O que cada linha mostra na prévia. */
export function Previa({ foco, aoTrocarAvatar, hud, aoEnviarIcone, aoTirarIcone }: {
  foco: Linha
  aoTrocarAvatar: () => void
  hud: Hud
  aoEnviarIcone: (id: string, arquivo: File | undefined) => void
  aoTirarIcone: (id: string) => void
}) {
  const s = useEstado()
  const config = useConfig()
  const amostra = usePokemonDeAmostra()
  // O placar na prévia sempre no 6x6, para mostrar o estilo inteiro.
  const [vista, setVista] = useState<'tela' | 'icones'>('tela')
  const batalha = useMemo(() => (foco === 'placar' ? batalhaDeAmostra(s, 6) : null), [foco, s])

  if (foco === 'treinador')
    return (
      <div className="flex flex-col items-center gap-3 py-4">
        <Avatar src={s.jogador.avatar} tamanho={180} />
        <div className="text-lg font-black text-forte">{s.jogador.nome}</div>
        <Botao onClick={aoTrocarAvatar}>Trocar avatar</Botao>
      </div>
    )
  if (foco === 'velocidade') return <NarracaoDeAmostra key={config.velocidadePartida} ms={VELOCIDADES_PARTIDA[config.velocidadePartida]?.ms ?? 450} />
  if (foco === 'decisoes') return <NarracaoDeAmostra key={`${config.velocidadePartida}-${config.decisoesPartida}`} ms={VELOCIDADES_PARTIDA[config.velocidadePartida]?.ms ?? 450} parar={config.decisoesPartida === 'parar'} />
  if (foco === 'hudIconesMenu') return <IconesProprios hud={hud} aoEnviar={aoEnviarIcone} aoTirar={aoTirarIcone} />
  if (foco === 'hudFundo' && hud.fundo.tipo === 'imagem' && !hud.fundoCss) return <FundoProprio hud={hud} />
  if (foco === 'estiloTela')
    return (
      <div className="flex flex-col gap-4">
        <Abas abas={[{ id: 'tela' as const, rotulo: 'Tela' }, { id: 'icones' as const, rotulo: 'Ícones' }]} atual={vista} aoMudar={setVista} className="mx-auto" />
        {vista === 'tela' ? <AmostraHud amostra={amostra} /> : <TodosOsIcones />}
      </div>
    )
  if (foco === 'hudIcones') return <TodosOsIcones />
  if (foco.startsWith('hud')) return <AmostraHud amostra={amostra} />
  if (foco === 'cartao' || foco === 'animados')
    return (
      <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
        <CartaoPokemon p={foco === 'animados' ? { ...amostra, hpAtual: amostra.hpAtual || amostra.stats.hp, shiny: false, adorno: undefined } : amostra} animado={foco === 'animados'} />
      </div>
    )
  if (foco === 'giro')
    return (
      <div className="flex justify-center py-4">
        <Modelo3D tipo="insignia" id="rainbow_badge" tamanho={260}>
          <Insignia id="rainbow_badge" tamanho={260} />
        </Modelo3D>
      </div>
    )
  if (foco === 'placar' && batalha)
    return (
      // Inteiro dentro da prévia: limitado pela largura ou pela altura dela (os placares têm no mínimo 1,43 de largura por
      // 1 de altura), descontadas as bolinhas de cor.
      <div className="h-full flex flex-col items-center justify-center gap-3 lg:[container-type:size]">
        <div className="w-full" style={{ maxWidth: `max(280px, calc((100cqh - ${config.estiloPartida === 'johto' ? 60 : 8}px) * 1.43))` }}>
          <Confronto batalha={batalha.batalha} passo={batalha.passo} fim={false} />
        </div>
        {config.estiloPartida === 'johto' && <CoresDoPlacar />}
      </div>
    )
  if (foco === 'jogo' || foco === 'dev')
    return (
      <div className={`flex flex-col gap-4 ${foco === 'dev' ? 'items-start' : 'items-center'}`}>
        <div className="flex items-center gap-3">
          <Avatar src={s.jogador.avatar} tamanho={56} />
          <div>
            <div className="font-black text-forte">{s.jogador.nome}</div>
            <div className="text-xs text-slate-400">
              Semana {s.semana} • {formatarData(s.data)} • Rank #{s.jogador.rank}
            </div>
          </div>
        </div>
        {foco === 'dev' && <DarPokemon />}
      </div>
    )
  // Fundo do jogo: o tema já vale para a tela toda; a prévia mostra um painel e um cartão nele.
  return (
    <div className="flex flex-col gap-3">
      <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
        <CartaoPokemon p={amostra} />
      </div>
      <div className="flex justify-center gap-2">
        <Botao variante="sucesso">Jogar partida</Botao>
        <Botao>Voltar</Botao>
      </div>
    </div>
  )
}

/** Cor de fundo do placar da Liga Johto, em bolinhas numa linha (o nome aparece ao passar o mouse). */
function CoresDoPlacar() {
  const { fundoPartida, definirFundoPartida } = useConfig()
  const livre = fundoPartida !== '' && !FUNDOS_PARTIDA.some((f) => f.cor === fundoPartida)
  const anel = (ativo: boolean) => (ativo ? 'ring-2 ring-rose-500 ring-offset-2 ring-offset-slate-900' : 'hover:scale-110')
  return (
    <div className="flex justify-center items-center gap-2.5">
      {FUNDOS_PARTIDA.map((f) => (
        <button
          key={f.rotulo}
          type="button"
          title={f.rotulo}
          onClick={() => definirFundoPartida(f.cor)}
          className={`w-8 h-8 rounded-full border border-slate-600 transition ${anel(fundoPartida === f.cor)}`}
          style={{ background: f.cor || '#33353b' }}
        />
      ))}
      <label title="Outra cor" className={`relative w-8 h-8 rounded-full border border-slate-600 overflow-hidden cursor-pointer transition ${anel(livre)}`} style={{ background: livre ? fundoPartida : 'conic-gradient(#f43f5e, #f59e0b, #22c55e, #3b82f6, #a855f7, #f43f5e)' }}>
        <input type="color" value={fundoPartida || '#3b3550'} onChange={(e) => definirFundoPartida(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
      </label>
    </div>
  )
}

/** Um pedaço do jogo com o HUD em uso: cabeçalho, menu, abas, um painel com o cartão do Pokémon e os botões. */
function AmostraHud({ amostra }: { amostra: ReturnType<typeof usePokemonDeAmostra> }) {
  const [aba, setAba] = useState<'a' | 'b'>('a')
  return (
    <div className="fundo-do-hud rounded-2xl overflow-hidden border border-slate-800">
      <div className="painel border-x-0 border-t-0 px-3 py-2 flex items-center justify-between" style={{ borderWidth: '0 0 var(--borda-barra, 1px) 0', borderRadius: 0, boxShadow: 'none' }}>
        <span className="font-black text-forte">Rodrigo</span>
        <Botao variante="sucesso">Jogar partida</Botao>
      </div>
      <div className="flex">
        <div className="w-36 shrink-0 painel p-2 flex flex-col gap-1" style={{ borderWidth: '0 var(--borda-barra, 1px) 0 0', borderRadius: 0, boxShadow: 'none' }}>
          {['Home', 'Pokémons', 'Loja'].map((m, i) => (
            <div key={m} className={`menu-item relative px-3 py-2 rounded-xl text-xs font-bold ${i === 0 ? 'menu-ativo bg-gradient-to-r from-rose-500/45 via-rose-500/15 to-transparent text-forte' : 'text-slate-300'}`}>
              {i === 0 && <span className="menu-marca absolute left-0 inset-y-1.5 w-1 rounded-full bg-rose-400" />}
              {m}
            </div>
          ))}
        </div>
        <div className="flex-1 min-w-0 p-3 flex flex-col gap-3">
          <h2 className="titulo-tela text-lg font-black text-forte">Home</h2>
          <Abas abas={[{ id: 'a' as const, rotulo: 'Equipe' }, { id: 'b' as const, rotulo: 'Elenco' }]} atual={aba} aoMudar={setAba} />
          <Painel titulo="Sua equipe">
            <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
              <CartaoPokemon p={amostra} />
            </div>
            <div className="flex gap-2 mt-3">
              <Botao variante="primario">Confirmar</Botao>
              <Botao>Voltar</Botao>
            </div>
          </Painel>
        </div>
      </div>
    </div>
  )
}

const LINHAS_AMOSTRA = ['Rodrigo escolhe Pikachu!', 'Lance escolhe Dragonite!', 'Pikachu usou Thunderbolt! (−48 HP)', 'Dragonite usou Outrage! (−61 HP)', 'Pikachu usou Iron Tail! É super efetivo!', 'Dragonite foi nocauteado!']

/** Narração de amostra que vai aparecendo na velocidade escolhida e recomeça; com `parar`, espera no nocaute. */
function NarracaoDeAmostra({ ms, parar = false }: { ms: number; parar?: boolean }) {
  const [n, setN] = useState(1)
  const parada = parar && n >= LINHAS_AMOSTRA.length
  useEffect(() => {
    if (parada) return
    const id = setInterval(() => setN((x) => (x >= LINHAS_AMOSTRA.length + 2 ? 1 : x + 1)), ms)
    return () => clearInterval(id)
  }, [ms, parada])
  return (
    <div className="h-48 flex flex-col gap-1 text-sm">
      {LINHAS_AMOSTRA.slice(0, n).map((l) => (
        <p key={l} className="text-slate-300">
          {l}
        </p>
      ))}
      {parada && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <SeletorPostura atual="equilibrada" aoMudar={() => undefined} />
          <Botao variante="sucesso" onClick={() => setN(1)}>CONTINUAR ▶</Botao>
        </div>
      )}
    </div>
  )
}
