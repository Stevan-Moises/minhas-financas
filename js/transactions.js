/* ===================================================================
   TRANSACOES.JS
   ---------------------------------------------------------------
   O coração do app: cadastrar, editar e excluir transações, calcular
   totais, fechar e reabrir meses, e renderizar tudo isso na tela
   (resumo, tabela, histórico e gráficos).
   =================================================================== */

window.App = window.App || {};

App.Transacoes = (function () {

  // Qual filtro de tipo está ativo na lista de transações do mês ("todos", "recebido"...)
  let filtroAtivo = "todos";

  // ---------- CÁLCULOS ----------

  // Soma as transações de um mês por tipo e calcula o saldo (recebido - investido - gasto)
  function calcularTotais(chaveMes) {
    const estado = App.Armazenamento.obterEstado();
    const mes = estado.meses[chaveMes];
    const totais = { recebido: 0, investido: 0, gasto: 0 };

    if (mes) {
      mes.transacoes.forEach((transacao) => {
        totais[transacao.tipo] += Number(transacao.valor) || 0;
      });
    }

    totais.saldo = totais.recebido - totais.investido - totais.gasto;
    return totais;
  }

  // Soma os totais de todos os meses de um ano (ex: "2026"), somando os totais mensais
  function calcularTotaisAno(ano) {
    const estado = App.Armazenamento.obterEstado();
    const totais = { recebido: 0, investido: 0, gasto: 0 };

    Object.keys(estado.meses)
      .filter((chave) => App.Utilitarios.obterAnoDaChaveMes(chave) === ano)
      .forEach((chave) => {
        const totaisDoMes = calcularTotais(chave);
        totais.recebido += totaisDoMes.recebido;
        totais.investido += totaisDoMes.investido;
        totais.gasto += totaisDoMes.gasto;
      });

    totais.saldo = totais.recebido - totais.investido - totais.gasto;
    return totais;
  }

  // Lista os anos (strings, ex: ["2025","2026"]) que têm pelo menos um mês registrado, em ordem
  function obterAnosComDados() {
    const estado = App.Armazenamento.obterEstado();
    const anos = new Set(Object.keys(estado.meses).map(App.Utilitarios.obterAnoDaChaveMes));
    return Array.from(anos).sort();
  }

  // Lista as chaves de mês (ex: "2026-07") que pertencem a um ano, ordenadas cronologicamente
  function obterMesesDoAno(ano) {
    const estado = App.Armazenamento.obterEstado();
    return Object.keys(estado.meses)
      .filter((chave) => App.Utilitarios.obterAnoDaChaveMes(chave) === ano)
      .sort((a, b) => a.localeCompare(b));
  }

  // ---------- FORMULÁRIO DE TRANSAÇÃO (NOVA / EDITAR) ----------

  // Preenche o select de categoria de acordo com o tipo escolhido (recebido/investido/gasto)
  function popularCategorias(tipo) {
    const select = document.getElementById("campo-categoria-transacao");
    const categorias = App.Armazenamento.CATEGORIAS_POR_TIPO[tipo] || [];
    select.innerHTML = categorias
      .map((categoria) => `<option value="${categoria}">${categoria}</option>`)
      .join("");
  }

  // Só faz sentido vincular a uma meta quando a transação é um investimento — e só
  // se existir alguma meta de investimento (do mês atual) ou objetivo acumulado
  // para vincular. Se não houver nenhuma opção, o campo inteiro fica escondido.
  function alternarCampoMetaTransacao(tipo) {
    const grupo = document.getElementById("grupo-meta-transacao");
    const select = document.getElementById("campo-meta-transacao");

    if (tipo !== "investido") {
      grupo.hidden = true;
      return;
    }

    const { investimento, acumulado } = App.Metas.obterMetasVinculaveis();

    if (investimento.length === 0 && acumulado.length === 0) {
      grupo.hidden = true;
      return;
    }

    let opcoesHtml = '<option value="">Nenhuma meta específica</option>';
    if (investimento.length > 0) {
      opcoesHtml += `<optgroup label="Metas de investimento">${investimento
        .map((meta) => `<option value="${meta.id}">${App.Utilitarios.escaparHtml(meta.titulo)}</option>`)
        .join("")}</optgroup>`;
    }
    if (acumulado.length > 0) {
      opcoesHtml += `<optgroup label="Objetivos acumulados">${acumulado
        .map((meta) => `<option value="${meta.id}">${App.Utilitarios.escaparHtml(meta.titulo)}</option>`)
        .join("")}</optgroup>`;
    }

    select.innerHTML = opcoesHtml;
    grupo.hidden = false;
  }

  function esconderErroFormulario() {
    const elemento = document.getElementById("mensagem-erro-formulario-transacao");
    elemento.hidden = true;
    elemento.textContent = "";
  }

  function mostrarErroFormulario(mensagem) {
    const elemento = document.getElementById("mensagem-erro-formulario-transacao");
    elemento.hidden = false;
    elemento.textContent = mensagem;
  }

  function abrirFormularioNovo() {
    document.getElementById("titulo-modal-transacao").textContent = "Nova transação";
    document.getElementById("formulario-transacao").reset();
    document.getElementById("campo-id-transacao").value = "";
    document.getElementById("campo-tipo-transacao").value = "recebido";
    popularCategorias("recebido");
    alternarCampoMetaTransacao("recebido");
    document.getElementById("campo-data-transacao").value = App.Utilitarios.obterDataHojeIso();
    esconderErroFormulario();
    App.Modais.abrir("modal-transacao");
  }

  function abrirFormularioEditar(id) {
    const mes = App.Armazenamento.obterMesAtual();
    const transacao = mes.transacoes.find((t) => t.id === id);
    if (!transacao) return;

    document.getElementById("titulo-modal-transacao").textContent = "Editar transação";
    document.getElementById("campo-id-transacao").value = transacao.id;
    document.getElementById("campo-tipo-transacao").value = transacao.tipo;
    popularCategorias(transacao.tipo);
    document.getElementById("campo-categoria-transacao").value = transacao.categoria;
    document.getElementById("campo-descricao-transacao").value = transacao.descricao;
    document.getElementById("campo-valor-transacao").value = transacao.valor;
    document.getElementById("campo-data-transacao").value = transacao.data;
    alternarCampoMetaTransacao(transacao.tipo);
    document.getElementById("campo-meta-transacao").value = transacao.metaId || "";
    esconderErroFormulario();
    App.Modais.abrir("modal-transacao");
  }

  // Chamado ao enviar o formulário: valida os campos e pede confirmação antes de salvar de fato
  function aoSubmeterFormulario(evento) {
    evento.preventDefault();

    const id = document.getElementById("campo-id-transacao").value;
    const tipo = document.getElementById("campo-tipo-transacao").value;
    const categoria = document.getElementById("campo-categoria-transacao").value;
    const descricao = document.getElementById("campo-descricao-transacao").value.trim();
    const valor = parseFloat(document.getElementById("campo-valor-transacao").value);
    const data = document.getElementById("campo-data-transacao").value;
    // O vínculo só é válido para transações de investimento; em qualquer outro tipo,
    // ele é ignorado (evita um vínculo "fantasma" se o usuário trocar o tipo depois)
    const metaId = tipo === "investido" ? (document.getElementById("campo-meta-transacao").value || null) : null;

    if (!descricao) { mostrarErroFormulario("Escreva uma descrição para a transação."); return; }
    if (!valor || valor <= 0) { mostrarErroFormulario("Informe um valor maior que zero."); return; }
    if (!data) { mostrarErroFormulario("Escolha uma data."); return; }
    esconderErroFormulario();

    const dadosTransacao = { tipo, categoria, descricao, valor, data, metaId };
    const ehEdicao = Boolean(id);

    // Fecha o formulário e, em seguida, pede a confirmação — evita empilhar dois modais na tela
    App.Modais.fechar("modal-transacao");

    const metaVinculada = metaId ? App.Armazenamento.obterEstado().metas.find((m) => m.id === metaId) : null;
    const contextoMeta = metaVinculada ? ` Vinculada à meta "${metaVinculada.titulo}".` : "";

    App.Modais.confirmar(
      {
        titulo: ehEdicao ? "Confirmar edição" : "Confirmar nova transação",
        mensagem: `${App.Utilitarios.capitalizar(tipo)} de ${App.Utilitarios.formatarMoeda(valor)} em ${App.Utilitarios.formatarDataBr(data)} — "${descricao}".${contextoMeta}`,
        textoConfirmar: ehEdicao ? "Salvar edição" : "Adicionar",
        variante: "primario"
      },
      () => {
        salvarTransacao(dadosTransacao, id);
        App.Notificacoes.exibir(ehEdicao ? "Transação atualizada com sucesso." : "Transação adicionada com sucesso.", "sucesso");
      }
    );
  }

  function salvarTransacao(dados, idExistente) {
    const mes = App.Armazenamento.obterMesAtual();

    if (idExistente) {
      const indice = mes.transacoes.findIndex((t) => t.id === idExistente);
      if (indice !== -1) {
        mes.transacoes[indice] = { ...mes.transacoes[indice], ...dados };
      }
    } else {
      mes.transacoes.push({ id: App.Utilitarios.gerarId("txn"), ...dados });
    }

    App.Armazenamento.persistir();
    App.Principal.renderizarTudo();
  }

  function excluirTransacao(id) {
    const mes = App.Armazenamento.obterMesAtual();
    const transacao = mes.transacoes.find((t) => t.id === id);
    if (!transacao) return;

    App.Modais.confirmar(
      {
        titulo: "Excluir transação",
        mensagem: `Tem certeza que deseja excluir "${transacao.descricao}" (${App.Utilitarios.formatarMoeda(transacao.valor)})? Essa ação não pode ser desfeita.`,
        textoConfirmar: "Excluir",
        variante: "perigo"
      },
      () => {
        mes.transacoes = mes.transacoes.filter((t) => t.id !== id);
        App.Armazenamento.persistir();
        App.Principal.renderizarTudo();
        App.Notificacoes.exibir("Transação excluída.", "sucesso");
      }
    );
  }

  // ---------- FECHAMENTO DE MÊS ----------

  function abrirModalFecharMes() {
    const estado = App.Armazenamento.obterEstado();
    const campoMes = document.getElementById("campo-mes-fechar");
    campoMes.value = estado.mesAtual;
    atualizarResumoFechamento(estado.mesAtual);

    // Se o usuário mudar o mês no seletor, o resumo de totais acompanha
    campoMes.onchange = (evento) => atualizarResumoFechamento(evento.target.value);

    App.Modais.abrir("modal-fechar-mes");
  }

  function atualizarResumoFechamento(chaveMes) {
    const totais = calcularTotais(chaveMes);
    const container = document.getElementById("resumo-fechamento-mes");
    container.innerHTML = `
      <div class="resumo-fechamento__item"><span class="resumo-fechamento__rotulo">Recebido</span><span class="resumo-fechamento__valor">${App.Utilitarios.formatarMoeda(totais.recebido)}</span></div>
      <div class="resumo-fechamento__item"><span class="resumo-fechamento__rotulo">Investido</span><span class="resumo-fechamento__valor">${App.Utilitarios.formatarMoeda(totais.investido)}</span></div>
      <div class="resumo-fechamento__item"><span class="resumo-fechamento__rotulo">Gasto</span><span class="resumo-fechamento__valor">${App.Utilitarios.formatarMoeda(totais.gasto)}</span></div>
      <div class="resumo-fechamento__item"><span class="resumo-fechamento__rotulo">Saldo</span><span class="resumo-fechamento__valor">${App.Utilitarios.formatarMoeda(totais.saldo)}</span></div>
    `;
  }

  // Fecha o mês escolhido no seletor: marca como "fechado" e cria/ativa o mês seguinte
  function confirmarFecharMes() {
    const estado = App.Armazenamento.obterEstado();
    const chaveEscolhida = document.getElementById("campo-mes-fechar").value;
    if (!chaveEscolhida) return;

    const chaveDeTrabalho = estado.mesAtual;

    // Se o usuário escolheu um rótulo de mês diferente do que estava em edição
    // (por exemplo, para corrigir um mês esquecido), movemos os dados para essa chave
    if (chaveEscolhida !== chaveDeTrabalho) {
      estado.meses[chaveEscolhida] = estado.meses[chaveDeTrabalho];
      delete estado.meses[chaveDeTrabalho];
    }

    const mesFechado = estado.meses[chaveEscolhida];
    mesFechado.status = "fechado";
    mesFechado.fechadoEm = new Date().toISOString();

    // Cria (ou reaproveita) o próximo mês e garante que ele fique em aberto
    const proximaChave = App.Utilitarios.obterProximaChaveMes(chaveEscolhida);
    App.Armazenamento.garantirMes(proximaChave);
    estado.meses[proximaChave].status = "aberto";
    estado.meses[proximaChave].fechadoEm = null;
    estado.mesAtual = proximaChave;

    App.Armazenamento.persistir();
    App.Modais.fechar("modal-fechar-mes");
    App.Principal.renderizarTudo();
    App.Notificacoes.exibir(
      `${App.Utilitarios.obterRotuloMes(chaveEscolhida)} fechado. Agora editando ${App.Utilitarios.obterRotuloMes(proximaChave)}.`,
      "sucesso"
    );
  }

  function reabrirMes(chaveMes) {
    App.Modais.confirmar(
      {
        titulo: "Reabrir mês",
        mensagem: `Reabrir ${App.Utilitarios.obterRotuloMes(chaveMes)}? Ele volta a ser o mês em edição e você poderá lançar, editar ou excluir transações nele novamente.`,
        textoConfirmar: "Reabrir",
        variante: "primario"
      },
      () => {
        const estado = App.Armazenamento.obterEstado();
        estado.meses[chaveMes].status = "aberto";
        estado.meses[chaveMes].fechadoEm = null;
        estado.mesAtual = chaveMes;
        App.Armazenamento.persistir();
        App.Principal.renderizarTudo();
        App.Notificacoes.exibir(`${App.Utilitarios.obterRotuloMes(chaveMes)} reaberto.`, "sucesso");
      }
    );
  }

  // ---------- RENDERIZAÇÃO ----------

  function renderizarResumo() {
    const estado = App.Armazenamento.obterEstado();
    const chaveMesAtual = estado.mesAtual;
    const mes = estado.meses[chaveMesAtual];
    const totais = calcularTotais(chaveMesAtual);

    document.getElementById("rotulo-mes-atual").textContent = App.Utilitarios.obterRotuloMes(chaveMesAtual);

    const aberto = mes.status === "aberto";
    const selo = document.getElementById("selo-status-mes-atual");
    selo.textContent = aberto ? "Aberto" : "Fechado";
    selo.className = `selo-carimbo ${aberto ? "selo-carimbo--aberto" : "selo-carimbo--fechado"}`;

    document.getElementById("valor-total-recebido").textContent = App.Utilitarios.formatarMoeda(totais.recebido);
    document.getElementById("valor-total-investido").textContent = App.Utilitarios.formatarMoeda(totais.investido);
    document.getElementById("valor-total-gasto").textContent = App.Utilitarios.formatarMoeda(totais.gasto);

    const elementoSaldo = document.getElementById("valor-total-saldo");
    elementoSaldo.textContent = App.Utilitarios.formatarMoeda(totais.saldo);
    elementoSaldo.classList.toggle("cartao-resumo__valor--negativo", totais.saldo < 0);
  }

  // Monta uma linha <tr> da tabela de transações do mês em edição
  function criarLinhaTransacao(transacao) {
    const sinal = transacao.tipo === "recebido" ? "+ " : "- ";
    const descricaoSegura = App.Utilitarios.escaparHtml(transacao.descricao);
    const categoriaSegura = App.Utilitarios.escaparHtml(transacao.categoria);

    // Se a transação está vinculada a uma meta que ainda existe, mostra um selinho
    // discreto embaixo da descrição, reforçando pra onde aquele dinheiro está indo
    let seloMeta = "";
    if (transacao.metaId) {
      const metaVinculada = App.Armazenamento.obterEstado().metas.find((m) => m.id === transacao.metaId);
      if (metaVinculada) {
        seloMeta = `<span class="selo-meta-vinculada" title="Vinculada à meta: ${App.Utilitarios.escaparHtml(metaVinculada.titulo)}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 21V4"/><path d="M5 5h13l-2.5 4L18 13H5"/></svg>
          ${App.Utilitarios.escaparHtml(metaVinculada.titulo)}
        </span>`;
      }
    }

    return `
      <tr>
        <td data-rotulo="Data">${App.Utilitarios.formatarDataBr(transacao.data)}</td>
        <td data-rotulo="Descrição"><div class="celula-descricao">${descricaoSegura}${seloMeta}</div></td>
        <td data-rotulo="Categoria">${categoriaSegura}</td>
        <td data-rotulo="Tipo"><span class="selo-tipo selo-tipo--${transacao.tipo}">${App.Utilitarios.capitalizar(transacao.tipo)}</span></td>
        <td data-rotulo="Valor" class="celula-valor celula-valor--${transacao.tipo}">${sinal}${App.Utilitarios.formatarMoeda(transacao.valor)}</td>
        <td data-rotulo="Ações">
          <div class="acoes-linha">
            <button type="button" class="botao-icone" data-acao="editar" data-id="${transacao.id}" aria-label="Editar transação: ${descricaoSegura}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </button>
            <button type="button" class="botao-icone botao-icone--excluir" data-acao="excluir" data-id="${transacao.id}" aria-label="Excluir transação: ${descricaoSegura}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function renderizarTabelaTransacoes() {
    const mes = App.Armazenamento.obterMesAtual();
    const corpo = document.getElementById("corpo-tabela-transacoes");
    const tabela = document.getElementById("tabela-transacoes");
    const estadoVazio = document.getElementById("estado-vazio-transacoes");

    let transacoes = [...mes.transacoes];
    if (filtroAtivo !== "todos") {
      transacoes = transacoes.filter((t) => t.tipo === filtroAtivo);
    }
    transacoes.sort((a, b) => b.data.localeCompare(a.data));

    if (transacoes.length === 0) {
      tabela.hidden = true;
      estadoVazio.hidden = false;
      corpo.innerHTML = "";
      return;
    }

    tabela.hidden = false;
    estadoVazio.hidden = true;
    corpo.innerHTML = transacoes.map(criarLinhaTransacao).join("");

    corpo.querySelectorAll('[data-acao="editar"]').forEach((botao) => {
      botao.addEventListener("click", () => abrirFormularioEditar(botao.dataset.id));
    });
    corpo.querySelectorAll('[data-acao="excluir"]').forEach((botao) => {
      botao.addEventListener("click", () => excluirTransacao(botao.dataset.id));
    });
  }

  // Monta um item <details> do histórico, com o resumo do mês e a lista de transações dentro
  function criarItemHistorico(chaveMes, mes) {
    const totais = calcularTotais(chaveMes);
    const fechado = mes.status === "fechado";
    const transacoesOrdenadas = [...mes.transacoes].sort((a, b) => b.data.localeCompare(a.data));

    const corpoTabela = mes.transacoes.length === 0
      ? '<p class="texto-informativo">Nenhuma transação registrada neste mês.</p>'
      : `<table class="tabela-registro">
          <thead><tr><th scope="col">Data</th><th scope="col">Descrição</th><th scope="col">Categoria</th><th scope="col">Tipo</th><th scope="col">Valor</th></tr></thead>
          <tbody>${transacoesOrdenadas.map((t) => `
            <tr>
              <td data-rotulo="Data">${App.Utilitarios.formatarDataBr(t.data)}</td>
              <td data-rotulo="Descrição">${App.Utilitarios.escaparHtml(t.descricao)}</td>
              <td data-rotulo="Categoria">${App.Utilitarios.escaparHtml(t.categoria)}</td>
              <td data-rotulo="Tipo"><span class="selo-tipo selo-tipo--${t.tipo}">${App.Utilitarios.capitalizar(t.tipo)}</span></td>
              <td data-rotulo="Valor" class="celula-valor celula-valor--${t.tipo}">${App.Utilitarios.formatarMoeda(t.valor)}</td>
            </tr>`).join("")}
          </tbody>
        </table>`;

    const botaoReabrir = fechado
      ? `<div class="item-historico__acoes"><button type="button" class="botao botao--secundario botao--pequeno" data-acao="reabrir" data-chave="${chaveMes}">Reabrir mês</button></div>`
      : "";

    return `
      <details class="item-historico">
        <summary class="item-historico__cabecalho">
          <span class="item-historico__titulo">
            ${App.Utilitarios.obterRotuloMes(chaveMes)}
            <span class="selo-carimbo ${fechado ? "selo-carimbo--fechado" : "selo-carimbo--aberto"}">${fechado ? "Fechado" : "Aberto"}</span>
          </span>
          <span class="item-historico__totais">
            <span class="celula-valor--recebido">Recebido ${App.Utilitarios.formatarMoeda(totais.recebido)}</span>
            <span class="celula-valor--investido">Investido ${App.Utilitarios.formatarMoeda(totais.investido)}</span>
            <span class="celula-valor--gasto">Gasto ${App.Utilitarios.formatarMoeda(totais.gasto)}</span>
          </span>
        </summary>
        <div class="item-historico__corpo">
          ${corpoTabela}
          ${botaoReabrir}
        </div>
      </details>`;
  }

  function renderizarHistorico() {
    const estado = App.Armazenamento.obterEstado();
    const chaves = Object.keys(estado.meses).filter((chave) => chave !== estado.mesAtual);
    const lista = document.getElementById("lista-historico-meses");
    const estadoVazio = document.getElementById("estado-vazio-historico");

    if (chaves.length === 0) {
      lista.innerHTML = "";
      estadoVazio.hidden = false;
      return;
    }

    estadoVazio.hidden = true;
    chaves.sort((a, b) => b.localeCompare(a)); // mês mais recente primeiro

    lista.innerHTML = chaves.map((chave) => criarItemHistorico(chave, estado.meses[chave])).join("");

    lista.querySelectorAll('[data-acao="reabrir"]').forEach((botao) => {
      botao.addEventListener("click", () => reabrirMes(botao.dataset.chave));
    });
  }

  // Monta um item <details> do histórico anual: totais do ano no resumo, e uma
  // tabelinha com o desempenho de cada mês daquele ano dentro do corpo expansível
  function criarItemHistoricoAno(ano) {
    const totaisAno = calcularTotaisAno(ano);
    const mesesDoAno = obterMesesDoAno(ano).sort((a, b) => b.localeCompare(a)); // mais recente primeiro

    const linhasMeses = mesesDoAno.map((chaveMes) => {
      const totaisMes = calcularTotais(chaveMes);
      const mes = App.Armazenamento.obterEstado().meses[chaveMes];
      const fechado = mes.status === "fechado";
      return `
        <tr>
          <td data-rotulo="Mês">${App.Utilitarios.obterRotuloMes(chaveMes)}</td>
          <td data-rotulo="Status"><span class="selo-carimbo ${fechado ? "selo-carimbo--fechado" : "selo-carimbo--aberto"}">${fechado ? "Fechado" : "Aberto"}</span></td>
          <td data-rotulo="Recebido" class="celula-valor celula-valor--recebido">${App.Utilitarios.formatarMoeda(totaisMes.recebido)}</td>
          <td data-rotulo="Investido" class="celula-valor celula-valor--investido">${App.Utilitarios.formatarMoeda(totaisMes.investido)}</td>
          <td data-rotulo="Gasto" class="celula-valor celula-valor--gasto">${App.Utilitarios.formatarMoeda(totaisMes.gasto)}</td>
          <td data-rotulo="Saldo" class="celula-valor">${App.Utilitarios.formatarMoeda(totaisMes.saldo)}</td>
        </tr>`;
    }).join("");

    return `
      <details class="item-historico">
        <summary class="item-historico__cabecalho">
          <span class="item-historico__titulo">${ano}</span>
          <span class="item-historico__totais">
            <span class="celula-valor--recebido">Recebido ${App.Utilitarios.formatarMoeda(totaisAno.recebido)}</span>
            <span class="celula-valor--investido">Investido ${App.Utilitarios.formatarMoeda(totaisAno.investido)}</span>
            <span class="celula-valor--gasto">Gasto ${App.Utilitarios.formatarMoeda(totaisAno.gasto)}</span>
          </span>
        </summary>
        <div class="item-historico__corpo">
          <table class="tabela-registro">
            <thead>
              <tr><th scope="col">Mês</th><th scope="col">Status</th><th scope="col">Recebido</th><th scope="col">Investido</th><th scope="col">Gasto</th><th scope="col">Saldo</th></tr>
            </thead>
            <tbody>${linhasMeses}</tbody>
          </table>
        </div>
      </details>`;
  }

  function renderizarHistoricoAnos() {
    const anos = obterAnosComDados().sort((a, b) => b.localeCompare(a)); // ano mais recente primeiro
    const lista = document.getElementById("lista-historico-anos");
    const estadoVazio = document.getElementById("estado-vazio-historico-anos");

    if (anos.length === 0) {
      lista.innerHTML = "";
      estadoVazio.hidden = false;
      return;
    }

    estadoVazio.hidden = true;
    lista.innerHTML = anos.map(criarItemHistoricoAno).join("");
  }

  // Alterna entre a visualização "Por mês" e "Por ano" na página de Histórico
  function inicializarAlternadorHistorico() {
    const botoes = document.querySelectorAll('[data-visualizacao-historico]');
    botoes.forEach((botao) => {
      botao.addEventListener("click", () => {
        const visualizacao = botao.dataset.visualizacaoHistorico;
        botoes.forEach((b) => b.classList.toggle("chip-filtro--ativo", b === botao));
        document.getElementById("visualizacao-historico-meses").hidden = visualizacao !== "meses";
        document.getElementById("visualizacao-historico-anos").hidden = visualizacao !== "anos";
      });
    });
  }

  function renderizarGraficos() {
    const estado = App.Armazenamento.obterEstado();

    App.Graficos.atualizarDistribuicao(calcularTotais(estado.mesAtual));

    const chavesOrdenadas = Object.keys(estado.meses).sort((a, b) => a.localeCompare(b));
    const dadosEvolucao = chavesOrdenadas.map((chave) => {
      const totais = calcularTotais(chave);
      return {
        rotulo: App.Utilitarios.obterRotuloMes(chave),
        recebido: totais.recebido,
        investido: totais.investido,
        gasto: totais.gasto,
        saldo: totais.saldo
      };
    });
    App.Graficos.atualizarEvolucao(dadosEvolucao);

    const anosOrdenados = obterAnosComDados();
    const dadosEvolucaoAnual = anosOrdenados.map((ano) => {
      const totais = calcularTotaisAno(ano);
      return {
        rotulo: ano,
        recebido: totais.recebido,
        investido: totais.investido,
        gasto: totais.gasto,
        saldo: totais.saldo
      };
    });
    App.Graficos.atualizarEvolucaoAnual(dadosEvolucaoAnual);
  }

  // ---------- FILTRO POR TIPO ----------

  function inicializarFiltro() {
    document.querySelectorAll(".chip-filtro").forEach((chip) => {
      chip.addEventListener("click", () => {
        filtroAtivo = chip.dataset.filtro;
        document.querySelectorAll(".chip-filtro").forEach((c) => c.classList.remove("chip-filtro--ativo"));
        chip.classList.add("chip-filtro--ativo");
        renderizarTabelaTransacoes();
      });
    });
  }

  // ---------- INICIALIZAÇÃO ----------

  function inicializar() {
    document.getElementById("botao-nova-transacao").addEventListener("click", abrirFormularioNovo);
    document.getElementById("botao-nova-transacao-secundario").addEventListener("click", abrirFormularioNovo);
    document.getElementById("botao-cancelar-transacao").addEventListener("click", () => App.Modais.fechar("modal-transacao"));
    document.getElementById("formulario-transacao").addEventListener("submit", aoSubmeterFormulario);
    document.getElementById("campo-tipo-transacao").addEventListener("change", (evento) => {
      popularCategorias(evento.target.value);
      alternarCampoMetaTransacao(evento.target.value);
    });

    document.getElementById("botao-fechar-mes").addEventListener("click", abrirModalFecharMes);
    document.getElementById("botao-cancelar-fechar-mes").addEventListener("click", () => App.Modais.fechar("modal-fechar-mes"));
    document.getElementById("botao-confirmar-fechar-mes").addEventListener("click", confirmarFecharMes);

    inicializarFiltro();
    inicializarAlternadorHistorico();
  }

  // A orquestração de "renderizar tudo depois de qualquer mudança" agora mora em
  // App.Principal.renderizarTudo(), que chama estas funções na ordem certa e também
  // aciona os módulos de Metas e Percentuais.
  return {
    inicializar,
    renderizarResumo,
    renderizarTabelaTransacoes,
    renderizarHistorico,
    renderizarHistoricoAnos,
    renderizarGraficos,
    calcularTotais
  };

})();
