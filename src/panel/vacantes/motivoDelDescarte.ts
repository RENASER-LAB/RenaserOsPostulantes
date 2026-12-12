/**
 * El motivo de un descarte es opcional en la pantalla (12/12/2026), pero el backend exige uno
 * en toda transición hecha por una persona (`@NotBlank` y `MaquinaEstados`). Si no se escribe,
 * se manda este, que es lo que se leerá en el historial.
 */
export const SIN_MOTIVO_ESCRITO = 'Sin motivo escrito'

export const motivoDelDescarte = (escrito: string) => escrito.trim() || SIN_MOTIVO_ESCRITO
