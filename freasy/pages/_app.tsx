import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Link from "next/link";

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <header className="border-b">
        <nav className="mx-auto max-w-3xl px-4 py-3 flex items-center justify-between">
          <Link href="/" className="font-semibold">
            French Daily Words
          </Link>
          <div className="text-xs text-gray-500">
            Personal learning app
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <Component {...pageProps} />
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-3xl px-4 py-4 text-xs text-gray-500">
          Add attribution here if using Wiktionary data.
        </div>
      </footer>
    </>
  );
}
