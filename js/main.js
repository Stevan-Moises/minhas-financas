/* ===================================================================
   PRINCIPAL.JS
   ---------------------------------------------------------------
   Ponto de entrada do aplicativo. Carrega os dados salvos, aplica o
   tema, liga o menu lateral (com um "roteador" simples baseado no
   hash da URL, ex: #metas) e inicializa os outros módulos na ordem
   certa. Também é aqui que mora App.Principal.renderizarTudo(), o
   ponto único que redesenha a tela inteira depois de qualquer mudança
   nos dados (usado por transações, metas e backup).
   =================================================================== */

window.App = window.App || {};

App.Principal = (function () {

  // Nomes de página válidos = os mesmos valores usados em data-pagina no HTML
  const PAGINAS_VALIDAS = ["resumo", "metas", "percentuais", "graficos", "transacoes", "historico", "backup", "feedback"];

  const TITULOS_PAGINAS = {
    resumo: "Resumo",
    metas: "Metas",
    percentuais: "Percentuais",
    graficos: "Gráficos",
    transacoes: "Transações",
    historico: "Histórico",
    backup: "Backup",
    feedback: "Feedback"
  };

  // ---------- TEMA CLARO/ESCURO ----------

  function aplicarTema(tema) {
    document.documentElement.dataset.tema = tema;
    document.getElementById("botao-alternar-tema").setAttribute("aria-pressed", tema === "escuro" ? "true" : "false");
  }

  function alternarTema() {
    const estado = App.Armazenamento.obterEstado();
    const novoTema = estado.tema === "escuro" ? "claro" : "escuro";
    estado.tema = novoTema;
    App.Armazenamento.persistir();
    aplicarTema(novoTema);
    // Os gráficos leem as cores do CSS, então precisam ser redesenhados ao trocar de tema
    App.Graficos.redesenharComTemaAtual();
  }

  // ---------- MENU LATERAL (ROTEADOR POR HASH) ----------

  function obterPaginaDaHash() {
    const hash = window.location.hash.replace("#", "");
    return PAGINAS_VALIDAS.includes(hash) ? hash : "resumo";
  }

  function mostrarPagina(nomePagina) {
    document.querySelectorAll(".pagina").forEach((secao) => {
      const ativa = secao.dataset.pagina === nomePagina;
      secao.hidden = !ativa;
    });

    document.querySelectorAll(".link-navegacao-lateral").forEach((link) => {
      const ativo = link.dataset.paginaLink === nomePagina;
      link.classList.toggle("link-navegacao-lateral--ativo", ativo);
      if (ativo) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    document.getElementById("titulo-pagina-atual").textContent = TITULOS_PAGINAS[nomePagina] || "MinhasFinanças";
    document.title = `${TITULOS_PAGINAS[nomePagina]} — MinhasFinanças`;

    // O gráfico usa <canvas>: se a página de Gráficos estava escondida quando os
    // gráficos foram criados, o tamanho pode ter ficado zerado. Corrige ao entrar na página.
    if (nomePagina === "graficos") {
      requestAnimationFrame(() => App.Graficos.redimensionarGraficos());
    }

    fecharBarraLateralMobile();
    window.scrollTo(0, 0);
  }

  function inicializarRoteador() {
    window.addEventListener("hashchange", () => mostrarPagina(obterPaginaDaHash()));
    mostrarPagina(obterPaginaDaHash());
  }

  // ---------- MENU LATERAL NO CELULAR (GAVETA) ----------

  function abrirBarraLateralMobile() {
    document.getElementById("barra-lateral").classList.add("barra-lateral--aberta");
    document.getElementById("fundo-barra-lateral").hidden = false;
    document.getElementById("botao-menu-mobile").setAttribute("aria-expanded", "true");
  }

  function fecharBarraLateralMobile() {
    document.getElementById("barra-lateral").classList.remove("barra-lateral--aberta");
    document.getElementById("fundo-barra-lateral").hidden = true;
    document.getElementById("botao-menu-mobile").setAttribute("aria-expanded", "false");
  }

  function inicializarBarraLateralMobile() {
    document.getElementById("botao-menu-mobile").addEventListener("click", () => {
      const estaAberta = document.getElementById("barra-lateral").classList.contains("barra-lateral--aberta");
      if (estaAberta) fecharBarraLateralMobile();
      else abrirBarraLateralMobile();
    });
    document.getElementById("fundo-barra-lateral").addEventListener("click", fecharBarraLateralMobile);
  }

  // ---------- ORQUESTRAÇÃO CENTRAL ----------

  // Ponto único de re-renderização: chamado por transactions.js, goals.js e backup.js
  // depois de qualquer mudança nos dados, para manter a tela inteira sincronizada.
  function renderizarTudo() {
    App.Transacoes.renderizarResumo();
    App.Transacoes.renderizarTabelaTransacoes();
    App.Transacoes.renderizarHistorico();
    App.Transacoes.renderizarHistoricoAnos();
    App.Transacoes.renderizarGraficos();
    App.Metas.renderizarListaMetas();
    App.Percentuais.renderizar();
    App.Backup.atualizarIndicador();
  }

  // Mantém o ano do rodapé sempre atualizado, sem precisar editar o HTML todo ano
  function atualizarAnoRodape() {
    const elemento = document.getElementById("rodape-ano-atual");
    if (elemento) elemento.textContent = new Date().getFullYear();
  }

  function inicializar() {
    const estado = App.Armazenamento.carregarEstado();
    aplicarTema(estado.tema || "claro");

    App.Modais.inicializar();
    App.Transacoes.inicializar();
    App.Metas.inicializar();
    App.Backup.inicializar();
    App.Feedback.inicializar();
    inicializarBarraLateralMobile();
    inicializarRoteador();
    atualizarAnoRodape();

    document.getElementById("botao-alternar-tema").addEventListener("click", alternarTema);

    // Primeiro desenha tudo na tela...
    renderizarTudo();

    // ...só depois verifica se é hora de travar a tela pedindo um backup
    App.Backup.verificarLembreteBackup();
  }

  return { inicializar, renderizarTudo };

})();

document.addEventListener("DOMContentLoaded", App.Principal.inicializar);
