import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Image from "next/image";
import "./globals.css";
import { siteConfig, services } from "@/lib/site-config";
import MobileNav from "@/components/MobileNav";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import WhatsAppFlotante from "@/components/WhatsAppFlotante";
import { businessId } from "@/lib/seo";

/** El sitio es solo claro: así Safari/Chrome no aplican su tema oscuro. */
export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
  },
  // Meta de verificación de Search Console (NEXT_PUBLIC_GSC_VERIFICATION en Vercel).
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } }
    : {}),
};

/** Barra superior: corta y sin «Reserva» (ya tiene su propio botón). */
const headerLinks = [
  { href: "/servicios", label: "Áreas de trabajo" },
  { href: "/evidencia-metodologia", label: "Evidencia" },
  { href: "/quienes-somos", label: "Quiénes Somos" },
  { href: "/blog", label: "Blog" },
  { href: "/packs-tratamiento", label: "Packs" },
  { href: "/sakros-go", label: "Sakros Go" },
  { href: "/comunidad", label: "Comunidad" },
  { href: "/contacto", label: "Contacto" },
];

const navLinks = [
  { href: "/servicios", label: "Áreas de trabajo" },
  { href: "/reserva", label: "Reserva" },
  { href: "/evidencia-metodologia", label: "Evidencia y Metodología" },
  { href: "/quienes-somos", label: "Quiénes Somos" },
  { href: "/blog", label: "Blog" },
  { href: "/packs-tratamiento", label: "Packs" },
  { href: "/sakros-go", label: "Sakros Go" },
  { href: "/comunidad", label: "Comunidad" },
  { href: "/contacto", label: "Contacto" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    "@id": businessId,
    name: siteConfig.name,
    legalName: siteConfig.legalName,
    description: siteConfig.description,
    url: siteConfig.url,
    logo: `${siteConfig.url}/images/logo-sakros-cuadrado.png`,
    image: `${siteConfig.url}/og-image.jpg`,
    telephone: siteConfig.phone,
    email: siteConfig.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address.street,
      addressLocality: siteConfig.address.city,
      addressRegion: siteConfig.address.region,
      addressCountry: siteConfig.address.country,
    },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${siteConfig.address.street}, ${siteConfig.address.city}, Chile`
    )}`,
    openingHoursSpecification: siteConfig.openingHours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    })),
    areaServed: [
      { "@type": "City", name: "Viña del Mar" },
      { "@type": "City", name: "Valparaíso" },
      { "@type": "City", name: "Concón" },
      { "@type": "City", name: "Quilpué" },
    ],
    medicalSpecialty: ["PhysicalTherapy", "Musculoskeletal"],
    availableService: services.map((service) => ({
      "@type": "MedicalTherapy",
      name: service.name,
      url: `${siteConfig.url}/servicios/${service.slug}`,
    })),
    sameAs: [siteConfig.instagram],
  };

  return (
    <html lang="es-CL" className="h-full antialiased">
      <body className="min-h-full flex flex-col text-slate-900 font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center">
              <Image
                src="/images/logo-sakros.png"
                alt="Sakros"
                width={120}
                height={40}
                className="h-11 xl:h-9 w-auto"
                priority
              />
            </Link>
            <nav className="hidden xl:flex flex-1 items-center justify-center gap-x-6 text-sm font-medium text-slate-700">
              {headerLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="whitespace-nowrap py-2 transition-colors hover:text-teal-700"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="flex shrink-0 items-center gap-3">
              <Link
                href="/equipo"
                className="hidden xl:inline-block whitespace-nowrap rounded-full border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50"
              >
                Acceso Profesional
              </Link>
              <Link
                href="/reserva"
                className="hidden xl:inline-block whitespace-nowrap rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
              >
                Reserva tu hora
              </Link>
              <MobileNav />
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 md:grid-cols-3 text-sm text-slate-600">
            <div>
              <p className="font-semibold text-slate-900 mb-2">Sakros</p>
              <p>{siteConfig.address.street}</p>
              <p>
                {siteConfig.address.city}, {siteConfig.address.region}
              </p>
              {siteConfig.openingHours.map((h) => (
                <p key={h.label} className="mt-2 first-of-type:mt-3">
                  {h.label}: {h.opens} – {h.closes}
                </p>
              ))}
            </div>
            <div>
              <p className="font-semibold text-slate-900 mb-2">Contacto</p>
              <p>
                <a href={`tel:${siteConfig.phone}`} className="hover:text-teal-700">
                  {siteConfig.phone}
                </a>
              </p>
              <p>
                <a href={`mailto:${siteConfig.email}`} className="hover:text-teal-700">
                  {siteConfig.email}
                </a>
              </p>
              <p>
                <a
                  href={siteConfig.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-teal-700"
                >
                  @sakros_salud
                </a>
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 mb-2">Navegación</p>
              <ul className="space-y-1">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-teal-700">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200">
            <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-slate-500 space-y-2">
              <p>
                Aviso: la información de este sitio es educativa y no reemplaza una
                evaluación clínica presencial. No constituye diagnóstico ni tratamiento a
                distancia. Ante dolor agudo, una lesión reciente o dudas sobre tu salud,
                consulta directamente con nuestro equipo o con un profesional de salud.
              </p>
              <p>
                © {new Date().getFullYear()} Sakros — {siteConfig.legalName}. Todos los
                derechos reservados.
              </p>
            </div>
          </div>
        </footer>
        <WhatsAppFlotante />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
