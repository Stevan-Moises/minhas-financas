/* ===================================================================
   ARMAZENAMENTO.JS
   ---------------------------------------------------------------
   Responsável por toda a comunicação com o localStorage. Como o app
   não tem um banco de dados de verdade, este módulo É o "banco de
   dados": guarda o estado inteiro em memória (App.Armazenamento.estado)
   e sincroniza com o localStorage a cada mudança.
   =================================================================== */

window.App = window.App || {};

App.Armazenamento = (function () {

  // Chave usada para salvar tudo no localStorage deste navegador
  const CHAVE_LOCALSTORAGE = "minhasFinancas_dadosV1";

  // Categorias disponíveis para cada tipo de transação
  const CATEGORIAS_POR_TIPO = {
    recebido: ["Salário", "Freelance", "Rendimentos", "Presente", "Outros"],
    investido: ["Renda Fixa", "Ações", "Fundos Imobiliários", "Criptomoedas", "Reserva de Emergência", "Outros"],
    gasto: ["Moradia", "Alimentação", "Transporte", "Saúde", "Lazer", "Educação", "Assinaturas", "Outros"]
  };

  // Estado do app, mantido em memória e espelhado no localStorage.
  // Começa vazio e é preenchido por carregarEstado().
  let estado = null;

  // Monta um estado novinho, usado na primeira vez que alguém abre o app neste navegador
  function criarEstadoInicial() {
    const agoraIso = new Date().toISOString();
    const chaveMesAtual = App.Utilitarios.obterChaveMesAtual();

    return {
      instaladoEm: agoraIso,
      ultimoBackup: null,
      tema: "claro",
      mesAtual: chaveMesAtual,
      meses: {
        [chaveMesAtual]: criarMesVazio()
      },
      metas: []
    };
  }

  // Estrutura de um mês recém-criado, sempre "aberto" e sem transações
  function criarMesVazio() {
    return {
      status: "aberto",
      fechadoEm: null,
      transacoes: []
    };
  }

  // Lê o localStorage e carrega (ou cria, se for a primeira vez) o estado do app
  function carregarEstado() {
    const bruto = localStorage.getItem(CHAVE_LOCALSTORAGE);

    if (!bruto) {
      estado = criarEstadoInicial();
      persistir();
      return estado;
    }

    try {
      const dadosSalvos = JSON.parse(bruto);
      // Checagem simples: se faltar algo essencial, tratamos como corrompido
      if (!dadosSalvos || typeof dadosSalvos !== "object" || !dadosSalvos.meses || !dadosSalvos.mesAtual) {
        throw new Error("Estrutura de dados inválida");
      }
      // Migração: quem salvou dados numa versão anterior do app pode não ter o campo "metas"
      if (!Array.isArray(dadosSalvos.metas)) {
        dadosSalvos.metas = [];
      }
      estado = dadosSalvos;
    } catch (erro) {
      console.error("Não foi possível ler os dados salvos, iniciando um estado novo:", erro);
      estado = criarEstadoInicial();
      persistir();
    }

    return estado;
  }

  // Salva o estado atual (inteiro) no localStorage
  function persistir() {
    localStorage.setItem(CHAVE_LOCALSTORAGE, JSON.stringify(estado));
  }

  // Devolve a referência do estado em memória, para os outros módulos lerem e alterarem
  function obterEstado() {
    return estado;
  }

  // Substitui o estado inteiro (usado na importação de backup)
  function substituirEstado(novoEstado) {
    if (!Array.isArray(novoEstado.metas)) {
      novoEstado.metas = [];
    }
    estado = novoEstado;
    persistir();
  }

  // Atalho para pegar os dados do mês em edição
  function obterMesAtual() {
    return estado.meses[estado.mesAtual];
  }

  // Garante que exista um "balde" de dados para a chave de mês informada
  function garantirMes(chaveMes) {
    if (!estado.meses[chaveMes]) {
      estado.meses[chaveMes] = criarMesVazio();
    }
    return estado.meses[chaveMes];
  }

  return {
    CHAVE_LOCALSTORAGE,
    CATEGORIAS_POR_TIPO,
    carregarEstado,
    persistir,
    obterEstado,
    substituirEstado,
    obterMesAtual,
    garantirMes,
    criarMesVazio,
    criarEstadoInicial
  };

})();
