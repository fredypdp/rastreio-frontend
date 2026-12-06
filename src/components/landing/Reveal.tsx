"use client";

import React from "react";
import { motion } from "framer-motion";

/**
 * Reveal
 * ------
 * Envolve um bloco renderizado no servidor com a mesma animação de entrada
 * (fade + subida) que a landing já usava. O conteúdo do bloco continua a vir
 * no HTML inicial — só o movimento é feito no navegador —, por isso
 * motores de busca e IAs leem o texto mesmo sem executar JavaScript.
 *
 * `quando="montagem"` anima logo ao carregar (topo da página);
 * `quando="visivel"` anima quando o bloco entra no ecrã.
 */
export default function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.5,
  y = 24,
  escala = 1,
  amount = 0.3,
  quando = "visivel",
  elevar = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  /** Escala inicial (ex.: 0.97 para um zoom suave ao aparecer). */
  escala?: number;
  amount?: number;
  quando?: "montagem" | "visivel";
  /** Sobe 4 px ao passar o rato (cartões em destaque). */
  elevar?: boolean;
}) {
  const hidden = { opacity: 0, y, scale: escala };
  const show = { opacity: 1, y: 0, scale: 1 };

  return (
    <motion.div
      data-reveal
      className={className}
      initial={hidden}
      {...(quando === "montagem"
        ? { animate: show }
        : { whileInView: show, viewport: { once: true, amount } })}
      transition={{ duration, delay }}
      whileHover={elevar ? { y: -4, transition: { duration: 0.1, ease: "easeOut" } } : undefined}
    >
      {children}
    </motion.div>
  );
}
