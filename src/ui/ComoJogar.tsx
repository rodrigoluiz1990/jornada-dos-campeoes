import { useState, type ReactNode } from 'react'
import { NIVEIS_ESPACO } from '../data/golpes'
import { DIVISOES, RANK_INICIAL, RANK_LICENCA } from '../game/divisao'
import { CUSTO_LICENCA, FAIXAS_PRESTIGIO, XP_DIA_TREINO } from '../game/ginasio'
import { formatarDinheiro } from '../game/util'
import { Botao } from './componentes'

interface Secao {
  id: string
  titulo: string
  conteudo: ReactNode
}

const SECOES: Secao[] = [
  {
    id: 'objetivo',
    titulo: '🏆 Objetivo',
    conteudo: (
      <>
        <p>
          Você é um treinador começando na Série Mundial de Coroação. Vença partidas oficiais para subir no <b>Ranking Mundial</b>, da
          Classe Normal até os <b>Mestres Oito</b>, e funde o seu próprio <b>ginásio</b> no caminho.
        </p>
        <p>Você começa no rank #{RANK_INICIAL} só com o seu Pokémon inicial: <b>sem dinheiro e com a mochila vazia</b>. Tudo vem dos prêmios das batalhas.</p>
      </>
    ),
  },
  {
    id: 'central',
    titulo: '🏠 Central e o botão CONTINUAR',
    conteudo: (
      <>
        <p>A Central é a tela principal. O menu da esquerda leva a todas as áreas do jogo, e a barra de cima mostra rank, dinheiro e data.</p>
        <p>
          O botão <b>CONTINUAR</b>, no canto de cima, faz o tempo andar. Se a partida oficial da semana ainda não foi jogada, ele abre a
          partida. Senão, ele avança uma semana: os Pokémon recuperam HP, as obras andam, chegam mensagens e desafiantes, e a Liga marca a
          próxima partida.
        </p>
      </>
    ),
  },
  {
    id: 'ranking',
    titulo: '📈 Partidas oficiais e ranking',
    conteudo: (
      <>
        <p>Toda semana a Liga marca uma <b>partida oficial obrigatória</b> contra um treinador da sua divisão, de rank próximo ao seu. Ela aparece no Calendário e na tela principal, e a semana só avança depois de jogada. Vencer faz você subir no ranking e dá prêmio em dinheiro; perder faz você cair um pouco e paga só um cachê.</p>
        <table className="w-full text-xs my-2">
          <thead>
            <tr className="text-slate-400 text-left">
              <th className="py-1 text-center">Divisão</th>
              <th className="text-center">Ranks</th>
              <th className="text-center">Nível dos rivais</th>
            </tr>
          </thead>
          <tbody>
            {[...DIVISOES].reverse().map((d) => (
              <tr key={d.id} className="border-t border-slate-800">
                <td className="py-1 font-bold">{d.nome}</td>
                <td className="text-center">
                  #{d.rankMin}–{d.rankMax}
                </td>
                <td className="text-center">
                  {d.nivel[0]}–{d.nivel[1]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>Se nenhum titular tiver HP para lutar, a partida é perdida por W.O.</p>
      </>
    ),
  },
  {
    id: 'elenco',
    titulo: '📋 Elenco',
    conteudo: (
      <>
        <p>
          Os <b>6 primeiros</b> Pokémon do elenco são os titulares: lutam nas partidas oficiais e nas defesas do ginásio, nessa ordem. O
          primeiro é o seu parceiro. Use ▲ e ▼ para mudar a ordem; o resto fica no banco.
        </p>
        <p>O HP perdido numa batalha volta aos poucos: os Pokémon recuperam uma parte a cada semana. Para curar na hora, use itens de Cura da Mochila.</p>
        <p>
          Os Pokémon sobem de nível <b>lutando</b> (XP nas partidas e defesas, mais quando vencem) ou <b>treinando</b> no Centro de Treinamento
          do seu ginásio (menu Treinamento), que dá {XP_DIA_TREINO.slice(1).join(', ')} XP por dia conforme o nível do Centro. Pokémon em treino não
          lutam até serem retirados, e como cada nível pede mais XP, os de nível alto levam mais tempo. Não existe nível máximo.
        </p>
        <p>
          Clique num Pokémon para abrir a ficha: stats, o <b>item de batalha</b> que ele segura, os <b>golpes</b> equipados, os golpes que a
          espécie aprende por nível e os <b>TMs</b> que ela aceita. Cada Pokémon começa com 1 espaço de golpe e ganha outro nos níveis{' '}
          {NIVEIS_ESPACO.slice(1).join(', ')} (até 10). Golpes novos entram sozinhos nos espaços livres; na ficha dá para trocar quais ficam
          equipados.
        </p>
      </>
    ),
  },
  {
    id: 'batalha',
    titulo: '⚔️ Como a batalha funciona',
    conteudo: (
      <>
        <p>
          As batalhas são <b>simuladas</b>: você prepara a equipe e assiste à narração, que ocupa a tela toda até o fim (a velocidade fica nas Configurações); CONTINUAR volta ao jogo. Os Pokémon
          lutam um contra um; quando um é nocauteado, entra o próximo.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Quem tem mais Velocidade ataca primeiro.</li>
          <li>Cada Pokémon usa, entre os golpes equipados, o que causar mais dano: conta o tipo, o poder, a precisão, se o golpe é físico (Ataque × Defesa) ou especial (Ataque Especial × Defesa Especial) e o bônus de 50% para golpes do mesmo tipo do Pokémon.</li>
          <li>Itens de batalha têm efeito: Restos, Faixa de Foco, Fruta Sitrus, Orbe da Vida e outros.</li>
          <li>Golpes de status (Agility, Swords Dance...) ainda não têm efeito na batalha; eles vão funcionar quando a batalha ganhar buffs e debuffs.</li>
          <li>A tela de Pré-Partida mostra a equipe do adversário e as vantagens e ameaças de tipo antes de começar.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'ginasio',
    titulo: '🏛️ Ginásio',
    conteudo: (
      <>
        <p>
          <b>Licença:</b> ao chegar ao rank #{RANK_LICENCA} (Classe Grande), compre a Licença de Líder por {formatarDinheiro(CUSTO_LICENCA)}.
        </p>
        <p>
          <b>Fundação:</b> escolha a cidade (cidades maiores custam mais e demoram mais, mas pagam melhor e atraem mais desafiantes), o tipo
          do ginásio, o campo de batalha e a insígnia. A obra leva de 3 a 5 semanas.
        </p>
        <p>
          <b>Instalações:</b> Arena (bônus de dano no campo), Arquibancada (taxas maiores), Centro de Treinamento (vagas e XP por dia para treinar Pokémon) e Centro
          Pokémon (recupera HP mais rápido). É uma obra por vez.
        </p>
        <p>
          <b>Desafiantes:</b> chegam toda semana como convites no Rotom Phone (são os únicos convites do jogo). Aceitar paga a taxa na hora e a batalha começa, com os seus titulares
          defendendo. Recusar não tem custo. Quem não recebe resposta em 2 semanas vai embora.
        </p>
        <p>
          <b>Prestígio:</b> começa em 0, sobe quando você defende e cai quando perde. Quanto maior, mais desafiantes chegam, e mais fortes:
        </p>
        <ul className="list-disc pl-5">
          {FAIXAS_PRESTIGIO.map((f) => (
            <li key={f.nome}>
              <b>{f.nome}</b> ({f.min}+): até {f.maxDesafiantes} por vez, com {f.insignias[0]}–{f.insignias[1]} insígnias
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: 'outros',
    titulo: '🧰 Outras telas',
    conteudo: (
      <ul className="list-disc pl-5 space-y-1">
        <li><b>Loja:</b> compre itens de Cura, Pokébolas, Itens de Batalha e TMs.</li>
        <li><b>Mochila:</b> use os itens, separados pelas mesmas categorias.</li>
        <li><b>Expedições:</b> depois da partida da semana, escolha uma região no mapa e passe a semana fora. Aparecem Pokémon selvagens da região para capturar com as Pokébolas da mochila. Enquanto você está fora, não chegam desafiantes ao ginásio e a fila fica parada. São 7 dias de viagem, uma cidade por dia, e toda cidade tem Centro Pokémon de graça.</li>
        <li><b>Insígnias:</b> nas cidades com ginásio oficial, peça batalha ao líder (uma por dia). Ele recusa se a sua equipe for fraca demais; os líderes ficam mais fortes conforme o total de insígnias que você tem. Vencendo, a insígnia vai para o seu estojo (menu Insígnias).</li>
        <li><b>Elite 4 e Hall da Fama:</b> com as 8 insígnias de uma região, viaje até a sede da liga e vença os quatro em sequência, sem Centro Pokémon entre eles. O prêmio é o troféu da região e a foto da equipe no Hall da Fama.</li>
        <li><b>Calendário:</b> partidas, defesas e previsão de fim das obras.</li>
        <li><b>Finanças:</b> extrato de tudo que entrou e saiu, separado entre treinador e ginásio.</li>
        <li><b>Rotom Phone:</b> mensagens da Liga, da Construtora e da recepção do ginásio.</li>
        <li><b>Conquistas:</b> metas da sua carreira, na ficha do treinador (clique no seu avatar).</li>
        <li><b>Configurações:</b> tema claro ou escuro, salvar e carregar o jogo.</li>
      </ul>
    ),
  },
  {
    id: 'save',
    titulo: '💾 Salvar o jogo',
    conteudo: (
      <p>
        O jogo salva sozinho neste navegador a cada ação. Para guardar uma cópia ou levar para outro computador, use <b>Exportar save</b> em
        Configurações e depois <b>Carregar Jogo Salvo</b> na tela inicial.
      </p>
    ),
  },
]

export default function ComoJogar() {
  const [aberta, setAberta] = useState(SECOES[0].id)
  return (
    <div className="space-y-2">
      {SECOES.map((s) => (
        <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-900/60">
          <Botao variante="fantasma" className="w-full text-left text-sm py-3" onClick={() => setAberta(aberta === s.id ? '' : s.id)}>
            <span className="flex justify-between">
              {s.titulo}
              <span className="text-slate-500">{aberta === s.id ? '−' : '+'}</span>
            </span>
          </Botao>
          {aberta === s.id && <div className="px-4 pb-4 space-y-2 text-sm text-slate-300 leading-relaxed">{s.conteudo}</div>}
        </div>
      ))}
    </div>
  )
}
