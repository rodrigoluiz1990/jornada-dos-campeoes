import { useState } from 'react'
import { createPortal } from 'react-dom'
import { especie, especiesDaRegiao } from '../data/especies'
import { ITENS, itensDaLojaDaCidade, type ItemId } from '../data/itens'
import { ginasioDaCidade, ligaDaRegiao, type GinasioOficial, type Liga } from '../data/ligas'
import { REGIOES } from '../data/regioes'
import {
  adversarioDaSemana, avancarSemana, batalharSelvagem, cancelarExpedicao, comprarItem, chanceDeCaptura, encerrarExpedicao,
  especiesDaCidade, lancarPokebola, titulares,
} from '../game/acoes'
import { ginasioAtivo } from '../game/ginasio'
import {
  DIAS_EXPEDICAO, NOMES_DIAS, agendarExpedicao, desafiarElite, desafiarLider, destinosDaRegiao, eliteLiberada, equipeDoTreinador, escolherCidade, forcaDaEquipe, infoElite, infoLider,
  insigniasNaRegiao, motivoDestino, tirarDoTrajeto, usarCentroPokemon, viajarPara,
} from '../game/liga'
import { emCasa } from '../game/npc'
import { formatarData, formatarDinheiro, somarDias } from '../game/util'
import { useUi } from '../store/ui'
import Calendario from './Calendario'
import Elenco from './Elenco'
import Mochila from './Mochila'
import { useEstado, useJogo } from '../store/jogo'
import IconePintado from '../ui/IconePintado'
import { Avatar, Botao, Insignia, Modal, Painel, Sprite, TipoTag, TituloTela, Vazio } from '../ui/componentes'
import CartaoPokemon, { useGradeCartoes } from '../ui/CartaoPokemon'
import FichaInicial from '../ui/FichaInicial'
import FichaPokemon from '../ui/FichaPokemon'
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
  const agendada = s.expedicaoAgendada

  return (
    <>
      <TituloTela titulo="Expedições" />
      {agendada && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-center gap-3">
          <span className="text-2xl">🧭</span>
          <div className="flex-1 min-w-40 text-sm">
            <b className="text-forte">Expedição em {agendada}</b>
            <span className="text-slate-300"> marcada para a semana {s.semana + 1} ({formatarData(somarDias(s.data, 7))}).</span>
            {(s.trajetoAgendado ?? []).length > 0 && (
              <div className="text-[11px] text-slate-400 mt-0.5">
                {(s.trajetoAgendado ?? []).map((c, i) => `${NOMES_DIAS[i + 1]}: ${c}`).join(' • ')}
              </div>
            )}
          </div>
          <Botao onClick={() => setRegiao(agendada)}>Editar roteiro</Botao>
          <Botao variante="perigo" onClick={() => acao(cancelarExpedicao)}>
            Cancelar
          </Botao>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {REGIOES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegiao(r)}
            className={`group relative overflow-hidden rounded-2xl border transition text-left ${agendada === r ? 'border-emerald-500' : 'border-slate-800 hover:border-emerald-500/60'}`}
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
        <Modal titulo={`Expedição em ${regiao}`} aoFechar={() => setRegiao(null)} largura="max-w-5xl">
          <div className="space-y-3">
            <img src={mapaDa(regiao)} alt={`Mapa de ${regiao}`} className="w-full max-h-[34vh] object-contain rounded-xl bg-slate-950" />
            <ul className="text-xs text-slate-300 space-y-1 list-disc pl-5">
              <li>A expedição é marcada para a semana {s.semana + 1} e começa quando a semana virar (o domingo fica para a partida oficial); você volta na virada seguinte.</li>
              <li>
                São até {DIAS_EXPEDICAO} dias de viagem, de segunda a sábado, uma cidade por dia (a mesma cidade pode voltar em outro dia). Cada uma tem Centro Pokémon
                (uma vez por dia: depois dele, o dia acaba) e os seus próprios Pokémon selvagens.
                {ligaDaRegiao(regiao)
                  ? ` Nas cidades com ginásio, peça batalha ao líder pela insígnia; com as 8, a ${ligaDaRegiao(regiao)!.nomeElite} de ${regiao} aceita o seu desafio.`
                  : ` ${regiao} não tem ginásios oficiais.`}
              </li>
              <li>Os selvagens podem ser enfrentados (um pouco de EXP) ou capturados com as Pokébolas da mochila (você tem {bolas}).</li>
              {(s.ovos ?? []).length > 0 && <li>Cada cidade visitada também ajuda os seus ovos a chocar.</li>}
              {ginasioAtivo(s.ginasio) && <li>Com você fora, não chegam desafiantes ao ginásio e as defesas daquela semana passam para a seguinte.</li>}
            </ul>
            {bolas === 0 && <p className="text-xs text-amber-300 font-bold">Você não tem Pokébolas: compre na Loja antes de partir para conseguir capturar.</p>}
            <MontarRoteiro
              key={regiao}
              regiao={regiao}
              inicial={agendada === regiao ? (s.trajetoAgendado ?? []) : []}
              aoMarcar={(roteiro) => {
                acao((e) => agendarExpedicao(e, regiao, roteiro))
                setRegiao(null)
              }}
              aoVoltar={() => setRegiao(null)}
            />
          </div>
        </Modal>
      )}
    </>
  )
}

