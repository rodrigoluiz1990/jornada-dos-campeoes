import { Painel, TituloTela } from '../ui/componentes'

// Telas planejadas (docs/01-telas-e-ginasio.md) que ainda não foram implementadas.
const PLANOS: Record<string, { titulo: string; itens: string[] }> = {
  estrategia: {
    titulo: 'Estratégia',
    itens: [
      'Tática geral: Ofensiva, Equilibrada ou Defensiva.',
      'Regras de troca, por exemplo "trocar se HP < 25%" ou "trocar em desvantagem de tipo".',
      'A ordem de entrada é definida hoje no Elenco.',
    ],
  },
  carreira: {
    titulo: 'Carreira',
    itens: ['Histórico de partidas, evolução do rank ao longo do tempo, recordes e estatísticas.'],
  },
}

export default function EmBreve({ id }: { id: string }) {
  const plano = PLANOS[id]
  return (
    <>
      <TituloTela titulo={plano.titulo} subtitulo="Tela planejada — ainda em construção." />
      <Painel titulo="O que vai ter aqui">
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300">
          {plano.itens.map((i) => <li key={i}>{i}</li>)}
        </ul>
      </Painel>
    </>
  )
}
