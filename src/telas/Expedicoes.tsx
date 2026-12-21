import { useState } from 'react'
import { especie, especiesDaRegiao } from '../data/especies'
import { ITENS, type ItemId } from '../data/itens'
import { ginasioDaCidade, ligaDaRegiao, type GinasioOficial, type Liga } from '../data/ligas'
import { REGIOES } from '../data/regioes'
import { chanceDeCaptura, lancarPokebola, partirEmExpedicao, titulares } from '../game/acoes'
import { ginasioAtivo } from '../game/ginasio'
import {
  DIAS_EXPEDICAO, desafiarElite, desafiarLider, destinosDaRegiao, eliteLiberada, forcaDaEquipe, infoElite, infoLider,
  insigniasNaRegiao, usarCentroPokemon, viajarPara,
} from '../game/liga'
import { formatarData } from '../game/util'
import { useEstado } from '../store/jogo'
import { Avatar, Botao, Insignia, Modal, Painel, Sprite, TipoTag, TituloTela, Vazio } from '../ui/componentes'
import { ItemIcone } from '../ui/itens'
import { useAcao } from '../ui/useAcao'
import { useIdTreinador } from '../ui/idTreinador'

const mapaDa = (regiao: string) => `${import.meta.env.BASE_URL}mapas/${regiao.toLowerCase()}.webp`
const POKEBOLAS = ITENS.filter((i) => i.categoria === 'pokebolas')

export default function Expedicoes() {
  const s = useEstado()
  return s.expedicao ? <EmExpedicao /> : <EscolherRegiao />
}

