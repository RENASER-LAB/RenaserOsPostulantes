/**
 * Cómo se nombra una etapa en la configuración de la vacante, si no vale el nombre largo del
 * catálogo: «Perfil Integral» y no «Perfil Integral de Preselección».
 *
 * Es la regla de la tuerca de «Etapas de esta vacante» (`NOMBRE_EN_LA_TUERCA` en
 * `EtapasDeLaVacante.tsx`); la usan también las tablas de pesos para que las dos digan lo
 * mismo. ⚠️ Si cambia aquí, cambia allí: la tuerca todavía lleva su copia.
 */
export const NOMBRE_CORTO_DE_ETAPA: Readonly<Record<string, string>> = {
  PERFIL_INTEGRAL: 'Perfil Integral',
}

/** El nombre corto de la etapa si lo tiene; si no, el que manda el servidor. */
export const nombreDeEtapa = (etapa: { codigo: string; nombre: string }) =>
  NOMBRE_CORTO_DE_ETAPA[etapa.codigo] ?? etapa.nombre
