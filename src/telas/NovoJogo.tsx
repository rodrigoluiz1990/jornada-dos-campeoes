import { useState } from 'react'
import { AVATAR_PADRAO, AVATARES_JOGADOR } from '../data/avatares'
import { especie, INICIAIS_DEX } from '../data/especies'
import { CIDADES, REGIOES } from '../data/regioes'
import { criarNovoJogo } from '../game/acoes'
import { useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import { Avatar, Botao, Sprite } from '../ui/componentes'
import FichaInicial from '../ui/FichaInicial'

const campoClasse = 'w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte focus:outline-none focus:border-rose-500'

export default function NovoJogo() {
  const definir = useJogo((s) => s.definir)
  const { entrarNoJogo, irInicio, avisar } = useUi()
  const [nome, setNome] = useState('')
  const [idade, setIdade] = useState(10)
  const [regiao, setRegiao] = useState('Kanto')
  const [cidade, setCidade] = useState('Pallet Town')
  const [avatar, setAvatar] = useState(AVATAR_PADRAO)
  const [inicial, setInicial] = useState(25)
  const [ficha, setFicha] = useState<number | null>(null)

  function comecar() {
    if (!nome.trim()) return avisar('Digite o nome do treinador.', 'erro')
    definir(criarNovoJogo({ nome: nome.trim(), idade, cidadeNatal: cidade, regiao, avatar, inicialDex: inicial }))
    entrarNoJogo()
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-3xl painel rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-black text-forte">Criar Treinador</h2>
            <p className="text-xs text-slate-400">Defina seu perfil e escolha o seu primeiro parceiro.</p>
          </div>
          <Botao onClick={() => irInicio('menu')}>← Voltar</Botao>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="space-y-2">
            <span className="block text-xs font-bold text-slate-300">Avatar</span>
            <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto p-1">
              {AVATARES_JOGADOR.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setAvatar(url)}
                  className={`rounded-xl border-2 ${avatar === url ? 'border-rose-500' : 'border-transparent hover:border-slate-600'}`}
                >
                  <Avatar src={url} tamanho={40} className="w-full h-auto" />
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 space-y-3">
            <label className="block">
              <span className="block text-xs font-bold text-slate-300 mb-1">Nome do Treinador</span>
              <input className={campoClasse} value={nome} placeholder="Seu Nome" onChange={(e) => setNome(e.target.value)} />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-300 mb-1">Idade</span>
                <input type="number" min={10} max={99} className={campoClasse} value={idade} onChange={(e) => setIdade(Number(e.target.value) || 10)} />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-300 mb-1">Região</span>
                <select
                  className={campoClasse}
                  value={regiao}
                  onChange={(e) => {
                    setRegiao(e.target.value)
                    setCidade(CIDADES.find((c) => c.regiao === e.target.value)!.nome)
                  }}
                >
                  {REGIOES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-300 mb-1">Cidade Natal</span>
                <select className={campoClasse} value={cidade} onChange={(e) => setCidade(e.target.value)}>
                  {CIDADES.filter((c) => c.regiao === regiao).map((c) => <option key={c.nome}>{c.nome}</option>)}
                </select>
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400">Pokémon Inicial</span>
            <span className="text-xs text-slate-400">Clique num Pokémon para ver a ficha</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 max-h-56 overflow-y-auto p-1">
            {INICIAIS_DEX.map((dex) => (
              <button
                key={dex}
                type="button"
                onClick={() => setFicha(dex)}
                className={`p-2 rounded-2xl border flex flex-col items-center transition ${
                  dex === inicial ? 'bg-rose-500/20 border-rose-500' : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                }`}
              >
                <Sprite dex={dex} tamanho={48} />
                <span className="text-[11px] font-extrabold text-forte">{especie(dex).nome}</span>
              </button>
            ))}
          </div>
        </div>

        <Botao variante="sucesso" className="w-full py-3.5 text-sm" onClick={comecar}>
          🚀 Começar Jornada com {especie(inicial).nome}
        </Botao>
      </div>

      {ficha !== null && (
        <FichaInicial
          dex={ficha}
          escolhido={ficha === inicial}
          aoEscolher={() => {
            setInicial(ficha)
            setFicha(null)
          }}
          aoFechar={() => setFicha(null)}
        />
      )}
    </main>
  )
}
