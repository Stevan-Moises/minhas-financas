/* ===================================================================
   PERCENTUAIS.JS
   ---------------------------------------------------------------
   Mostra como o dinheiro recebido no mês se divide entre investido,
   gasto e saldo (em porcentagem), além do detalhamento de gasto e
   investimento por categoria. Só renderiza — todo cálculo de totais
   já existe em App.Transacoes.
   =================================================================== */

window.App = window.App || {};

App.Percentuais = (function () {

  // Calcula a composição percentual do mês em relação ao total recebido
  function calcularComposicao(chaveMes) {
    const totais = App.Transacoes.calcularTotais(chaveMes);
    const recebido = totais.recebido;

    return {
      recebido,
      investido: totais.investido,
      gasto: totais.gasto,
      saldo: totais.saldo,
      percentualInvestido: App.Utilitarios.calcularPercentual(totais.investido, recebido),
      percentualGasto: App.Utilitarios.calcularPercentual(totais.gasto, recebido),
      percentualSaldo: App.Utilitarios.calcularPercentual(totais.saldo, recebido)
    };
  }

  // Agrupa as transações de um tipo (gasto/investido) por categoria e calcula o
  // percentual de cada categoria dentro do total daquele tipo, já ordenado do maior pro menor
  function obterCategoriasPorTipo(chaveMes, tipo) {
    const estado = App.Armazenamento.obterEstado();
    const mes = estado.meses[chaveMes];
    if (!mes) return [];

    const totalPorCategoria = {};
    let totalGeral = 0;

    mes.transacoes
      .filter((transacao) => transacao.tipo === tipo)
      .forEach((transacao) => {
        const valor = Number(transacao.valor) || 0;
        totalPorCategoria[transacao.categoria] = (totalPorCategoria[transacao.categoria] || 0) + valor;
        totalGeral += valor;
      });

    return Object.keys(totalPorCategoria)
      .map((categoria) => ({
        categoria,
        valor: totalPorCategoria[categoria],
        percentual: App.Utilitarios.calcularPercentual(totalPorCategoria[categoria], totalGeral)
      }))
      .sort((a, b) => b.valor - a.valor);
  }

  function renderizarListaCategorias(idLista, itens) {
    const lista = document.getElementById(idLista);

    if (itens.length === 0) {
      lista.innerHTML = '<li class="texto-informativo">Nenhum lançamento neste mês ainda.</li>';
      return;
    }

    lista.innerHTML = itens.map((item) => `
      <li class="item-barra-categoria">
        <div class="item-barra-categoria__cabecalho">
          <span>${App.Utilitarios.escaparHtml(item.categoria)}</span>
          <span>${App.Utilitarios.formatarPercentual(item.percentual)}</span>
        </div>
        <div class="barra-categoria">
          <div class="barra-categoria__preenchimento" style="width:${App.Utilitarios.limitarEntre(item.percentual, 0, 100)}%"></div>
        </div>
      </li>`).join("");
  }

  function renderizar() {
    const estado = App.Armazenamento.obterEstado();
    const chaveMesAtual = estado.mesAtual;
    const composicao = calcularComposicao(chaveMesAtual);
    const semReceita = composicao.recebido <= 0;

    document.getElementById("estado-vazio-percentuais").hidden = !semReceita;
    document.getElementById("conteudo-percentuais").hidden = semReceita;
    if (semReceita) return;

    document.getElementById("percentual-investido").textContent = App.Utilitarios.formatarPercentual(composicao.percentualInvestido);
    document.getElementById("percentual-gasto").textContent = App.Utilitarios.formatarPercentual(composicao.percentualGasto);
    document.getElementById("percentual-saldo").textContent = App.Utilitarios.formatarPercentual(composicao.percentualSaldo);

    document.getElementById("valor-percentual-investido").textContent = `${App.Utilitarios.formatarMoeda(composicao.investido)} de ${App.Utilitarios.formatarMoeda(composicao.recebido)} recebidos`;
    document.getElementById("valor-percentual-gasto").textContent = `${App.Utilitarios.formatarMoeda(composicao.gasto)} de ${App.Utilitarios.formatarMoeda(composicao.recebido)} recebidos`;
    document.getElementById("valor-percentual-saldo").textContent = `${App.Utilitarios.formatarMoeda(composicao.saldo)} de ${App.Utilitarios.formatarMoeda(composicao.recebido)} recebidos`;

    document.getElementById("cartao-percentual-saldo").classList.toggle("cartao-percentual--negativo", composicao.saldo < 0);

    // Monta a barra empilhada: investido + gasto + saldo, sempre limitada a 100% de largura visual
    const larguraInvestido = App.Utilitarios.limitarEntre(composicao.percentualInvestido, 0, 100);
    const larguraGasto = App.Utilitarios.limitarEntre(composicao.percentualGasto, 0, 100 - larguraInvestido);
    const larguraSaldo = App.Utilitarios.limitarEntre(100 - larguraInvestido - larguraGasto, 0, 100);

    document.getElementById("segmento-investido").style.width = `${larguraInvestido}%`;
    document.getElementById("segmento-gasto").style.width = `${larguraGasto}%`;
    document.getElementById("segmento-saldo").style.width = `${larguraSaldo}%`;

    document.getElementById("barra-percentual-segmentada").setAttribute(
      "aria-label",
      `Do total recebido em ${App.Utilitarios.obterRotuloMes(chaveMesAtual)}: ${App.Utilitarios.formatarPercentual(composicao.percentualInvestido)} investido, ${App.Utilitarios.formatarPercentual(composicao.percentualGasto)} gasto e ${App.Utilitarios.formatarPercentual(composicao.percentualSaldo)} de saldo.`
    );

    renderizarListaCategorias("lista-percentual-gasto", obterCategoriasPorTipo(chaveMesAtual, "gasto"));
    renderizarListaCategorias("lista-percentual-investido", obterCategoriasPorTipo(chaveMesAtual, "investido"));
  }

  return { renderizar };

})();
