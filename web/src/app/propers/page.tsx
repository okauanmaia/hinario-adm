export const metadata = {
  title: "Propers da Missa — Banco de Partituras",
  description:
    "Ferramenta dos Propers da Missa (introitos, gradual, alleluia, offertorium, communio) com canto gregoriano renderizado, calendário tradicional 1962 e Novus Ordo.",
};

// We host an embedded copy of bbloomf/jgabc (public domain) under
// /public/propers/. Embedding it in an iframe keeps our header visible
// above the tool — without an iframe, the static HTML would replace the
// whole document and the user loses the site navigation.
export default function PropersPage() {
  return (
    <div className="-mt-px h-[calc(100dvh-3.75rem)] sm:h-[calc(100dvh-4.5rem)]">
      <iframe
        src="/propers/propers.html"
        title="Propers da Missa"
        className="block w-full h-full border-0 bg-zinc-50"
        // Loosened sandbox: we trust the bundled jgabc copy.
        // (allow-forms is required for the PDF export.)
      />
    </div>
  );
}
