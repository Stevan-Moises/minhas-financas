/* ===================================================================
   UTILITARIOS.JS
   ---------------------------------------------------------------
   Funções pequenas e reaproveitáveis, sem estado próprio, usadas
   pelos outros módulos do app. Tudo fica pendurado em "window.App"
   para não sujar o escopo global com várias variáveis soltas.
   =================================================================== */

// Cria o objeto global do aplicativo, caso ainda não exista
window.App = window.App || {};

App.Utilitarios = (function () {

  // Nomes dos meses em português, usados para montar rótulos como "Julho de 2026"
  const NOMES_MESES = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  // Formata um número para o padrão de moeda brasileiro, ex: 1234.5 -> "R$ 1.234,50"
  function formatarMoeda(valor) {
    const numero = Number(valor) || 0;
    return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // Converte uma data no formato "AAAA-MM-DD" para o formato "DD/MM/AAAA"
  function formatarDataBr(dataIso) {
    if (!dataIso) return "—";
    const [ano, mes, dia] = dataIso.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  // Retorna a chave do mês (formato "AAAA-MM") a partir de um objeto Date
  function obterChaveMes(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    return `${ano}-${mes}`;
  }

  // Retorna a chave do mês de hoje
  function obterChaveMesAtual() {
    return obterChaveMes(new Date());
  }

  // Transforma a chave "2026-07" no rótulo amigável "Julho de 2026"
  function obterRotuloMes(chaveMes) {
    const [ano, mes] = chaveMes.split("-").map(Number);
    return `${NOMES_MESES[mes - 1]} de ${ano}`;
  }

  // Dada a chave "2026-07", devolve a chave do mês seguinte: "2026-08"
  function obterProximaChaveMes(chaveMes) {
    const [ano, mes] = chaveMes.split("-").map(Number);
    const data = new Date(ano, mes, 1); // mes (0-indexado) já aponta para o próximo mês
    return obterChaveMes(data);
  }

  // Extrai o ano (string "2026") a partir de uma chave de mês "2026-07"
  function obterAnoDaChaveMes(chaveMes) {
    return chaveMes.split("-")[0];
  }

  // Compara duas chaves de mês no formato "AAAA-MM" (para ordenar o histórico)
  function compararChavesMes(chaveA, chaveB) {
    return chaveA.localeCompare(chaveB);
  }

  // Gera um identificador simples e único o bastante para uso local (não precisa de UUID de verdade)
  function gerarId(prefixo) {
    return `${prefixo}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // Calcula quantos dias corridos se passaram entre duas datas em formato ISO
  function diasEntre(dataInicioIso, dataFimIso) {
    const inicio = new Date(dataInicioIso);
    const fim = new Date(dataFimIso);
    const diferencaMs = fim.getTime() - inicio.getTime();
    return Math.floor(diferencaMs / (1000 * 60 * 60 * 24));
  }

  // Retorna a data de hoje no formato "AAAA-MM-DD", usado para preencher campos <input type="date">
  function obterDataHojeIso() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }

  // Escapa texto antes de inserir no HTML, evitando que uma descrição digitada
  // pelo usuário quebre a página ou injete código
  function escaparHtml(texto) {
    const div = document.createElement("div");
    div.textContent = String(texto);
    return div.innerHTML;
  }

  // Capitaliza a primeira letra de uma palavra (ex: "recebido" -> "Recebido")
  function capitalizar(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  // Limita um número entre um mínimo e um máximo (usado nas barras de progresso)
  function limitarEntre(numero, minimo, maximo) {
    return Math.min(Math.max(numero, minimo), maximo);
  }

  // Formata um número como porcentagem inteira, ex: 42.7 -> "43%"
  function formatarPercentual(numero) {
    return `${Math.round(numero)}%`;
  }

  // Calcula "quanto de 'parte' representa em porcentagem de 'total'", protegendo contra divisão por zero
  function calcularPercentual(parte, total) {
    if (!total || total <= 0) return 0;
    return (parte / total) * 100;
  }

  // Expõe apenas o que os outros módulos precisam usar
  return {
    formatarMoeda,
    formatarDataBr,
    obterChaveMes,
    obterChaveMesAtual,
    obterRotuloMes,
    obterProximaChaveMes,
    obterAnoDaChaveMes,
    compararChavesMes,
    gerarId,
    diasEntre,
    obterDataHojeIso,
    escaparHtml,
    capitalizar,
    limitarEntre,
    formatarPercentual,
    calcularPercentual
  };

})();