/**
 * Roteiro da expedição marcada: tocar numa cidade põe ela no próximo dia livre (segunda a sábado, a mesma cidade pode
 * repetir); o ✕ tira o dia e os seguintes sobem.
 */
function MontarRoteiro({ regiao, inicial, aoMarcar, aoVoltar }: { regiao: string; inicial: string[]; aoMarcar: (roteiro: string[]) => void; aoVoltar: () => void }) {
  const s = useEstado()
  const [roteiro, setRoteiro] = useState<string[]>(inicial)
  const liga = ligaDaRegiao(regiao)
  const cheio = roteiro.length >= DIAS_EXPEDICAO
  const inicioSemana = somarDias(s.data, 7)
  const mesmoRoteiro = s.expedicaoAgendada === regiao && roteiro.join('|') === inicial.join('|')

  return (
    <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-3 pt-2 border-t border-slate-800">
      <div>
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Cidades (toque para pôr no próximo dia)</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {destinosDaRegiao(regiao).map((destino) => {
            const g = ginasioDaCidade(regiao, destino)
            const sede = liga?.sede === destino
            const motivo = motivoDestino(s, regiao, destino)
            const vezes = roteiro.filter((c) => c === destino).length
            return (
              <button
                key={destino}
                type="button"
                disabled={cheio || motivo !== null}
                title={motivo ?? (cheio ? 'Todos os dias já têm cidade' : `Pôr ${destino} na ${NOMES_DIAS[roteiro.length + 1]}`)}
                onClick={() => setRoteiro([...roteiro, destino])}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-left text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                  vezes ? 'bg-sky-500/15 border-sky-500/40 text-sky-200' : sede ? 'bg-amber-500/10 border-amber-500/40 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-200'
                } enabled:cursor-pointer enabled:hover:border-emerald-500/60`}
              >
                <span className="flex-1 truncate">{sede ? `🏆 ${destino}` : destino}</span>
                {g && (
                  <span className={s.insignias.some((i) => i.id === g.insignia.id) ? '' : 'opacity-30 grayscale'}>
                    <Insignia id={g.insignia.id} tamanho={16} titulo={`${g.insignia.nome} (${g.lider})`} />
                  </span>
                )}
                {vezes > 0 && <span className="px-1 rounded bg-sky-500 text-[10px] text-white">×{vezes}</span>}
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Roteiro da semana {s.semana + 1}</div>
        <ol className="space-y-1">
          {Array.from({ length: DIAS_EXPEDICAO }, (_, i) => {
            const cidade = roteiro[i]
            return (
              <li key={i} className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border text-xs ${cidade ? 'bg-slate-900 border-slate-700' : 'border-dashed border-slate-800'}`}>
                <span className="w-16 shrink-0 font-black text-slate-400">
                  {NOMES_DIAS[i + 1]} {formatarData(somarDias(inicioSemana, i + 1)).slice(0, 5)}
                </span>
                <span className={`flex-1 truncate font-bold ${cidade ? 'text-forte' : 'text-slate-600'}`}>{cidade ?? (i === roteiro.length ? 'toque numa cidade' : '—')}</span>
                {cidade && (
                  <button type="button" onClick={() => setRoteiro(roteiro.filter((_, k) => k !== i))} className="cursor-pointer text-slate-400 hover:text-rose-400" title="Tirar este dia">
                    ✕
                  </button>
                )}
              </li>
            )
          })}
        </ol>
        <div className="flex justify-end gap-2 mt-3">
          <Botao onClick={aoVoltar}>Voltar</Botao>
          <Botao variante="sucesso" disabled={roteiro.length === 0 || mesmoRoteiro} onClick={() => aoMarcar(roteiro)}>
            📅 {s.expedicaoAgendada === regiao ? 'Salvar roteiro' : `Marcar para a semana ${s.semana + 1}`}
          </Botao>
        </div>
      </div>
    </div>
  )
}

