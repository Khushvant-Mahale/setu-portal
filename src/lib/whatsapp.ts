export function buildBrandedMessage(message: string, senderName: string | null | undefined) {
  const sender = (senderName ?? '').trim();
  if (!sender) {
    return message;
  }

  // Keep branding simple and consistent for copy + WhatsApp deep links.
  return `${message}\n\n— ${sender}`;
}

export function buildWhatsAppDeepLink(mobile10: string, message: string) {
  const digits = mobile10.replace(/\D/g, '');
  const safe = digits.length === 10 ? digits : mobile10;
  return `https://wa.me/91${safe}?text=${encodeURIComponent(message)}`;
}