function EscolherRegiao() {
  const s = useEstado()
  const acao = useAcao()
  const [regiao, setRegiao] = useState<string | null>(null)
  const bolas = POKEBOLAS.reduce((t, b) => t + (s.mochila[b.id] ?? 0), 0)
  const bloqueio = s.adversarioSemanaId ? 'Jogue a partida oficial da semana antes de partir.' : null

  return (
    <>
      <TituloTela
        titulo="Expedições"
        subtitulo="Escolha uma região para passar a semana explorando e capturar Pokémon selvagens."
      />
      {bloqueio && <p className="text-xs text-amber-300 font-bold mb-3">⚠️ {bloqueio}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {REGIOES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegiao(r)}
            className="group relative overflow-hidden rounded-2xl border border-slate-800 hover:border-emerald-500/60 transition text-left"
          >
            <img src={mapaDa(r)} alt={`Mapa de ${r}`} className="w-full aspect-[16/10] object-cover group-hover:scale-105 transition duration-300" />
            <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/85 to-transparent flex items-end justify-between gap-2">
              <div>
                <div className="font-black text-white text-lg leading-tight drop-shadow">{r}</div>
                <div className="text-[11px] text-slate-200">{especiesDaRegiao(r).length} espécies nativas</div>
              </div>
              {ligaDaRegiao(r) && (
                <div className="text-[11px] font-extrabold text-amber-200 drop-shadow">
                  🎖️ {insigniasNaRegiao(s, r)}/8{s.hallDaFama.some((h) => h.regiao === r) && ' • 🏆'}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      {regiao && (
        <Modal titulo={`Expedição em ${regiao}`} aoFechar={() => setRegiao(null)} largura="max-w-3xl">
          <div className="space-y-3">
            <img src={mapaDa(regiao)} alt={`Mapa de ${regiao}`} className="w-full max-h-[55vh] object-contain rounded-xl bg-slate-950" />
            <ul className="text-xs text-slate-300 space-y-1 list-disc pl-5">
              <li>Você passa a semana fora e volta quando ela virar (botão CONTINUAR).</li>
              <li>
                São {DIAS_EXPEDICAO} dias de viagem: cada dia você visita uma cidade, com Centro Pokémon de graça.
                {ligaDaRegiao(regiao)
                  ? ` Nas cidades com ginásio, peça batalha ao líder pela insígnia; com as 8, a ${ligaDaRegiao(regiao)!.nomeElite} de ${regiao} aceita o seu desafio.`
                  : ` ${regiao} não tem ginásios oficiais.`}
              </li>
              <li>Aparecem Pokémon selvagens nativos de {regiao} para capturar com as Pokébolas da mochila (você tem {bolas}).</li>
              {ginasioAtivo(s.ginasio) && <li>Com você fora, não chegam desafiantes ao ginásio e os da fila esperam a sua volta.</li>}
            </ul>
            {bolas === 0 && <p className="text-xs text-amber-300 font-bold">Você não tem Pokébolas: compre na Loja antes de partir para conseguir capturar.</p>}
            {bloqueio && <p className="text-xs text-rose-400 font-bold">{bloqueio}</p>}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Botao onClick={() => setRegiao(null)}>Cancelar</Botao>
              <Botao
                variante="sucesso"
                disabled={bloqueio !== null}
                onClick={() => {
                  acao((e) => partirEmExpedicao(e, regiao))
                  setRegiao(null)
                }}
              >
                🧭 Partir para {regiao}
              </Botao>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

const STATUS_ENCONTRO = {
  capturado: { texto: '✓ Capturado', classe: 'text-emerald-400' },
  fugiu: { texto: 'Fugiu', classe: 'text-slate-500' },
}

function EmExpedicao() {
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const capturados = exp.encontros.filter((e) => e.status === 'capturado').length

  return (
    <>
      <TituloTela titulo={`Expedição em ${exp.regiao}`} subtitulo="Você está fora nesta semana. Use CONTINUAR para voltar para casa." />
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 mb-4">
        <img src={mapaDa(exp.regiao)} alt={`Mapa de ${exp.regiao}`} className="w-full h-40 sm:h-52 object-cover" />
        <div className="absolute inset-x-0 bottom-0 px-4 py-2 bg-gradient-to-t from-black/85 to-transparent flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="font-black text-white text-xl drop-shadow">🧭 {exp.regiao}</div>
            <div className="text-xs font-bold text-slate-100 drop-shadow">
              Dia {exp.dia}/{DIAS_EXPEDICAO} • 📍 {exp.cidade ?? 'escolha a primeira cidade'}
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-100">
            {POKEBOLAS.map((b) => (
              <span key={b.id} className="flex items-center gap-1" title={b.nome}>
                <ItemIcone item={b} tamanho={22} /> ×{s.mochila[b.id] ?? 0}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-4 mb-4">
        <Viagem />
        <Painel titulo={exp.cidade ? `📍 ${exp.cidade}` : '📍 A caminho'}>
          <LocalAtual />
        </Painel>
      </div>

      <Painel titulo={`Pokémon selvagens (${capturados} capturado${capturados === 1 ? '' : 's'})`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {exp.encontros.map((e, i) => {
            const esp = especie(e.dex)
            return (
              <div
                key={i}
                className={`p-3 rounded-xl border flex items-center gap-3 ${
                  e.status === 'capturado' ? 'bg-emerald-950/30 border-emerald-700/50' : e.status === 'fugiu' ? 'bg-slate-950/40 border-slate-800 opacity-50' : 'bg-slate-900 border-slate-800'
                }`}
              >
                <Sprite dex={e.dex} shiny={e.shiny} tamanho={64} className={e.status === 'fugiu' ? 'grayscale' : ''} />
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold text-forte">
                    {e.shiny && <span title="Shiny">✨ </span>}
                    {esp.nome} <span className="text-amber-300 text-xs">Nv. {e.nivel}</span>
                  </div>
                  <div className="flex gap-1 mt-1">
                    {esp.tipos.map((t) => <TipoTag key={t} tipo={t} />)}
                  </div>
                </div>
                {e.status === 'livre' ? (
                  <div className="flex flex-col gap-1">
                    {POKEBOLAS.map((b) => (
                      <Botao
                        key={b.id}
                        className="flex items-center gap-1.5 py-1"
                        disabled={(s.mochila[b.id] ?? 0) <= 0}
                        onClick={() => acao((x) => lancarPokebola(x, i, b.id as ItemId))}
                        title={b.descricao}
                      >
                        <ItemIcone item={b} tamanho={18} /> {b.nome}
                        {b.efeito.tipo === 'captura' && <span className="ml-auto pl-2 text-[10px] font-black text-emerald-300">{Math.round(chanceDeCaptura(b.efeito.chance, e.nivel) * 100)}%</span>}
                      </Botao>
                    ))}
                  </div>
                ) : (
                  <span className={`text-xs font-bold ${STATUS_ENCONTRO[e.status].classe}`}>{STATUS_ENCONTRO[e.status].texto}</span>
                )}
              </div>
            )
          })}
        </div>
      </Painel>
    </>
  )
}

// ---------- Viagem pelas cidades ----------

function Viagem() {
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const liga = ligaDaRegiao(exp.regiao)
  const restantes = DIAS_EXPEDICAO - exp.dia

  return (
    <Painel titulo={`Viajar • uma cidade por dia (${restantes} dia${restantes === 1 ? '' : 's'} restante${restantes === 1 ? '' : 's'})`}>
      {restantes <= 0 && <p className="text-xs text-amber-300 font-bold mb-2">Os dias da expedição acabaram. Use CONTINUAR para voltar para casa.</p>}
      {!liga && <p className="text-xs text-slate-400 mb-2">{exp.regiao} não tem ginásios oficiais: as cidades servem para descansar no Centro Pokémon.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {destinosDaRegiao(exp.regiao).map((destino) => {
          const g = ginasioDaCidade(exp.regiao, destino)
          const sede = liga?.sede === destino
          const aqui = exp.cidade === destino
          const fechada = sede && !eliteLiberada(s, liga!)
          return (
            <button
              key={destino}
              type="button"
              disabled={aqui || restantes <= 0 || fechada}
              onClick={() => acao((e) => viajarPara(e, destino))}
              title={fechada ? `A ${liga!.nomeElite} só recebe quem tem as 8 insígnias de ${exp.regiao}.` : aqui ? 'Você está aqui' : `Viajar para ${destino} (gasta 1 dia)`}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left text-xs font-bold transition disabled:cursor-not-allowed ${
                aqui
                  ? 'bg-emerald-600/25 border-emerald-500/50 text-forte'
                  : sede
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-200 hover:bg-amber-500/20 disabled:opacity-40'
                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800 disabled:opacity-40'
              }`}
            >
              <span className="flex-1 truncate">{sede ? `🏆 ${destino}` : destino}</span>
              {g && (
                <span className={s.insignias.some((i) => i.id === g.insignia.id) ? '' : 'opacity-30 grayscale'}>
                  <Insignia id={g.insignia.id} tamanho={18} titulo={`${g.insignia.nome} (${g.lider})`} />
                </span>
              )}
              {aqui && <span>📍</span>}
            </button>
          )
        })}
      </div>
    </Painel>
  )
}

function LocalAtual() {
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  if (!exp.cidade) return <Vazio>Escolha ao lado a primeira cidade da viagem.</Vazio>
  const liga = ligaDaRegiao(exp.regiao)
  const g = ginasioDaCidade(exp.regiao, exp.cidade)
  const equipe = titulares(s)
  const hp = equipe.reduce((t, p) => t + p.hpAtual, 0)
  const hpMax = equipe.reduce((t, p) => t + p.stats.hp, 0)
  const noDesafio = exp.elite !== null && exp.elite > 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
        <span className="text-2xl">🏥</span>
        <div className="flex-1 min-w-40">
          <div className="font-extrabold text-forte text-sm">Centro Pokémon</div>
          <div className="text-[11px] text-slate-400">
            HP da equipe: {Math.round((hp / Math.max(1, hpMax)) * 100)}%{noDesafio && ' • fechado durante o desafio da liga'}
          </div>
        </div>
        <Botao disabled={noDesafio || hp === hpMax} onClick={() => acao(usarCentroPokemon)}>
          Recuperar equipe
        </Botao>
      </div>
      {liga && exp.cidade === liga.sede ? (
        <DesafioElite liga={liga} />
      ) : g ? (
        <DesafioGinasio g={g} />
      ) : (
        <p className="text-xs text-slate-400">{exp.cidade} não tem ginásio oficial.</p>
      )}
    </div>
  )
}

function DesafioGinasio({ g }: { g: GinasioOficial }) {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const info = infoLider(s, g)
  const conquista = s.insignias.find((i) => i.id === g.insignia.id)

  return (
    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center gap-3">
      <Insignia id={g.insignia.id} tamanho={56} titulo={g.insignia.nome} />
      <Avatar src={info.avatar} tamanho={56} treinador={idTreinador(g.lider)} />
      <div className="flex-1 min-w-44">
        <div className="font-extrabold text-forte">{g.lider}</div>
        <div className="text-[11px] text-slate-400">Líder do ginásio • {g.insignia.nome}</div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-300">
          {g.insignia.tipo && <TipoTag tipo={g.insignia.tipo} />}
          {!conquista && (
            <span>
              {info.tamanho} Pokémon perto do nível {info.nivel} • sua força: {forcaDaEquipe(s, info.tamanho)}
            </span>
          )}
        </div>
      </div>
      {conquista ? (
        <span className="text-xs font-bold text-emerald-400">✓ Conquistada em {formatarData(conquista.data)}</span>
      ) : (
        <Botao
          variante="primario"
          disabled={exp.batalhou}
          title={exp.batalhou ? 'Você já batalhou hoje: viaje e volte em outro dia' : 'O líder pode recusar se a sua equipe for fraca demais'}
          onClick={() => acao(desafiarLider)}
        >
          ⚔️ Pedir batalha
        </Botao>
      )}
    </div>
  )
}

function DesafioElite({ liga }: { liga: Liga }) {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const vencidos = exp.elite ?? 0
  const encerrado = exp.elite === null

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-300">
        {liga.nomeElite} de {liga.regiao}: quatro batalhas seguidas, sem Centro Pokémon entre elas (use itens da Mochila). Perder encerra o desafio do dia.
      </p>
      {liga.elite.map((nome, i) => {
        const info = infoElite(s, liga, i)
        const venceu = !encerrado && i < vencidos
        const proximo = !encerrado && i === vencidos
        return (
          <div
            key={nome}
            className={`p-2.5 rounded-xl border flex items-center gap-3 ${
              venceu ? 'bg-emerald-950/30 border-emerald-700/50' : proximo ? 'bg-amber-500/10 border-amber-500/40' : 'bg-slate-950/60 border-slate-800 opacity-70'
            }`}
          >
            <span className="w-5 text-center font-black text-slate-400">{i + 1}</span>
            <Avatar src={info.avatar} tamanho={40} treinador={idTreinador(nome)} />
            <div className="flex-1 min-w-0">
              <div className="font-extrabold text-forte text-sm">{nome}</div>
              <div className="text-[11px] text-slate-400">
                {info.titulo} • 6 Pokémon perto do nível {info.nivel}
              </div>
            </div>
            {venceu && <span className="text-xs font-bold text-emerald-400">✓ Vencido</span>}
            {proximo && (
              <Botao variante="primario" onClick={() => acao(desafiarElite)}>
                ⚔️ Enfrentar
              </Botao>
            )}
          </div>
        )
      })}
      {encerrado && (
        <p className="text-xs text-amber-300 font-bold">O desafio de hoje terminou. Para tentar de novo, viaje e volte à {liga.sede} em outro dia.</p>
      )}
    </div>
  )
}
