// Input de contraseña con botón de "ojo" para mostrarla u ocultarla (mismo diseño que el login).
import { Eye, EyeOff } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'
import { CLASE_INPUT } from '../ui/estilos'

interface InputPasswordProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> {
  visible: boolean
  onAlternar: () => void
}

export function InputPassword({ visible, onAlternar, ...input }: InputPasswordProps) {
  return (
    <div className="relative">
      <input {...input} type={visible ? 'text' : 'password'} className={`${CLASE_INPUT} pr-10`} />
      <button
        type="button"
        onClick={onAlternar}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-texto-3 transition-colors hover:text-texto focus-visible:outline-2 focus-visible:outline-acento"
      >
        {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  )
}
