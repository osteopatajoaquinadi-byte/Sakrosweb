import { avisoBono13Norte, cuentaTransferencia, pagoSoloTransferencia, sessionPrices } from "@/lib/site-config";

// Mensaje de WhatsApp que la secretaria envía al paciente de un servicio con
// pago previo (ej. traumatología): el mismo contenido del correo de confirmación.
export function mensajePagoPrevio(b: {
  nombre: string;
  servicio: string;
  servicioSlug: string;
  profesional: string;
  fecha: string;
  hora: string;
}): string | null {
  if (!pagoSoloTransferencia.has(b.servicioSlug)) return null;
  const cuenta = cuentaTransferencia(b.servicioSlug);
  const primerNombre = b.nombre.trim().split(/\s+/)[0] ?? "";
  return [
    `Hola ${primerNombre}, te escribimos de Sakros. Tu hora de ${b.servicio} con ${b.profesional} quedó reservada para el ${b.fecha} a las ${b.hora}.`,
    "",
    "Para confirmarla, envíanos por este WhatsApp la foto de tu bono Fonasa o el comprobante de transferencia, al menos 48 horas antes de tu hora.",
    "",
    `*Importante:* ${avisoBono13Norte}`,
    "",
    "*Datos para transferir:*",
    ...(cuenta
      ? [
          cuenta.holder,
          `RUT: ${cuenta.rut}`,
          cuenta.bank,
          `N° de cuenta: ${cuenta.number}`,
          ...(cuenta.email ? [`Correo: ${cuenta.email}`] : []),
        ]
      : ["Te enviamos los datos en un momento."]),
    `Monto: ${sessionPrices[b.servicioSlug] ?? ""}`,
  ].join("\n");
}

// Número para wa.me: solo dígitos, con 56 si viene sin código de país.
export function numeroWhatsApp(telefono: string): string {
  const d = telefono.replace(/\D/g, "");
  return d.length === 9 && d.startsWith("9") ? `56${d}` : d;
}
