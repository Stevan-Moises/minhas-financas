/* ===================================================================
   GRAFICOS.JS
   ---------------------------------------------------------------
   Desenha os dois gráficos do app usando a biblioteca Chart.js:
   1) Distribuição do mês (rosca): recebido x investido x gasto
   2) Evolução mensal (linha): comparação entre os meses do histórico
   Este módulo só desenha o que recebe pronto — quem calcula os
   totais é o módulo de transações.
   =================================================================== */

window.App = window.App || {};

App.Graficos = (function () {

  let instanciaDistribuicao = null;

  // Guarda os últimos dados usados, para poder redesenhar com as cores
  // certas quando o usuário troca de tema claro/escuro
  let ultimosDadosDistribuicao = null;
  let ultimosDadosEvolucao = null;
  let ultimosDadosEvolucaoAnual = null;

  // Lê as cores atuais direto das variáveis CSS, assim os gráficos
  // sempre acompanham o tema (claro ou escuro) automaticamente
  function obterCoresDoTema() {
    const estilos = getComputedStyle(document.documentElement);
    return {
      texto: estilos.getPropertyValue("--cor-texto").trim(),
      textoSuave: estilos.getPropertyValue("--cor-texto-suave").trim(),
      borda: estilos.getPropertyValue("--cor-borda").trim(),
      recebido: estilos.getPropertyValue("--cor-recebido").trim(),
      investido: estilos.getPropertyValue("--cor-investido").trim(),
      gasto: estilos.getPropertyValue("--cor-gasto").trim(),
      destaque: estilos.getPropertyValue("--cor-destaque").trim()
    };
  }

  // ---------- GRÁFICO DE DISTRIBUIÇÃO (ROSCA) ----------
  function atualizarDistribuicao(totais) {
    ultimosDadosDistribuicao = totais;

    const canvas = document.getElementById("grafico-distribuicao-mes");
    const estadoVazio = document.getElementById("estado-vazio-grafico-distribuicao");
    const somaTotal = totais.recebido + totais.investido + totais.gasto;

    if (somaTotal <= 0) {
      canvas.closest(".area-canvas").hidden = true;
      estadoVazio.hidden = false;
      if (instanciaDistribuicao) {
        instanciaDistribuicao.destroy();
        instanciaDistribuicao = null;
      }
      return;
    }

    canvas.closest(".area-canvas").hidden = false;
    estadoVazio.hidden = true;

    const cores = obterCoresDoTema();
    const dados = {
      labels: ["Recebido", "Investido", "Gasto"],
      datasets: [{
        data: [totais.recebido, totais.investido, totais.gasto],
        backgroundColor: [cores.recebido, cores.investido, cores.gasto],
        borderColor: cores.texto === "" ? "#fff" : getComputedStyle(document.documentElement).getPropertyValue("--cor-superficie"),
        borderWidth: 2,
        hoverOffset: 6
      }]
    };

    const opcoes = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: cores.texto, font: { family: "Inter", size: 12.5 }, padding: 16 }
        },
        tooltip: {
          callbacks: {
            label: (contexto) => ` ${contexto.label}: ${App.Utilitarios.formatarMoeda(contexto.parsed)}`
          }
        }
      }
    };

    if (instanciaDistribuicao) {
      instanciaDistribuicao.data = dados;
      instanciaDistribuicao.options = opcoes;
      instanciaDistribuicao.update();
    } else {
      instanciaDistribuicao = new Chart(canvas, { type: "doughnut", data: dados, options: opcoes });
    }
  }

  // ---------- GRÁFICO DE EVOLUÇÃO (BARRAS + LINHA DE SALDO) ----------
  // Optamos por um gráfico combinado: barras agrupadas mostram a composição
  // de cada período (recebido/investido/gasto) e uma linha por cima mostra a
  // tendência do saldo — assim dá pra entender "o que aconteceu" em cada mês
  // (ou ano) e "para onde as coisas estão indo" num único olhar. A mesma
  // função monta tanto o gráfico mensal quanto o anual, só muda os dados e o canvas.
  const instanciasEvolucao = new Map();

  function montarGraficoEvolucao(idCanvas, idEstadoVazio, periodos, chaveInstancia) {
    const canvas = document.getElementById(idCanvas);
    const estadoVazio = document.getElementById(idEstadoVazio);
    let instancia = instanciasEvolucao.get(chaveInstancia) || null;

    if (!periodos || periodos.length < 2) {
      canvas.closest(".area-canvas").hidden = true;
      estadoVazio.hidden = false;
      if (instancia) {
        instancia.destroy();
        instanciasEvolucao.delete(chaveInstancia);
      }
      return;
    }

    canvas.closest(".area-canvas").hidden = false;
    estadoVazio.hidden = true;

    const cores = obterCoresDoTema();
    const dados = {
      labels: periodos.map((periodo) => periodo.rotulo),
      datasets: [
        {
          type: "bar",
          label: "Recebido",
          data: periodos.map((periodo) => periodo.recebido),
          backgroundColor: cores.recebido,
          borderRadius: 4,
          order: 2
        },
        {
          type: "bar",
          label: "Investido",
          data: periodos.map((periodo) => periodo.investido),
          backgroundColor: cores.investido,
          borderRadius: 4,
          order: 2
        },
        {
          type: "bar",
          label: "Gasto",
          data: periodos.map((periodo) => periodo.gasto),
          backgroundColor: cores.gasto,
          borderRadius: 4,
          order: 2
        },
        {
          type: "line",
          label: "Saldo",
          data: periodos.map((periodo) => periodo.saldo),
          borderColor: cores.destaque,
          backgroundColor: cores.destaque,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.3,
          fill: false,
          order: 1
        }
      ]
    };

    const opcoes = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { position: "bottom", labels: { color: cores.texto, font: { family: "Inter", size: 12.5 }, padding: 16 } },
        tooltip: {
          callbacks: {
            label: (contexto) => ` ${contexto.dataset.label}: ${App.Utilitarios.formatarMoeda(contexto.parsed.y)}`
          }
        }
      },
      scales: {
        x: { ticks: { color: cores.textoSuave }, grid: { display: false } },
        y: {
          ticks: { color: cores.textoSuave, callback: (valor) => App.Utilitarios.formatarMoeda(valor) },
          grid: { color: cores.borda }
        }
      }
    };

    if (instancia) {
      instancia.data = dados;
      instancia.options = opcoes;
      instancia.update();
    } else {
      instancia = new Chart(canvas, { type: "bar", data: dados, options: opcoes });
      instanciasEvolucao.set(chaveInstancia, instancia);
    }
  }

  // "meses" é um array ordenado cronologicamente: [{ rotulo, recebido, investido, gasto, saldo }, ...]
  function atualizarEvolucao(meses) {
    ultimosDadosEvolucao = meses;
    montarGraficoEvolucao("grafico-evolucao-mensal", "estado-vazio-grafico-evolucao", meses, "mensal");
  }

  // "anos" é um array ordenado cronologicamente: [{ rotulo, recebido, investido, gasto, saldo }, ...]
  function atualizarEvolucaoAnual(anos) {
    ultimosDadosEvolucaoAnual = anos;
    montarGraficoEvolucao("grafico-evolucao-anual", "estado-vazio-grafico-evolucao-anual", anos, "anual");
  }

  // Redesenha os gráficos com as cores do tema atual (chamado ao trocar claro/escuro)
  function redesenharComTemaAtual() {
    if (ultimosDadosDistribuicao) atualizarDistribuicao(ultimosDadosDistribuicao);
    if (ultimosDadosEvolucao) atualizarEvolucao(ultimosDadosEvolucao);
    if (ultimosDadosEvolucaoAnual) atualizarEvolucaoAnual(ultimosDadosEvolucaoAnual);
  }

  // Como a página de Gráficos pode estar escondida (display:none) quando os gráficos
  // são criados, o Chart.js às vezes calcula altura/largura zeradas. Chamamos isso
  // sempre que o usuário navega até a página de Gráficos, para os canvases se ajustarem.
  function redimensionarGraficos() {
    if (instanciaDistribuicao) instanciaDistribuicao.resize();
    instanciasEvolucao.forEach((instancia) => instancia.resize());
  }

  return { atualizarDistribuicao, atualizarEvolucao, atualizarEvolucaoAnual, redesenharComTemaAtual, redimensionarGraficos };

})();
