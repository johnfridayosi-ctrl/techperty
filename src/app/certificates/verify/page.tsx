import { redirect } from "next/navigation";

export default async function CertificatesVerifyRedirect({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const resolved = await searchParams;
  const id = resolved?.id ? `?id=${encodeURIComponent(resolved.id)}` : "";
  redirect(`/verify-certificate${id}`);
}