/** Botão do Centro Pokémon: uma vez por dia, e depois dele o dia acaba (pede confirmação). */
function BotaoCentro({ rotulo, className }: { rotulo: string; className?: string }) {
  const s = useEstado()
  const acao = useAcao()
  const [confirmar, setConfirmar] = useState(false)
  const exp = s.expedicao!
  const noDesafio = exp.elite !== null && exp.elite > 0
  const hpCheio = titulares(s).every((p) => p.hpAtual >= p.stats.hp)
  const motivo = !exp.cidade
    ? 'Chegue a uma cidade para usar o Centro Pokémon'
    : exp.diaEncerrado
      ? 'Já usado hoje: o dia acabou'
      : noDesafio
        ? 'Fechado durante o desafio da liga'
        : hpCheio
          ? 'A equipe já está com o HP cheio'
          : null
  return (
    <>
      <Botao className={className} disabled={motivo !== null} title={motivo ?? 'Recupera o HP da equipe, de graça; depois dele o dia acaba'} onClick={() => setConfirmar(true)}>
        {rotulo}
      </Botao>
      {confirmar &&
        createPortal(
          <Modal titulo="🏥 Centro Pokémon" aoFechar={() => setConfirmar(false)} largura="max-w-md">
            <p className="text-sm text-slate-300">
              A Enfermeira Joy recupera toda a equipe, mas a equipe descansa e o dia acaba: sem batalhas nem capturas até seguir viagem
              {exp.dia < DIAS_EXPEDICAO ? ` (${NOMES_DIAS[exp.dia + 1]})` : ''}.
            </p>
            <div className="flex justify-end gap-2 mt-4">
              <Botao onClick={() => setConfirmar(false)}>Agora não</Botao>
              <Botao
                variante="sucesso"
                onClick={() => {
                  acao(usarCentroPokemon)
                  setConfirmar(false)
                }}
              >
                Recuperar e encerrar o dia
              </Botao>
            </div>
          </Modal>,
          document.body,
        )}
    </>
  )
}

/** Os Pokémon que foram na expedição (os titulares), no cartão da pré-partida; o toque abre a ficha. */
function EquipeDaExpedicao() {
  const s = useEstado()
  const [aberto, setAberto] = useState<string | null>(null)
  const equipe = titulares(s)
  const grade = useGradeCartoes()
  return (
    <Painel titulo={`Equipe da expedição (${equipe.length})`}>
      <div className={grade}>
        {equipe.map((p) => (
          <button
            key={p.uid}
            type="button"
            onClick={() => setAberto(p.uid)}
            className="cursor-pointer w-full text-left p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 transition"
          >
            <CartaoPokemon p={p} equipavel />
          </button>
        ))}
      </div>
      {aberto && createPortal(<FichaPokemon uid={aberto} aoFechar={() => setAberto(null)} />, document.body)}
    </Painel>
  )
}

const STATUS_ENCONTRO = {
  capturado: { texto: '✓ Capturado', classe: 'text-emerald-400' },
  derrotado: { texto: 'Derrotado', classe: 'text-sky-400' },
  fugiu: { texto: 'Fugiu', classe: 'text-slate-500' },
}

