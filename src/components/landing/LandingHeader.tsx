"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

const LINKS = [
  { href: "#sobre", rotulo: "Sobre" },
  { href: "#modulos", rotulo: "Módulos" },
  { href: "#perguntas-frequentes", rotulo: "Perguntas" },
  { href: "#contacto", rotulo: "Contacto" },
];

/** Cabeçalho fixo da landing. Só ele precisa de estado (menu móvel). */
export default function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-950/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Image src="/images/logo/logo-icon.svg" alt="Spuri" width={30} height={30} />
          <span className="text-lg font-bold text-gray-800 dark:text-white/90">Spuri</span>
        </Link>

        <nav
          aria-label="Principal"
          className="hidden items-center gap-7 text-sm lg:text-base font-medium text-gray-600 dark:text-gray-300 md:flex"
        >
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-brand-500">
              {link.rotulo}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/instituicoes/cadastrar"
            className="hidden rounded-xl border border-brand-500 px-4 py-2 text-sm lg:text-base font-semibold text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 sm:inline-flex"
          >
            Cadastrar instituição
          </Link>
          <Link
            href="/login"
            className="rounded-xl bg-brand-500 px-4 py-2 text-sm lg:text-base font-semibold text-white hover:bg-brand-600"
          >
            Entrar
          </Link>
          <button
            type="button"
            className="rounded-lg border border-gray-200 p-2 dark:border-gray-800 md:hidden"
            aria-label="Abrir menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="block h-0.5 w-5 bg-gray-700 dark:bg-gray-200" />
            <span className="mt-1 block h-0.5 w-5 bg-gray-700 dark:bg-gray-200" />
            <span className="mt-1 block h-0.5 w-5 bg-gray-700 dark:bg-gray-200" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Principal (móvel)"
          className="grid gap-3 border-t border-gray-200 px-4 py-4 text-sm lg:text-base font-medium dark:border-gray-800 md:hidden"
        >
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.rotulo}
            </a>
          ))}
          <Link href="/instituicoes/cadastrar" onClick={() => setMenuOpen(false)} className="text-brand-500">
            Cadastrar instituição
          </Link>
        </nav>
      )}
    </header>
  );
}
