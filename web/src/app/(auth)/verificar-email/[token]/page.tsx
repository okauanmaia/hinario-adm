import Link from "next/link";
import { verifyEmailAction } from "../../actions";

export default async function VerifyEmailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await verifyEmailAction(token);

  const messages = {
    ok: {
      title: "E-mail confirmado!",
      body: "Sua conta agora pode subir partituras. Você pode voltar ao hinário.",
      tone: "success" as const,
    },
    invalid: {
      title: "Link inválido",
      body: "Este link não existe ou já foi usado. Solicite um novo no seu perfil.",
      tone: "error" as const,
    },
    expired: {
      title: "Link expirado",
      body: "Este link de confirmação expirou. Entre no seu perfil para enviar um novo.",
      tone: "error" as const,
    },
  }[result];

  const colors =
    messages.tone === "success"
      ? "border-green-200 bg-green-50 text-green-800"
      : "border-red-200 bg-red-50 text-red-800";

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <div className={`rounded-lg border p-6 ${colors}`}>
        <h1 className="text-xl font-semibold mb-2">{messages.title}</h1>
        <p className="text-sm">{messages.body}</p>
        <p className="mt-4">
          <Link href="/" className="underline">
            Voltar ao hinário
          </Link>
        </p>
      </div>
    </div>
  );
}
