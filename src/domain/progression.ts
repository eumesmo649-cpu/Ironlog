/**
 * Referência visual de progressão de carga.
 *
 * Regra: carga da última execução + incremento configurado do exercício.
 * É SOMENTE uma sugestão exibida na tela. Nunca é aplicada automaticamente
 * aos valores da sessão atual.
 */
export function suggestWeight(
  lastWeightKg: number | null | undefined,
  incrementKg: number | null | undefined,
): number | null {
  if (lastWeightKg == null || incrementKg == null || incrementKg <= 0) return null;
  // Arredonda em 0,25 kg para evitar ruído de ponto flutuante.
  return Math.round((lastWeightKg + incrementKg) * 4) / 4;
}
