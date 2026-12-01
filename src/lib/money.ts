export function pesosToCentavos(pesos: number): number {
  if (!Number.isFinite(pesos)) {
    throw new Error("Invalid peso amount");
  }
  return Math.round(pesos * 100);
}

export function centavosToPesos(centavos: number): number {
  return centavos / 100;
}

export function formatPhp(centavos: number): string {
  const pesos = centavosToPesos(centavos);
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(pesos);
}
