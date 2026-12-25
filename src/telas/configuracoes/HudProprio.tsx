import { paraHex, type Hud } from '../../data/huds'
import { IDS_ABAS, IDS_MENU } from '../../data/iconesHud'
import { useImagemHud } from '../../store/hudImagens'
import IconePintado from '../../ui/IconePintado'
import { EMOJI_MENU, NOME_ICONE } from './nomesIcones'

/** Cor do editor numa bolinha (o nome aparece ao passar o mouse); o clique abre o seletor de cor. */
export function Bolinha({ cor, nome, aoMudar }: { cor: string; nome: string; aoMudar: (cor: string) => void }) {
  return (
    <label title={nome} className="relative w-8 h-8 shrink-0 rounded-full border border-slate-600 overflow-hidden cursor-pointer hover:scale-110 transition" style={{ background: cor }}>
      <input type="color" value={paraHex(cor)} onChange={(e) => aoMudar(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
    </label>
  )
}

/** Botão que abre a escolha de uma imagem do computador. */
export function EnviarImagem({ rotulo, aoEscolher }: { rotulo: string; aoEscolher: (arquivo: File | undefined) => void }) {
  return (
    <label className="botao botao-secundario cursor-pointer px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">
      {rotulo}
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => (aoEscolher(e.target.files?.[0]), (e.target.value = ''))} />
    </label>
  )
}

/** A imagem de fundo do HUD (ou o pedido para enviar uma). */
export function FundoProprio({ hud }: { hud: Hud }) {
  const url = useImagemHud(hud.imagemFundo)
  return url ? <img src={url} alt="" className="w-full max-h-80 object-cover rounded-xl border border-slate-800" /> : <div className="text-center text-sm text-slate-400">Nenhuma imagem enviada.</div>
}

/** Ícones do menu e das abas: o clique envia a imagem do item; o ✕ volta para o ícone do estilo. */
export function IconesProprios({ hud, aoEnviar, aoTirar }: { hud: Hud; aoEnviar: (id: string, arquivo: File | undefined) => void; aoTirar: (id: string) => void }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {[...IDS_MENU, ...IDS_ABAS].map((id) => (
        <div key={id} className="relative">
          <label title={NOME_ICONE[id] ?? id} className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-600">
            <IconePintado id={id} pasta={(IDS_ABAS as readonly string[]).includes(id) ? 'abas' : 'menu'} emoji={EMOJI_MENU[id] ?? '▫️'} tamanho={36} classeEmoji="text-2xl" />
            <span className="text-[10px] font-bold text-slate-300 truncate w-full text-center">{NOME_ICONE[id] ?? id}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => (aoEnviar(id, e.target.files?.[0]), (e.target.value = ''))} />
          </label>
          {hud.iconesProprios?.[id] && (
            <button type="button" title="Voltar ao ícone do estilo" onClick={() => aoTirar(id)} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-800 border border-slate-600 text-[10px] font-black text-slate-200">
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
