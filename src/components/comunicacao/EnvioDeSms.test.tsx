// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import EnvioDeSms from "./EnvioDeSms";

const previa = vi.fn();
const enviar = vi.fn();
const atualizar = vi.fn();

vi.mock("@/lib/api/modulos-service", () => ({ envioSmsService: { previa: (p: unknown) => previa(p), enviar: (p: unknown) => enviar(p) }, agendamentoSmsService: { atualizar: (id: string, p: unknown) => atualizar(id, p) } }));
vi.mock("@/lib/api/services", () => ({
  academiaService: {
    listarCursos: () => Promise.resolve({ cursos: [] }),
    listarTurmas: () => Promise.resolve({ turmas: [] }),
    listarMaterias: () => Promise.resolve({ materias: [] }),
    listarServicosAcademia: () => Promise.resolve({ atividades: [] }),
  },
}));

const dados = {
  total_usuarios: 1,
  total_sms: 1,
  total_ignorados: 0,
  usuarios: [],
  destinatarios: [{ tipo: "encarregado", id: "1", nome: "Ana", telefone: "923000111", texto: "Ola Ana" }],
  ignorados: [],
  cota_disponivel: 10,
  limite_diario: { teto: 100, usados: 0, restante: 100 },
  confirmacao: "abc",
  pode_enviar: true,
  motivo: "",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("EnvioDeSms", () => {
  const escrever = (t: string) => fireEvent.change(screen.getByLabelText("Mensagem"), { target: { value: t } });

  it("só envia depois da prévia e repete com o mesmo envio_id", async () => {
    previa.mockResolvedValue(dados);
    enviar.mockRejectedValueOnce(new Error("rede")).mockResolvedValue({ enfileirados: 1, ignorados: 0, repetido: false });
    render(<EnvioDeSms />);
    expect(screen.queryByText(/Confirmar e enviar/)).toBeNull();

    escrever("Ola [usuario.nome]");
    fireEvent.click(screen.getByText("Ver prévia"));
    fireEvent.click(await screen.findByText("Confirmar e enviar 1 SMS"));
    await screen.findByText("Erro");
    fireEvent.click(screen.getByText("Confirmar e enviar 1 SMS"));
    await screen.findByText("1 SMS na fila de envio.");

    expect(previa).toHaveBeenCalledTimes(1);
    const [primeiro, segundo] = enviar.mock.calls.map((c) => c[0]);
    expect(primeiro.confirmacao).toBe("abc");
    expect(primeiro.envio_id).toBeTruthy();
    expect(segundo.envio_id).toBe(primeiro.envio_id);
  });

  it("mudar o texto obriga a ver a prévia outra vez", async () => {
    previa.mockResolvedValue(dados);
    render(<EnvioDeSms />);
    escrever("Ola");
    fireEvent.click(screen.getByText("Ver prévia"));
    await screen.findByText("Confirmar e enviar 1 SMS");
    escrever("Outro texto");
    await waitFor(() => expect(screen.queryByText("Confirmar e enviar 1 SMS")).toBeNull());
    expect(enviar).not.toHaveBeenCalled();
  });

  it("alterar um agendamento guarda a data de Luanda e não envia já, mesmo sem cota agora", async () => {
    previa.mockResolvedValue({ ...dados, pode_enviar: false, motivo: "sem cota" });
    atualizar.mockResolvedValue(undefined);
    render(
      <EnvioDeSms
        agendamento={{ id: "a1", executar_em: "2027-02-01T08:00:00Z", texto: "Ola", publico: { filtros: { tipos: ["encarregado"] } }, estado: "agendado", motivo: null, total_sms: 0 }}
      />,
    );
    fireEvent.click(screen.getByText("Ver prévia"));
    fireEvent.click(await screen.findByText("Guardar alteração"));
    await screen.findByText("Agendamento alterado.");
    expect(atualizar).toHaveBeenCalledWith("a1", expect.objectContaining({ texto: "Ola", executar_em: "2027-02-01T09:00" }));
    expect(enviar).not.toHaveBeenCalled();
  });
});
