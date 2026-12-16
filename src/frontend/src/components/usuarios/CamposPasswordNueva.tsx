// "Contraseña" + "Repetir contraseña", compartidos por el alta de usuario y el cambio de contraseña.
// Un solo ojo controla los dos inputs: si mostrás una, querés comparar las dos.
import { useState } from 'react'
import { PASSWORD_MIN } from '../../types'
import type { ErroresPassword } from '../../utils/contrasenias'
import { propsAccesibles } from '../../utils/formularios'
import { Campo } from '../ui/Campo'
import { InputPassword } from './InputPassword'

interface CamposPasswordNuevaProps {
  /** Prefijo de los ids (ej: "usuario-nuevo"), para que el <label> apunte al input correcto. */
  id: string
  etiqueta: string
  password: string
  confirmacion: string
  onPassword: (valor: string) => void
  onConfirmacion: (valor: string) => void
  errores: ErroresPassword
  autoFocus?: boolean
}

export function CamposPasswordNueva({ id, etiqueta, password, confirmacion, onPassword, onConfirmacion, errores, autoFocus }: CamposPasswordNuevaProps) {
  const [visible, setVisible] = useState(false)
  const alternar = () => setVisible((v) => !v)

  return (
    <>
      <Campo etiqueta={etiqueta} htmlFor={`${id}-password`} error={errores.password} ayuda={`Mínimo ${PASSWORD_MIN} caracteres.`}>
        <InputPassword
          {...propsAccesibles(`${id}-password`, errores.password, true)}
          visible={visible}
          onAlternar={alternar}
          value={password}
          onChange={(e) => onPassword(e.target.value)}
          // "new-password": el gestor de contraseñas del navegador ofrece generar una y no autocompleta la tuya.
          autoComplete="new-password"
          maxLength={72}
          autoFocus={autoFocus}
        />
      </Campo>
      <Campo etiqueta="Repetir contraseña" htmlFor={`${id}-confirmacion`} error={errores.confirmacion}>
        <InputPassword
          {...propsAccesibles(`${id}-confirmacion`, errores.confirmacion)}
          visible={visible}
          onAlternar={alternar}
          value={confirmacion}
          onChange={(e) => onConfirmacion(e.target.value)}
          autoComplete="new-password"
          maxLength={72}
        />
      </Campo>
    </>
  )
}
