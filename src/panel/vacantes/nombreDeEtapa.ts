/**
 * Cómo se nombra una etapa en la configuración de la vacante, si no vale el nombre largo del
 * catálogo: «Perfil Integral» y no «Perfil Integral de Preselección».
 *
 * La usan la tuerca de «Etapas de esta vacante» y las tablas de pesos: una sola lista, para
 * que las dos digan siempre lo mismo.
 */
export const NOMBRE_CORTO_DE_ETAPA: Readonly<Record<string, string>> = {
  PERFIL_INTEGRAL: 'Perfil Integral',
}

/** El nombre corto de la etapa si lo tiene; si no, el que manda el servidor. */
export const nombreDeEtapa = (etapa: { codigo: string; nombre: string }) =>
  NOMBRE_CORTO_DE_ETAPA[etapa.codigo] ?? etapa.nombre
