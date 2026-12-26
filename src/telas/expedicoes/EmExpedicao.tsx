import { useState } from 'react'
import { especie } from '../../data/especies'
import { ginasioDaCidade, ligaDaRegiao } from '../../data/ligas'
import { batalharSelvagem } from '../../game/acoes'
import { DIAS_EXPEDICAO, NOMES_DIAS, destinosDaRegiao, tirarDoTrajeto, viajarPara } from '../../game/liga'
import { formatarData, somarDias } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Insignia, Painel, Sprite, TipoTag, Vazio } from '../../ui/componentes'
import FichaInicial from '../../ui/FichaInicial'
import { ItemIcone } from '../../ui/itens'
import { useAcao } from '../../ui/useAcao'
import { mapaDa } from './mapa'
import { EquipeDaExpedicao } from './EquipeDaExpedicao'
import { ModalCidade, LocalAtual } from './Cidade'
import { POKEBOLAS } from './bolas'
import { ModalCaptura } from './ModalCaptura'
import { STATUS_ENCONTRO } from './encontros'

export function EmExpedicao() {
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
                        e.status === 'capturado' ? 'bg-emerald-950/30 border-emerald-700/50' : e.status === 'livre' ? 'cartao-simples bg-slate-900 border-slate-800' : 'bg-slate-950/40 border-slate-800 opacity-50'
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
