// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RegrasAutomaticas from "./RegrasAutomaticas";
import SmsAgendados from "./SmsAgendados";
import { descreverQuando, partesDeLuanda, textoDoEstado } from "@/lib/comunicacao/envios-marcados";

const { regras, agendados } = vi.hoisted(() => ({
  regras: { listar: vi.fn(), criar: vi.fn(), atualizar: vi.fn(), mudarEstado: vi.fn(), apagar: vi.fn(), execucoes: vi.fn() },
  agendados: { listar: vi.fn(), criar: vi.fn(), atualizar: vi.fn(), cancelar: vi.fn() },
}));

vi.mock("@/lib/api/modulos-service", () => ({
  regrasSmsService: () => regras,
  agendamentoSmsService: agendados,
  envioSmsService: { previa: vi.fn(), enviar: vi.fn() },
}));
vi.mock("@/lib/api/services", () => ({
  academiaService: {
    listarCursos: () => Promise.resolve({ cursos: [] }),
    listarTurmas: () => Promise.resolve({ turmas: [] }),
    listarMaterias: () => Promise.resolve({ materias: [] }),
    listarServicosAcademia: () => Promise.resolve({ atividades: [] }),
  },
}));

const regra = {
  id: "r1",
  nome: "Reunião",
  gatilho: "diaria",
  quando: { hora: "09:00" },
  texto: "Bom dia",
  publico: { filtros: { tipos: ["estudante"] } },
  ativa: true,
  proxima_execucao: null,
  ultima_execucao: null,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("RegrasAutomaticas", () => {
  it("quem só consulta não tem botões de alteração", async () => {
    regras.listar.mockResolvedValue([regra]);
    render(<RegrasAutomaticas dono="academia" podeGerir={false} />);
    await screen.findByText("Reunião · Ativa");
    expect(screen.queryByText("Nova mensagem automática")).toBeNull();
    expect(screen.queryByText("Pausar")).toBeNull();
  });

  it("pausar envia o estado contrário", async () => {
    regras.listar.mockResolvedValue([regra]);
    regras.mudarEstado.mockResolvedValue(undefined);
    render(<RegrasAutomaticas dono="academia" podeGerir />);
    fireEvent.click(await screen.findByText("Pausar"));
    await waitFor(() => expect(regras.mudarEstado).toHaveBeenCalledWith("r1", false));
  });

  it("apagar só depois de confirmar", async () => {
    regras.listar.mockResolvedValue([regra]);
    render(<RegrasAutomaticas dono="academia" podeGerir />);
    fireEvent.click(await screen.findByText("Apagar"));
    fireEvent.click(await screen.findByText("Cancelar"));
    expect(regras.apagar).not.toHaveBeenCalled();
  });
});

describe("SmsAgendados", () => {
  it("só se altera o que ainda está agendado, e o motivo interno não aparece", async () => {
    const base = { executar_em: "2027-02-01T08:00:00Z", publico: { filtros: { tipos: [] } }, total_sms: 0 };
    agendados.listar.mockResolvedValue([
      { ...base, id: "a", texto: "Por enviar", estado: "agendado", motivo: null },
      { ...base, id: "b", texto: "Sem cota", estado: "falhou", motivo: "nao_enviado" },
    ]);
    render(<SmsAgendados podeAgir />);
    await screen.findByText("Por enviar");
    expect(screen.getAllByText("Alterar")).toHaveLength(1);
    expect(screen.getByText("01/02/2027 09:00 · Não enviado")).toBeTruthy();
  });
});

describe("datas e textos dos envios marcados", () => {
  it("usa o fuso de Luanda", () => {
    expect(partesDeLuanda("2026-12-31T23:30:00Z")).toEqual({ data: "2027-01-01", hora: "00:30" });
    expect(descreverQuando("data_fixa", { hora: "09:00", dia_mes: 5, mes: 3 })).toBe("Todo ano numa data: 05/03, às 09:00");
    expect(textoDoEstado("falhou", "publico_invalido")).toBe("Falhou");
  });
});
