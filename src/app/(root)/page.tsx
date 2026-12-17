import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Davi Ursulino", robots: { index: false } };

/** Export estático não tem proxy: escolhe o idioma no cliente e cai em /pt/ sem JavaScript. */
export default function RootRedirect() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/pt/" />
      <script
        dangerouslySetInnerHTML={{
          __html: `location.replace((navigator.language||"").toLowerCase().startsWith("pt")?"/pt/":"/en/")`,
        }}
      />
      <p style={{ padding: 24 }}>
        <Link href="/pt/">Português</Link> · <Link href="/en/">English</Link>
      </p>
    </>
  );
}
