import { CANSACO_LIVRE, POSTURAS } from '../game/tatica'
import { useState, type ReactNode } from 'react'
import { NIVEIS_ESPACO } from '../data/golpes'
import { DIVISOES, RANK_INICIAL, RANK_LICENCA } from '../game/divisao'
import { CUSTO_LICENCA, FAIXAS_PRESTIGIO, XP_DIA_BASE, XP_DIA_TREINO } from '../game/ginasio'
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
        <p>
          O formato muda a cada semana: <b>1x1, 2x2 ou 3x3</b>, sorteado; entram os primeiros titulares com HP, nessa ordem. A pré-partida
          mostra o formato e quem entra em campo; ali dá para mudar a ordem (▲ ▼), usar itens em cada Pokémon e ver a ficha dos Pokémon dos dois lados. Pokémon com HP zerado não lutam. A partida começa no botão ⚔️ Iniciar partida, no topo. Entre os <b>8 melhores</b> do ranking a partida é a final do mundial, <b>6x6</b>.
        </p>
        <p>
          Na <b>última semana de cada ano</b>, os 8 melhores do ranking disputam o <b>Torneio dos Mestres Oito</b>: um
          mata-mata 6x6 (quartas de final, semifinal e final), com a equipe recuperada antes de cada partida. Nessa semana não há outras partidas oficiais: os
          sete confrontos acontecem um por vez, e quem está fora da chave assiste a todos. O campeão mundial do ano ganha a
          <b> Master Ball</b>, a Pokébola que captura qualquer selvagem e não é vendida em loja nenhuma.
        </p>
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
          Na tela Pokémons, selecione até <b>6</b> Pokémon (✓): são os titulares, que lutam nas partidas oficiais e nas defesas do
          ginásio; o resto fica no banco. O número na seleção é a ordem em que entram, e o primeiro é o seu parceiro; a ordem muda na
          pré-partida (▲ ▼). Clique no título de uma coluna para ordenar a lista.
        </p>
        <p>O HP perdido numa batalha volta aos poucos: os Pokémon recuperam uma parte a cada semana. Para curar na hora, use itens de Cura da Mochila.</p>
        <p>
          Os Pokémon sobem de nível <b>lutando</b> (cada Pokémon que nocauteia um adversário ganha EXP na hora, mostrada na narração) ou <b>treinando</b> (menu Treinamento): até 2 Pokémon por vez ganham um pouco de EXP por dia ({XP_DIA_BASE} sem o Centro de
          Treinamento do ginásio; o Centro soma {XP_DIA_TREINO.slice(1).join(', ')} conforme o nível). Pokémon em treino não lutam até serem
          retirados. Não existe nível máximo.
        </p>
        <p>
          <b>Ovos:</b> dois Pokémon da mesma espécie e de gêneros diferentes no treino (ou um Ditto com qualquer outro) têm 1% de chance por
          dia de deixar um ovo. Ele choca depois de visitar 5 cidades nas expedições e nasce o primeiro estágio da espécie, no nível 1.
        </p>
        <p>
          Clique num Pokémon para abrir a ficha: stats, o <b>item de batalha</b> que ele segura, os <b>golpes</b> equipados, os golpes que a
          espécie aprende por nível e os <b>TMs</b> que ela aceita. Cada Pokémon começa com 1 espaço de golpe e ganha outro nos níveis{' '}
          {NIVEIS_ESPACO.slice(1).join(', ')} (até 10). Golpes novos entram sozinhos nos espaços livres; na ficha dá para trocar quais ficam
          equipados.
        </p>
        <p>
          <b>Evolução:</b> a EXP entra logo depois de cada nocaute; se o Pokémon chegar ao nível de evoluir no meio da partida, a narração
          para, a evolução aparece com a animação dos jogos e ele volta para a luta já evoluído (na batalha não dá para cancelar). Fora da
          batalha, dá para cancelar (ele tenta de novo no próximo nível). As pedras de evolução da Loja fazem o mesmo, e a pedra volta se você cancelar. A ficha
          mostra a cadeia evolutiva e como cada estágio evolui.
        </p>
        <p>
          <b>Shiny:</b> o Pokémon inicial e cada Pokémon encontrado nas expedições têm 1% de chance de ser shiny (cores alternativas, marcado
          com ✨). <b>Adornos:</b> fantasias do Pokémon GO e Holowear do Pokémon UNITE, compradas na Loja; só mudam o visual e se põem e tiram
          na ficha. Ao evoluir, o adorno da espécie antiga sai, mas continua guardado.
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
          lutam um contra um; quando um é nocauteado, entra o próximo. Na pré-partida você escolhe a <b>postura</b> da equipe.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Postura:</b> {POSTURAS.map((p) => `${p.nome} (${p.resumo.toLowerCase()})`).join('; ')}. A Ofensiva rende com times rápidos; a Defensiva, com os resistentes. Cada treinador tem a dele, mostrada na pré-partida.</li>
          <li><b>Trocas:</b> em desvantagem de tipo, o treinador pode chamar outro Pokémon que leve vantagem; a troca gasta a vez, e o número delas depende da postura. Contra selvagens não há trocas.</li>
          <li><b>Decisões nos nocautes:</b> a partida para quando um Pokémon seu ou do adversário cai, para você escolher quem luta, mudar a postura ou usar um item de cura (um por partida; nenhum no amistoso). O adversário também escolhe o próximo dele pela vantagem. Depois que você escolhe quem entra, a equipe não troca mais sozinha. Em Configurações › Nos nocautes dá para deixar a partida sempre continuar.</li>
          <li>Golpes de prioridade (Quick Attack, por exemplo) saem primeiro; depois, quem tem mais Velocidade.</li>
          <li>Cada Pokémon usa, entre os golpes equipados, o que causar mais dano (ou um de status, quando vale mais): conta o tipo, o poder, a precisão, se o golpe é físico (Ataque × Defesa) ou especial (Ataque Especial × Defesa Especial) e o bônus de 50% para golpes do mesmo tipo do Pokémon.</li>
          <li>Itens de batalha têm efeito: Restos, Faixa de Foco, Orbe da Vida e outros.</li>
          <li><b>Bagas</b> (Loja › Bagas): o Pokémon segura uma, e ela age uma vez por batalha. Umas recuperam HP (Oran, Sitrus, Figy, Enigma), outras reduzem à metade o dano de um golpe super efetivo de um tipo (Occa contra Fogo, Passho contra Água...) e a Jaboca e a Rowap tiram HP de quem atacou.</li>
          <li><b>Megaevolução:</b> equipe a megapedra da espécie (Loja › Evolução › Megapedras) como item segurado. O Pokémon megaevolui quando entra em campo, com os stats e os tipos da forma Mega; só um por lado em cada batalha.</li>
          <li>O placar conta os nocautes: quantos Pokémon de cada lado já foram derrotados pelo outro.</li>
          <li><b>Golpes de status:</b> o Pokémon usa um quando ele vale mais que atacar. Eles aumentam ou diminuem stats (Swords Dance, Growl), recuperam HP (Recover) ou deixam o alvo com uma condição. Golpes de dano também podem ter efeito (Flamethrower queima em 10% das vezes). O efeito aparece ao passar o mouse no nome do golpe; clima e telas de proteção ainda não funcionam.</li>
          <li><b>Condições</b> (uma por Pokémon, até o fim da batalha): queimado perde 1/16 do HP por turno e causa metade do dano físico; envenenado perde 1/8 (o veneno grave aumenta a cada turno); paralisado tem metade da Velocidade e perde 1 em cada 4 vezes; dormindo ou congelado não ataca até acordar ou descongelar.</li>
          <li><b>Cansaço:</b> cada batalha cansa quem lutou. Acima de {CANSACO_LIVRE}% ele rende menos (dano, resistência e Velocidade). Numa semana sem lutar ele se recupera quase todo; o Centro Pokémon das expedições tira metade. Quem só joga a partida da semana não chega a cansar.</li>
          <li><b>Amistosos:</b> um por semana, pela ficha de um treinador da sua classe ou de uma abaixo. Você escolhe o formato; não vale pontos nem dinheiro, o HP volta e a EXP é menor que a da oficial.</li>
          <li>A tela de Pré-Partida mostra a equipe do adversário (clique num Pokémon para ver a ficha dele) e as vantagens e ameaças de tipo, e tem o botão de usar itens antes de começar.</li>
          <li>No fim, a narração mostra o dinheiro ganho, os pontos, o novo rank e os níveis que os Pokémon subiram.</li>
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
          <b>Desafiantes:</b> chegam toda semana como convites (na Home, no Rotom Phone e na aba Desafiantes do ginásio). Aceitar marca a
          batalha para um dia livre da semana, no Calendário (se a semana estiver cheia, na seguinte). Na semana dela, o botão do topo
          vira <b>Defender ginásio</b> e abre a pré-partida da defesa; a semana só avança depois dela. A defesa é NxN, com a quantidade
          de Pokémon do desafiante, e a taxa entra no dia da batalha. Com o ginásio em obra, não chegam desafiantes e não dá para aceitar. Recusar não tem custo. Quem não recebe resposta em 2 semanas vai embora.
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
        <li><b>Loja:</b> compre itens de Cura, Pokébolas, Itens de Batalha, TMs, pedras de evolução e, na aba Adornos, visuais para os seus Pokémon.</li>
        <li><b>Mochila:</b> use os itens, separados pelas mesmas categorias. Ela leva até 50 itens, somando todos; os itens que os Pokémon seguram não contam. O <b>Exp. Share</b> (item de batalha) dá a quem o segura 30% da EXP de cada nocaute, mesmo sem estar em campo, desde que esteja na equipe da partida (numa 3x3, entre os 3 que entram); um por equipe.</li>
        <li><b>Expedições:</b> escolha uma região e monte o roteiro da semana seguinte: uma cidade por dia, de segunda a sábado (a mesma cidade pode voltar em outro dia; o domingo fica para a partida oficial). Ela começa quando a semana virar. Depois da partida oficial, <b>Seguir para…</b> viaja para a cidade do próximo dia; dá para mudar o trajeto no caminho. O <b>Centro Pokémon</b> de cada cidade recupera a equipe uma vez por dia, mas depois dele o dia acaba (sem batalhas nem capturas até seguir viagem). Toque num Pokémon selvagem para ver a ficha dele, e a equipe que foi junto fica num bloco da tela. Durante a expedição o jogo fica numa tela própria, com o Centro Pokémon, os Pokémons, a Mochila, o Calendário (com a cidade de cada dia) e o botão de encerrar a viagem antes da hora. Cada cidade tem Centro Pokémon de graça e os seus próprios Pokémon selvagens (nas cidades com ginásio, principalmente do tipo dele), que aparecem quando você chega e só vêm evoluídos acima do nível de evolução: dá para <b>batalhar</b> (até 6x1, com um pouco de EXP) ou <b>capturar</b> escolhendo a Pokébola (quanto maior o nível, menor a chance). O capturado guarda a data e a Pokébola. Enquanto você está fora, não chegam desafiantes e as defesas daquela semana passam para a seguinte.</li>
        <li><b>Insígnias:</b> nas cidades com ginásio oficial, desafie o líder (uma batalha por dia). Ele luta com a mesma equipe que aparece no modal dele (a das partidas oficiais) e só recusa se a sua equipe for muito mais fraca (15 níveis ou mais abaixo da dele). A sua força é a média de nível dos seus titulares mais fortes, na quantidade de Pokémon que o líder usa; cada vaga sem titular conta como nível 0 (com 2 titulares no nível 90 contra um líder de 6 Pokémon, a força é 30). Selecione até 6 titulares em Pokémons para não perder força. Os treinadores do ranking vivem como você: jogam a partida oficial, compram Pokébolas e o Exp. Share, saem em expedições (uma cidade por dia, de segunda a sábado), enfrentam e capturam selvagens, desafiam os líderes e a Elite 4 e escolhem a ordem dos Pokémon em cada batalha. A equipe deles são os mais fortes do elenco, e os Pokémon só sobem de nível pela EXP das batalhas e do Exp. Share. Um líder em expedição não recebe desafios naquela semana, nem os seus, e cada líder e a Elite 4 recebem um desafiante por dia. Vencendo, a insígnia vai para o seu estojo (menu Insígnias).</li>
        <li><b>Elite 4 e Hall da Fama:</b> com as 8 insígnias de uma região, viaje até a sede da liga e vença os quatro em sequência, sem Centro Pokémon entre eles. O prêmio é o troféu da região e a foto da equipe no Hall da Fama.</li>
        <li><b>Calendário:</b> partidas, defesas e previsão de fim das obras.</li>
        <li><b>Finanças:</b> receitas e despesas por semana, as fontes de cada uma e o extrato completo (clique no dinheiro, no topo).</li>
        <li><b>Rotom Phone:</b> mensagens da Liga, da Construtora e da recepção do ginásio.</li>
        <li><b>Trocas:</b> raramente (uma ou duas vezes por ano), um treinador de rank próximo oferece um Pokémon dele por um seu, pelo Rotom Phone, com nível e stats parecidos. A proposta vale por duas semanas. O Pokémon trocado entra no lugar do seu, e o item que o seu segurava volta para a mochila.</li>
        <li><b>Conquistas:</b> metas da sua carreira, na ficha do treinador (clique no seu avatar).</li>
        <li><b>Configurações:</b> fundo do jogo (escuro, claro ou uma cor sua), velocidade da narração, estilo e cor do placar, salvar e carregar o jogo.</li>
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
        <div key={s.id} className="cartao-simples rounded-xl border border-slate-800 bg-slate-900/60">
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
