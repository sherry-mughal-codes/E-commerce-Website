export function normalizePakistanWhatsApp(value: string | null | undefined): string {
  let digits = (value || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("92")) return digits;
  digits = digits.replace(/^0+/, "");
  return digits ? `92${digits}` : "";
}

export function whatsappLink(value: string | null | undefined, message: string): string {
  const number = normalizePakistanWhatsApp(value);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : "";
}
