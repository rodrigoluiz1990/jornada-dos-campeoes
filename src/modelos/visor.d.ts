export function criarVisor(canvas: HTMLCanvasElement, tipo: 'tipo' | 'mega' | 'insignia', id: string, cancelado: () => boolean): Promise<() => void>
