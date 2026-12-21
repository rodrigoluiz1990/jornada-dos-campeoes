import ComoJogar from '../ui/ComoJogar'
import { TituloTela } from '../ui/componentes'

export default function TelaComoJogar() {
  return (
    <>
      <TituloTela titulo="Como Jogar" />
      <div className="max-w-4xl">
        <ComoJogar />
      </div>
    </>
  )
}