function EmExpedicao() {
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const [cidadeAberta, setCidadeAberta] = useState<string | null>(null)
  const [capturando, setCapturando] = useState<number | null>(null)
  const [fichaSelvagem, setFichaSelvagem] = useState<number | null>(null)
  const restantes = DIAS_EXPEDICAO - exp.dia
  const trajeto = exp.trajeto ?? []
  const liga = ligaDaRegiao(exp.regiao)
  const bloqueio = s.adversarioSemanaId
    ? 'Jogue a partida oficial de domingo antes de viajar (botão Partida oficial, em cima).'
    : restantes <= 0
      ? 'Os dias da expedição acabaram (ela vai até sábado). Use CONTINUAR, em cima, para voltar para casa.'
      : null
  const proximoDia = exp.dia + 1

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 mb-4">
        <img src={mapaDa(exp.regiao)} alt={`Mapa de ${exp.regiao}`} className="w-full h-40 sm:h-52 object-cover" />
        <div className="absolute inset-x-0 bottom-0 px-4 py-2 bg-gradient-to-t from-black/85 to-transparent flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="font-black text-white text-xl drop-shadow">🧭 {exp.regiao}</div>
            <div className="text-xs font-bold text-slate-100 drop-shadow">
              {exp.dia > 0 ? `${NOMES_DIAS[exp.dia]}, dia ${exp.dia}/${DIAS_EXPEDICAO}` : `Domingo, antes de partir`} • 📍 {exp.cidade ?? 'ainda na estrada'}
              {(s.ovos ?? []).length > 0 && ` • 🥚 ${(s.ovos ?? []).length}`}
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
      {bloqueio && <p className="text-xs text-amber-300 font-bold mb-3">⚠️ {bloqueio}</p>}
      {exp.diaEncerrado && !bloqueio && (
        <p className="text-xs text-sky-300 font-bold mb-3">🌙 A equipe descansou no Centro Pokémon e o dia acabou: siga viagem para continuar.</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-[1fr_1.3fr_1.2fr] gap-4 mb-4">
        <div className="space-y-4">
          <Painel titulo="Cidades">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {destinosDaRegiao(exp.regiao).map((destino) => {
                const g = ginasioDaCidade(exp.regiao, destino)
                const sede = liga?.sede === destino
                const aqui = exp.cidade === destino
                const ordem = trajeto.indexOf(destino)
                return (
                  <button
                    key={destino}
                    type="button"
                    onClick={() => setCidadeAberta(destino)}
                    className={`cursor-pointer flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left text-xs font-bold transition ${
                      aqui
                        ? 'bg-emerald-600/25 border-emerald-500/50 text-forte'
                        : ordem >= 0
                          ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                          : sede
                            ? 'bg-amber-500/10 border-amber-500/40 text-amber-200 hover:bg-amber-500/20'
                            : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {ordem >= 0 && <span className="w-4 h-4 grid place-items-center rounded-full bg-sky-500 text-[10px] text-white">{ordem + 1}</span>}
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

          <Painel titulo={`Trajeto (${trajeto.length})`}>
            {trajeto.length === 0 ? (
              <Vazio>{restantes > 0 ? 'Toque numa cidade e escolha para pôr no próximo dia.' : 'Sem mais dias de viagem.'}</Vazio>
            ) : (
              <ol className="space-y-1.5">
                {trajeto.map((c, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <span className="w-20 shrink-0 text-[11px] font-black text-sky-300">
                      {NOMES_DIAS[proximoDia + i]} {formatarData(somarDias(s.data, proximoDia + i)).slice(0, 5)}
                    </span>
                    <span className="flex-1 font-bold text-forte">{c}</span>
                    <button type="button" onClick={() => acao((e) => tirarDoTrajeto(e, i))} className="cursor-pointer text-slate-400 hover:text-rose-400" title="Tirar este dia do trajeto">
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <Botao variante="sucesso" className="w-full mt-3" disabled={trajeto.length === 0 || bloqueio !== null} onClick={() => acao((e) => viajarPara(e, trajeto[0]))}>
              🚶 {trajeto.length && restantes > 0 ? `Seguir para ${trajeto[0]} (${NOMES_DIAS[proximoDia]})` : 'Seguir viagem'}
            </Botao>
          </Painel>
        </div>

        <div className="space-y-4">
          <Painel titulo={exp.cidade ? `📍 ${exp.cidade}` : '📍 A caminho'}>
            <LocalAtual />
          </Painel>
          <Painel titulo={exp.cidade ? `Pokémon selvagens em ${exp.cidade}` : 'Pokémon selvagens'}>
            {exp.encontros.length === 0 ? (
              <Vazio>{exp.cidade ? 'Nenhum Pokémon por perto.' : 'Os selvagens aparecem quando você chega a uma cidade.'}</Vazio>
            ) : (
              <div className="space-y-2">
                {exp.encontros.map((e, i) => {
                  const esp = especie(e.dex)
                  return (
                    <div
                      key={i}
                      className={`p-3 rounded-xl border flex items-center gap-3 ${
                        e.status === 'capturado' ? 'bg-emerald-950/30 border-emerald-700/50' : e.status === 'livre' ? 'bg-slate-900 border-slate-800' : 'bg-slate-950/40 border-slate-800 opacity-50'
                      }`}
                    >
                      <button type="button" onClick={() => setFichaSelvagem(i)} title={`Ver a ficha de ${esp.nome}`} className="cursor-pointer shrink-0 rounded-xl hover:bg-slate-800 transition">
                        <Sprite dex={e.dex} shiny={e.shiny} tamanho={56} className={e.status === 'fugiu' ? 'grayscale' : ''} />
                      </button>
                      <button type="button" onClick={() => setFichaSelvagem(i)} title={`Ver a ficha de ${esp.nome}`} className="cursor-pointer flex-1 min-w-0 text-left">
                        <div className="font-extrabold text-forte">
                          {e.shiny && <span title="Shiny">✨ </span>}
                          {esp.nome} <span className="text-amber-300 text-xs">Lv. {e.nivel}</span>
                        </div>
                        <div className="flex gap-1 mt-1">
                          {esp.tipos.map((t) => <TipoTag key={t} tipo={t} />)}
                        </div>
                      </button>
                      {e.status === 'livre' ? (
                        <div className="flex gap-1.5">
                          <Botao
                            variante="primario"
                            disabled={exp.diaEncerrado}
                            onClick={() => acao((x) => batalharSelvagem(x, i))}
                            title={exp.diaEncerrado ? 'O dia acabou: siga viagem' : 'Batalha até 6x1: os seus titulares com HP contra ele'}
                          >
                            ⚔️ Batalhar
                          </Botao>
                          <Botao variante="sucesso" disabled={exp.diaEncerrado} title={exp.diaEncerrado ? 'O dia acabou: siga viagem' : undefined} onClick={() => setCapturando(i)}>
                            🔴 Capturar
                          </Botao>
                        </div>
                      ) : (
                        <span className={`text-xs font-bold ${STATUS_ENCONTRO[e.status].classe}`}>{STATUS_ENCONTRO[e.status].texto}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </Painel>
        </div>

        <div className="lg:col-span-2 2xl:col-span-1">
          <EquipeDaExpedicao />
        </div>
      </div>

      {fichaSelvagem !== null && exp.encontros[fichaSelvagem] && (
        <FichaInicial dex={exp.encontros[fichaSelvagem].dex} nivel={exp.encontros[fichaSelvagem].nivel} aoFechar={() => setFichaSelvagem(null)} />
      )}
      {cidadeAberta && <ModalCidade cidade={cidadeAberta} aoFechar={() => setCidadeAberta(null)} />}
      {capturando !== null && exp.encontros[capturando] && <ModalCaptura indice={capturando} aoFechar={() => setCapturando(null)} />}
    </>
  )
}

/** O que dá para fazer na cidade (Centro Pokémon, ginásio ou Elite 4) e os Pokémon que vivem nela; Escolher põe no trajeto. */
function ModalCidade({ cidade, aoFechar }: { cidade: string; aoFechar: () => void }) {
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const liga = ligaDaRegiao(exp.regiao)
  const g = ginasioDaCidade(exp.regiao, cidade)
  const sede = liga?.sede === cidade
  const fechada = sede && !eliteLiberada(s, liga!)
  const vezes = (exp.trajeto ?? []).filter((c) => c === cidade).length
  const aqui = exp.cidade === cidade
  const semDias = exp.dia + (exp.trajeto ?? []).length >= DIAS_EXPEDICAO
  return (
    <Modal titulo={sede ? `🏆 ${cidade}` : cidade} aoFechar={aoFechar} largura="max-w-lg">
      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-xl">🏥</span> Centro Pokémon: recupera a equipe de graça, uma vez por dia (depois dele, o dia acaba).
        </div>
        <div className="text-slate-300">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏪</span> Loja:
          </div>
          <div className="flex flex-wrap gap-1 mt-1">
            {itensDaLojaDaCidade(exp.regiao, cidade).map((i) => (
              <span key={i.id} title={`${i.nome} • ${formatarDinheiro(i.preco)}`}>
                <ItemIcone item={i} tamanho={28} />
              </span>
            ))}
          </div>
        </div>
        {g && (
          <div className="flex items-center gap-2 text-slate-300">
            <Insignia id={g.insignia.id} tamanho={28} titulo={g.insignia.nome} />
            <span>
              Ginásio de {g.lider}: batalha pela {g.insignia.nome}
              {s.insignias.some((i) => i.id === g.insignia.id) && <span className="text-emerald-400 font-bold"> (conquistada)</span>}.
            </span>
          </div>
        )}
        {sede && (
          <div className="text-slate-300">
            {liga!.nomeElite} de {exp.regiao}: {fechada ? 'só recebe quem tem as 8 insígnias da região.' : 'quatro batalhas seguidas pelo troféu.'}
          </div>
        )}
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Pokémon que vivem aqui</div>
          <div className="flex flex-wrap gap-1">
            {especiesDaCidade(exp.regiao, cidade).map((e) => (
              <span key={e.dex} title={e.nome}>
                <Sprite dex={e.dex} tamanho={40} />
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
          {aqui && <span className="mr-auto text-xs font-bold text-emerald-400">📍 Você está aqui</span>}
          {vezes > 0 && <span className="text-xs font-bold text-sky-300">No trajeto {vezes === 1 ? '1 vez' : `${vezes} vezes`}</span>}
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao
            variante="sucesso"
            disabled={fechada || semDias}
            title={semDias ? 'O trajeto já ocupa todos os dias até sábado' : undefined}
            onClick={() => {
              acao((e) => escolherCidade(e, cidade))
              aoFechar()
            }}
          >
            {vezes > 0 || aqui ? 'Pôr em mais um dia' : 'Escolher'}
          </Botao>
        </div>
      </div>
    </Modal>
  )
}

/** Escolher a Pokébola para tentar a captura, com a chance de cada uma para o nível dele. */
function ModalCaptura({ indice, aoFechar }: { indice: number; aoFechar: () => void }) {
  const s = useEstado()
  const executar = useJogo((j) => j.executar)
  // O resultado de cada Pokébola aparece aqui no modal (não no aviso do topo), com quantas já foram lançadas.
  const [tentativas, setTentativas] = useState<{ msg: string; ok: boolean }[]>([])
  const e = s.expedicao!.encontros[indice]
  const esp = especie(e.dex)
  const ultima = tentativas[tentativas.length - 1]
  const resultado = ultima && (
    <div
      className={`w-full p-2.5 rounded-xl border text-sm font-bold text-center ${
        ultima.ok ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' : e.status === 'fugiu' ? 'bg-rose-500/15 border-rose-500/50 text-rose-300' : 'bg-amber-500/15 border-amber-500/50 text-amber-200'
      }`}
    >
      {ultima.msg}
      {tentativas.length > 1 && <div className="text-[11px] font-semibold opacity-80 mt-0.5">{tentativas.length} Pokébolas lançadas</div>}
    </div>
  )
  const lancar = (bola: ItemId) => {
    const r = executar((x) => lancarPokebola(x, indice, bola))
    setTentativas((t) => [...t, { msg: r.msg, ok: r.ok }])
  }
  if (e.status !== 'livre') {
    return (
      <Modal titulo={`Capturar ${esp.nome}`} aoFechar={aoFechar} largura="max-w-md">
        <div className="flex flex-col items-center gap-2 py-2">
          <Sprite dex={e.dex} shiny={e.shiny} tamanho={96} className={e.status === 'fugiu' ? 'grayscale opacity-60' : ''} />
          {resultado ?? (
            <p className={`text-sm font-black ${STATUS_ENCONTRO[e.status].classe}`}>{e.status === 'capturado' ? `${esp.nome} foi capturado!` : `${esp.nome} fugiu.`}</p>
          )}
          <Botao onClick={aoFechar}>Fechar</Botao>
        </div>
      </Modal>
    )
  }
  return (
    <Modal titulo={`Capturar ${esp.nome}`} aoFechar={aoFechar} largura="max-w-md">
      <div className="flex flex-col items-center gap-1 mb-3">
        <Sprite dex={e.dex} shiny={e.shiny} tamanho={96} />
        <div className="font-extrabold text-forte">
          {e.shiny && '✨ '}
          {esp.nome} <span className="text-amber-300 text-xs">Lv. {e.nivel}</span>
        </div>
        {resultado && <div className="w-full mt-2">{resultado}</div>}
      </div>
      <div className="space-y-2">
        {POKEBOLAS.map((b) => (
          <div key={b.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
            <ItemIcone item={b} tamanho={32} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-forte">
                {b.nome} <span className="text-sky-400 text-xs">×{s.mochila[b.id] ?? 0}</span>
              </div>
              {b.efeito.tipo === 'captura' && <div className="text-[11px] text-emerald-300 font-bold">{Math.round(chanceDeCaptura(b.efeito.chance, e.nivel) * 100)}% de chance</div>}
            </div>
            <Botao variante="sucesso" disabled={(s.mochila[b.id] ?? 0) <= 0} onClick={() => lancar(b.id as ItemId)}>
              Lançar
            </Botao>
          </div>
        ))}
      </div>
    </Modal>
  )
}

function LocalAtual() {
  const s = useEstado()
  const [loja, setLoja] = useState(false)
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
            {exp.diaEncerrado ? ' • já usado hoje' : ' • uma vez por dia, encerra o dia'}
          </div>
        </div>
        <BotaoCentro rotulo="Recuperar e encerrar o dia" />
      </div>
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
        <span className="text-2xl">🏪</span>
        <div className="flex-1 min-w-40">
          <div className="font-extrabold text-forte text-sm">Loja de {exp.cidade}</div>
          <div className="text-[11px] text-slate-400">{itensDaLojaDaCidade(exp.regiao, exp.cidade).length} itens, alguns só desta cidade</div>
        </div>
        <Botao onClick={() => setLoja(true)}>Abrir loja</Botao>
      </div>
      {/* No corpo da página: dentro do painel o modal ficaria preso a ele. */}
      {loja && createPortal(<LojaDaCidade regiao={exp.regiao} cidade={exp.cidade} aoFechar={() => setLoja(false)} />, document.body)}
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
  // O líder é um treinador do ranking: em expedição nesta semana, o ginásio fica fechado.
  const lider = s.rivais.find((r) => r.nome === g.lider)
  const viajando = !!lider && !emCasa(s, lider)

  return (
    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center gap-3">
      <Insignia id={g.insignia.id} tamanho={56} titulo={g.insignia.nome} />
      <Avatar src={info.avatar} tamanho={56} treinador={idTreinador(g.lider)} />
      <div className="flex-1 min-w-44">
        <div className="font-extrabold text-forte">{g.lider}</div>
        <div className="text-[11px] text-slate-400">
          Líder do ginásio • {g.insignia.nome}
          {viajando && <span className="text-amber-300 font-bold"> • ✈️ viajando nesta semana</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-300">
          {g.insignia.tipo && <TipoTag tipo={g.insignia.tipo} />}
          {!conquista && (
            <span>
              {info.tamanho} Pokémon perto do nível {info.nivel} • sua força: {forcaDaEquipe(s, info.tamanho)}
            </span>
          )}
        </div>
        {!conquista && (
          <div className="flex flex-wrap gap-0.5 mt-1">
            {equipeDoTreinador(s, g.lider, g.insignia.tipo).map((p, i) => (
              <span key={i} title={`${especie(p.dex).nome} • Lv. ${p.nivel}`}>
                <Sprite dex={p.dex} tamanho={32} />
              </span>
            ))}
          </div>
        )}
      </div>
      {conquista ? (
        <span className="text-xs font-bold text-emerald-400">✓ Conquistada em {formatarData(conquista.data)}</span>
      ) : (
        <Botao
          variante="primario"
          disabled={exp.batalhou || exp.diaEncerrado || viajando}
          title={viajando ? `${g.lider} está viajando nesta semana` : exp.diaEncerrado ? 'O dia acabou: siga viagem' : exp.batalhou ? 'Você já batalhou hoje: viaje e volte em outro dia' : 'O líder pode recusar se a sua equipe for fraca demais'}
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
              <Botao variante="primario" disabled={exp.diaEncerrado} title={exp.diaEncerrado ? 'O dia acabou: siga viagem' : undefined} onClick={() => acao(desafiarElite)}>
                ⚔️ Enfrentar
              </Botao>
            )}
          </div>
        )
      })}
      {encerrado && (
        <p className="text-xs text-amber-300 font-bold">O desafio de hoje terminou. Para tentar de novo, volte à {liga.sede} em outro dia (pode ser amanhã).</p>
      )}
    </div>
  )
}

/**
 * Tela própria da expedição (como a da batalha): ocupa a janela toda enquanto ela durar, com a barra da viagem em cima:
 * Centro Pokémon, Pokémons, Mochila, a partida oficial (se ainda não foi jogada), voltar quando os dias acabarem e
 * encerrar a expedição antes da hora.
 */
export function TelaExpedicao() {
  const s = useEstado()
  const acao = useAcao()
  const ir = useUi((u) => u.ir)
  const sairDoJogo = useUi((u) => u.sairDoJogo)
  const [modal, setModal] = useState<'pokemons' | 'mochila' | 'calendario' | 'encerrar' | null>(null)
  const exp = s.expedicao!
  const rival = adversarioDaSemana(s)
  const acabou = exp.dia >= DIAS_EXPEDICAO

  return (
    <div className="min-h-screen md:h-screen flex flex-col">
      <header className="shrink-0 painel border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar src={s.jogador.avatar} treinador="jogador" />
          <div>
            <div className="font-black text-forte"><IconePintado id="expedicoes" emoji="🧭" tamanho={22} className="-my-1 align-middle" /> Expedição em {exp.regiao}</div>
            <div className="text-[11px] text-slate-400">
              <IconePintado id="calendario" emoji="📅" tamanho={16} className="-my-1 align-middle" /> {NOMES_DIAS[exp.dia]}, {formatarData(somarDias(s.data, exp.dia))} • Semana {s.semana} • {exp.dia > 0 ? `Dia ${exp.dia}/${DIAS_EXPEDICAO}` : 'partida oficial'} • 📍 {exp.cidade ?? 'na estrada'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-black tabular-nums"><IconePintado id="financas" emoji="💰" tamanho={22} className="-my-1 align-middle" /> {formatarDinheiro(s.jogador.dinheiro)}</span>
          <BotaoCentro rotulo="🏥 Centro Pokémon" />
          <Botao onClick={() => setModal('pokemons')}><IconePintado id="elenco" emoji="📋" tamanho={20} className="-my-1 align-middle" /> Pokémons</Botao>
          <Botao onClick={() => setModal('mochila')}><IconePintado id="mochila" emoji="🎒" tamanho={20} className="-my-1 align-middle" /> Mochila</Botao>
          <Botao onClick={() => setModal('calendario')}><IconePintado id="calendario" emoji="📅" tamanho={20} className="-my-1 align-middle" /> Calendário</Botao>
          {rival ? (
            <Botao variante="sucesso" className="px-5" onClick={() => ir('partida')} title={`Ir à pré-partida contra ${rival.nome}`}>
              ⚔️ Partida oficial
            </Botao>
          ) : acabou ? (
            <Botao variante="sucesso" className="px-5" onClick={() => acao(avancarSemana)} title="Os dias acabaram: volta para casa e começa a semana seguinte">
              CONTINUAR ▶
            </Botao>
          ) : null}
          <Botao variante="perigo" onClick={() => setModal('encerrar')}>
            Encerrar expedição
          </Botao>
          <Botao onClick={sairDoJogo} title="Voltar à tela inicial (o jogo fica salvo, com a expedição)">
            Sair
          </Botao>
        </div>
      </header>

      <main className="flex-1 min-w-0 p-4 sm:p-6 md:overflow-y-auto">
        <EmExpedicao />
      </main>

      {modal === 'pokemons' && (
        <Modal titulo="📋 Pokémons" aoFechar={() => setModal(null)} largura="max-w-5xl">
          <Elenco />
        </Modal>
      )}
      {modal === 'mochila' && (
        <Modal titulo="🎒 Mochila" aoFechar={() => setModal(null)} largura="max-w-3xl">
          <Mochila />
        </Modal>
      )}
      {modal === 'calendario' && (
        <Modal titulo="📅 Calendário" aoFechar={() => setModal(null)} largura="max-w-4xl">
          <Calendario />
        </Modal>
      )}
      {modal === 'encerrar' && (
        <Modal titulo="Encerrar expedição" aoFechar={() => setModal(null)} largura="max-w-md">
          <p className="text-sm text-slate-300">Voltar para casa agora? Os dias que sobraram da viagem se perdem.</p>
          <div className="flex justify-end gap-2 mt-4">
            <Botao onClick={() => setModal(null)}>Continuar viajando</Botao>
            <Botao
              variante="perigo"
              onClick={() => {
                acao(encerrarExpedicao)
                setModal(null)
              }}
            >
              Voltar para casa
            </Botao>
          </div>
        </Modal>
      )}
    </div>
  )
}

/** Loja da cidade: os itens dela, um por vez (a mochila e o dinheiro são os mesmos da Loja principal). */
function LojaDaCidade({ regiao, cidade, aoFechar }: { regiao: string; cidade: string; aoFechar: () => void }) {
  const s = useEstado()
  const acao = useAcao()
  return (
    <Modal titulo={`🏪 Loja de ${cidade}`} aoFechar={aoFechar} largura="max-w-lg">
      <p className="text-xs text-slate-400 mb-3">Saldo: {formatarDinheiro(s.jogador.dinheiro)}</p>
      <div className="space-y-2">
        {itensDaLojaDaCidade(regiao, cidade).map((i) => (
          <div key={i.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
            <ItemIcone item={i} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-forte">
                {i.nome} <span className="text-sky-400 text-xs">×{s.mochila[i.id] ?? 0}</span>
              </div>
              <div className="text-[11px] text-slate-400 truncate" title={i.descricao}>
                {i.descricao}
              </div>
            </div>
            <span className="text-sm font-black text-emerald-400 whitespace-nowrap">{formatarDinheiro(i.preco)}</span>
            <Botao variante="primario" disabled={s.jogador.dinheiro < i.preco} onClick={() => acao((e) => comprarItem(e, i.id, 1))}>
              Comprar
            </Botao>
          </div>
        ))}
      </div>
    </Modal>
  )
}
