/* ===================================================================
   METAS.JS
   ---------------------------------------------------------------
   Sistema de metas financeiras. Cada meta tem um TIPO que define o
   que ela mede.

   Tipos de meta:
   - gasto_maximo: quanto você pode gastar, no máximo, no período
     (opcionalmente numa categoria específica). Calculado automaticamente
     somando as transações de gasto do período — é um "monitor" do total.
   - receita_minima: quanto você quer receber, no mínimo, no período
     (opcionalmente numa categoria específica). Também automático.
   - investimento_minimo e acumulado: NÃO são automáticos. Como o
     dinheiro em caixa não "pertence" a nenhuma meta por padrão, essas
     duas metas só contam o que o usuário vincular explicitamente: ao
     registrar uma transação de investimento, é possível escolher a
     qual meta aquele valor se refere. Isso evita que duas metas
     diferentes (ex: "Reserva de emergência" e "Viagem") contem o
     mesmo dinheiro só porque ele está "sobrando" no saldo.

   Metas mensais (gasto_maximo, receita_minima, investimento_minimo)
   podem ser:
   - fixas a um mês (mesReferencia) — úteis para corrigir/planejar um
     mês específico; ou
   - recorrentes (recorrente=true) — sempre avaliadas contra o mês
     que estiver em edição no momento (estado.mesAtual).

   Objetivo acumulado não tem mês nem categoria: soma todas as
   transações de investimento vinculadas a ele, em qualquer mês.
   =================================================================== */

window.App = window.App || {};

App.Metas = (function () {

  const ROTULOS_TIPO = {
    gasto_maximo: "Limite de gasto",
    investimento_minimo: "Meta de investimento",
    receita_minima: "Meta de receita",
    acumulado: "Objetivo acumulado"
  };

  // Explica em uma frase o que cada tipo de meta faz, mostrado no formulário
  const TEXTOS_AJUDA_TIPO = {
    gasto_maximo: "Acompanha se você fica dentro de um limite de gastos. Se o valor gasto passar do alvo, a meta aparece como estourada.",
    investimento_minimo: "Acompanha quanto você já investiu especificamente para esta meta. Ao registrar uma transação de investimento, vincule-a a esta meta para que ela conte no progresso.",
    receita_minima: "Acompanha se sua receita no período atinge um valor mínimo definido por você.",
    acumulado: "Sem prazo fixo: soma apenas as transações de investimento que você vincular a esta meta. Ideal para juntar dinheiro para uma viagem, um bem ou uma reserva, sem se misturar com outros objetivos."
  };

  // Tipos de meta que dependem de vínculo explícito com transações, em vez de
  // soma automática por categoria — porque o dinheiro em caixa não "pertence"
  // a nenhuma meta específica até o usuário dizer que ele foi para ali
  const TIPOS_QUE_EXIGEM_VINCULO = ["investimento_minimo", "acumulado"];

  // Cada tipo de meta automática "aponta" para um tipo de transação, usado tanto
  // para calcular o progresso quanto para popular o seletor de categorias
  const TIPO_TRANSACAO_POR_TIPO_META = {
    gasto_maximo: "gasto",
    investimento_minimo: "investido",
    receita_minima: "recebido"
  };

  function obterRotuloTipo(tipo) {
    return ROTULOS_TIPO[tipo] || tipo;
  }

  function metaExigeVinculo(tipo) {
    return TIPOS_QUE_EXIGEM_VINCULO.includes(tipo);
  }

  // Soma as transações de um mês, filtrando por tipo e (opcionalmente) por categoria —
  // usado pelas metas automáticas (limite de gasto e meta de receita)
  function somarTransacoesFiltradas(chaveMes, tipoTransacao, categoria) {
    const estado = App.Armazenamento.obterEstado();
    const mes = estado.meses[chaveMes];
    if (!mes) return 0;

    return mes.transacoes
      .filter((t) => t.tipo === tipoTransacao && (!categoria || t.categoria === categoria))
      .reduce((soma, t) => soma + (Number(t.valor) || 0), 0);
  }

  // Soma só as transações que foram explicitamente vinculadas a uma meta (metaId).
  // Se "chaveMes" for informado, procura só naquele mês; senão, procura em todos
  // os meses já registrados (usado pelo objetivo acumulado, que não tem prazo).
  function somarTransacoesVinculadas(metaId, chaveMes) {
    const estado = App.Armazenamento.obterEstado();
    const chaves = chaveMes ? [chaveMes] : Object.keys(estado.meses);

    return chaves.reduce((soma, chave) => {
      const mes = estado.meses[chave];
      if (!mes) return soma;
      const somaDoMes = mes.transacoes
        .filter((t) => t.metaId === metaId)
        .reduce((subtotal, t) => subtotal + (Number(t.valor) || 0), 0);
      return soma + somaDoMes;
    }, 0);
  }

  // Conta quantas transações já foram vinculadas a uma meta, no mesmo escopo usado
  // para somar o valor — só para mostrar "3 transações vinculadas" no cartão da meta
  function contarTransacoesVinculadas(metaId, chaveMes) {
    const estado = App.Armazenamento.obterEstado();
    const chaves = chaveMes ? [chaveMes] : Object.keys(estado.meses);

    return chaves.reduce((quantidade, chave) => {
      const mes = estado.meses[chave];
      if (!mes) return quantidade;
      return quantidade + mes.transacoes.filter((t) => t.metaId === metaId).length;
    }, 0);
  }

  // Lista as metas que podem receber um vínculo ao registrar uma transação de
  // investimento: metas de investimento do mês atual (fixas ou recorrentes) e
  // todos os objetivos acumulados, que não têm restrição de mês
  function obterMetasVinculaveis() {
    const estado = App.Armazenamento.obterEstado();
    const metas = estado.metas || [];

    const investimento = metas.filter((m) =>
      m.tipo === "investimento_minimo" && (m.recorrente || m.mesReferencia === estado.mesAtual)
    );
    const acumulado = metas.filter((m) => m.tipo === "acumulado");

    return { investimento, acumulado };
  }

  // Calcula o quanto já foi alcançado de uma meta, e qual "situação" ela está em
  // (ok / atenção / perigo / neutra), usada para colorir a barra de progresso.
  function calcularProgresso(meta) {
    let valorAtual = 0;
    const estado = App.Armazenamento.obterEstado();

    if (meta.tipo === "acumulado") {
      valorAtual = somarTransacoesVinculadas(meta.id, null);
    } else if (meta.tipo === "investimento_minimo") {
      const chaveEfetiva = meta.recorrente ? estado.mesAtual : meta.mesReferencia;
      valorAtual = somarTransacoesVinculadas(meta.id, chaveEfetiva);
    } else {
      const chaveEfetiva = meta.recorrente ? estado.mesAtual : meta.mesReferencia;
      const tipoTransacao = TIPO_TRANSACAO_POR_TIPO_META[meta.tipo];
      valorAtual = somarTransacoesFiltradas(chaveEfetiva, tipoTransacao, meta.categoria);
    }

    const percentualBruto = App.Utilitarios.calcularPercentual(valorAtual, meta.valorAlvo);
    const percentual = App.Utilitarios.limitarEntre(percentualBruto, 0, 100);

    const ehLimite = meta.tipo === "gasto_maximo";
    const estourou = ehLimite && valorAtual > meta.valorAlvo;
    const atingida = !ehLimite && valorAtual >= meta.valorAlvo;

    let situacao;
    if (ehLimite) {
      situacao = estourou ? "perigo" : percentualBruto >= 85 ? "atencao" : "ok";
    } else {
      situacao = atingida ? "ok" : percentualBruto >= 60 ? "atencao" : "neutra";
    }

    return { valorAtual, percentual, percentualBruto, estourou, atingida, situacao };
  }

  // ---------- FORMULÁRIO (NOVA / EDITAR) ----------

  // Preenche o seletor de categoria com as categorias do tipo de transação equivalente
  function popularCategoriasMeta(tipo) {
    const select = document.getElementById("campo-categoria-meta");
    const tipoTransacao = TIPO_TRANSACAO_POR_TIPO_META[tipo];
    const categorias = tipoTransacao ? App.Armazenamento.CATEGORIAS_POR_TIPO[tipoTransacao] : [];

    select.innerHTML = '<option value="">Todas as categorias</option>'
      + categorias.map((categoria) => `<option value="${categoria}">${categoria}</option>`).join("");
  }

  // Mostra/esconde os campos certos conforme o tipo escolhido e se a meta é recorrente.
  // Objetivo acumulado não tem categoria, recorrência nem mês; meta de investimento
  // também não usa categoria (o vínculo com a transação substitui isso); metas
  // recorrentes não têm mês fixo.
  function alternarCamposConformeTipo() {
    const tipo = document.getElementById("campo-tipo-meta").value;
    const ehAcumulado = tipo === "acumulado";
    const usaVinculoEmVezDeCategoria = metaExigeVinculo(tipo);
    const checkboxRecorrente = document.getElementById("campo-recorrente-meta");

    if (ehAcumulado) checkboxRecorrente.checked = false;
    const recorrente = checkboxRecorrente.checked;

    document.getElementById("grupo-categoria-meta").hidden = usaVinculoEmVezDeCategoria;
    document.getElementById("grupo-recorrente-meta").hidden = ehAcumulado;
    document.getElementById("grupo-mes-meta").hidden = ehAcumulado || recorrente;
    document.getElementById("aviso-vinculo-meta").hidden = !usaVinculoEmVezDeCategoria;

    popularCategoriasMeta(tipo);
    document.getElementById("texto-ajuda-tipo-meta").textContent = TEXTOS_AJUDA_TIPO[tipo] || "";
  }

  function esconderErroFormulario() {
    const elemento = document.getElementById("mensagem-erro-formulario-meta");
    elemento.hidden = true;
    elemento.textContent = "";
  }

  function mostrarErroFormulario(mensagem) {
    const elemento = document.getElementById("mensagem-erro-formulario-meta");
    elemento.hidden = false;
    elemento.textContent = mensagem;
  }

  function abrirFormularioNovaMeta() {
    const estado = App.Armazenamento.obterEstado();
    document.getElementById("titulo-modal-meta").textContent = "Nova meta";
    document.getElementById("formulario-meta").reset();
    document.getElementById("campo-id-meta").value = "";
    document.getElementById("campo-tipo-meta").value = "gasto_maximo";
    document.getElementById("campo-recorrente-meta").checked = false;
    document.getElementById("campo-mes-meta").value = estado.mesAtual;
    alternarCamposConformeTipo();
    esconderErroFormulario();
    App.Modais.abrir("modal-meta");
  }

  function abrirFormularioEditarMeta(id) {
    const estado = App.Armazenamento.obterEstado();
    const meta = estado.metas.find((m) => m.id === id);
    if (!meta) return;

    document.getElementById("titulo-modal-meta").textContent = "Editar meta";
    document.getElementById("campo-id-meta").value = meta.id;
    document.getElementById("campo-tipo-meta").value = meta.tipo;
    document.getElementById("campo-titulo-meta").value = meta.titulo;
    document.getElementById("campo-valor-alvo-meta").value = meta.valorAlvo;
    document.getElementById("campo-recorrente-meta").checked = Boolean(meta.recorrente);

    alternarCamposConformeTipo();

    document.getElementById("campo-categoria-meta").value = meta.categoria || "";
    document.getElementById("campo-mes-meta").value = meta.mesReferencia || estado.mesAtual;

    esconderErroFormulario();
    App.Modais.abrir("modal-meta");
  }

  function aoSubmeterFormularioMeta(evento) {
    evento.preventDefault();

    const id = document.getElementById("campo-id-meta").value;
    const tipo = document.getElementById("campo-tipo-meta").value;
    const titulo = document.getElementById("campo-titulo-meta").value.trim();
    const valorAlvo = parseFloat(document.getElementById("campo-valor-alvo-meta").value);
    const ehAcumulado = tipo === "acumulado";
    const recorrente = !ehAcumulado && document.getElementById("campo-recorrente-meta").checked;
    const categoria = metaExigeVinculo(tipo) ? null : (document.getElementById("campo-categoria-meta").value || null);
    const mesReferencia = ehAcumulado || recorrente ? null : document.getElementById("campo-mes-meta").value;

    if (!titulo) { mostrarErroFormulario("Dê um título para a meta."); return; }
    if (!valorAlvo || valorAlvo <= 0) { mostrarErroFormulario("Informe um valor alvo maior que zero."); return; }
    if (!ehAcumulado && !recorrente && !mesReferencia) { mostrarErroFormulario("Escolha o mês de referência ou marque a meta como recorrente."); return; }
    esconderErroFormulario();

    const dadosMeta = { tipo, titulo, valorAlvo, categoria, recorrente, mesReferencia };
    const ehEdicao = Boolean(id);

    App.Modais.fechar("modal-meta");

    let contexto;
    if (ehAcumulado) contexto = " — sem prazo fixo";
    else if (recorrente) contexto = " — recorrente, renovada todo mês";
    else contexto = ` — em ${App.Utilitarios.obterRotuloMes(mesReferencia)}`;
    const contextoCategoria = categoria ? ` (categoria: ${categoria})` : "";

    App.Modais.confirmar(
      {
        titulo: ehEdicao ? "Confirmar edição da meta" : "Confirmar nova meta",
        mensagem: `${obterRotuloTipo(tipo)}${contextoCategoria} — "${titulo}" — alvo de ${App.Utilitarios.formatarMoeda(valorAlvo)}${contexto}.`,
        textoConfirmar: ehEdicao ? "Salvar edição" : "Criar meta",
        variante: "primario"
      },
      () => {
        salvarMeta(dadosMeta, id);
        App.Notificacoes.exibir(ehEdicao ? "Meta atualizada." : "Meta criada com sucesso.", "sucesso");
      }
    );
  }

  function salvarMeta(dados, idExistente) {
    const estado = App.Armazenamento.obterEstado();

    if (idExistente) {
      const indice = estado.metas.findIndex((m) => m.id === idExistente);
      if (indice !== -1) {
        estado.metas[indice] = { ...estado.metas[indice], ...dados };
      }
    } else {
      estado.metas.push({ id: App.Utilitarios.gerarId("meta"), criadoEm: new Date().toISOString(), ...dados });
    }

    App.Armazenamento.persistir();
    App.Principal.renderizarTudo();
  }

  function excluirMeta(id) {
    const estado = App.Armazenamento.obterEstado();
    const meta = estado.metas.find((m) => m.id === id);
    if (!meta) return;

    App.Modais.confirmar(
      {
        titulo: "Excluir meta",
        mensagem: `Tem certeza que deseja excluir a meta "${meta.titulo}"? Essa ação não pode ser desfeita.`,
        textoConfirmar: "Excluir",
        variante: "perigo"
      },
      () => {
        estado.metas = estado.metas.filter((m) => m.id !== id);
        App.Armazenamento.persistir();
        App.Principal.renderizarTudo();
        App.Notificacoes.exibir("Meta excluída.", "sucesso");
      }
    );
  }

  // ---------- RENDERIZAÇÃO ----------

  function criarCartaoMeta(meta) {
    const estado = App.Armazenamento.obterEstado();
    const progresso = calcularProgresso(meta);
    const tituloSeguro = App.Utilitarios.escaparHtml(meta.titulo);

    let contexto;
    if (meta.tipo === "acumulado") {
      contexto = "Objetivo sem prazo fixo";
    } else if (meta.recorrente) {
      contexto = `Recorrente · ${App.Utilitarios.obterRotuloMes(estado.mesAtual)} (mês atual)`;
    } else {
      contexto = App.Utilitarios.obterRotuloMes(meta.mesReferencia);
    }
    if (meta.categoria) {
      contexto += ` · ${App.Utilitarios.escaparHtml(meta.categoria)}`;
    }

    const textoValores = meta.tipo === "gasto_maximo"
      ? `${App.Utilitarios.formatarMoeda(progresso.valorAtual)} de ${App.Utilitarios.formatarMoeda(meta.valorAlvo)} de limite`
      : `${App.Utilitarios.formatarMoeda(progresso.valorAtual)} de ${App.Utilitarios.formatarMoeda(meta.valorAlvo)}`;

    // Textos de situação mais diretos e úteis do que só uma porcentagem genérica
    let situacaoTexto;
    if (meta.tipo === "gasto_maximo") {
      situacaoTexto = progresso.estourou
        ? "Limite ultrapassado"
        : progresso.situacao === "atencao" ? "Perto do limite" : "Dentro do limite";
    } else {
      if (progresso.atingida) {
        situacaoTexto = "Meta atingida";
      } else {
        const faltante = Math.max(meta.valorAlvo - progresso.valorAtual, 0);
        situacaoTexto = `Faltam ${App.Utilitarios.formatarMoeda(faltante)}`;
      }
    }

    const iconeRecorrente = meta.recorrente
      ? `<span class="selo-recorrente" title="Meta recorrente">
           <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>
           Recorrente
         </span>`
      : "";

    // Para metas que dependem de vínculo, mostra quantas transações já foram ligadas a ela —
    // ajuda a entender de onde vem o valor, já que não é uma soma automática
    let notaVinculo = "";
    if (metaExigeVinculo(meta.tipo)) {
      const chaveEfetiva = meta.tipo === "investimento_minimo" ? (meta.recorrente ? estado.mesAtual : meta.mesReferencia) : null;
      const quantidade = contarTransacoesVinculadas(meta.id, chaveEfetiva);
      notaVinculo = quantidade === 0
        ? '<p class="texto-informativo cartao-meta__nota-vinculo">Nenhuma transação vinculada ainda.</p>'
        : `<p class="texto-informativo cartao-meta__nota-vinculo">${quantidade} transaç${quantidade === 1 ? "ão vinculada" : "ões vinculadas"}.</p>`;
    }

    return `
      <article class="cartao-meta">
        <div class="cartao-meta__cabecalho">
          <h3 class="cartao-meta__titulo">${tituloSeguro}</h3>
          <span class="selo-tipo-meta selo-tipo-meta--${meta.tipo}">${obterRotuloTipo(meta.tipo)}</span>
        </div>
        <div class="cartao-meta__contexto">
          <p class="texto-informativo">${contexto}</p>
          ${iconeRecorrente}
        </div>
        <div class="barra-progresso-meta">
          <div class="barra-progresso-meta__preenchimento barra-progresso-meta--${progresso.situacao}" style="width:${progresso.percentual}%"></div>
        </div>
        <div class="cartao-meta__rodape">
          <span class="cartao-meta__valores">${textoValores}</span>
          <span class="cartao-meta__situacao cartao-meta__situacao--${progresso.situacao}">${situacaoTexto}</span>
        </div>
        ${notaVinculo}
        <div class="acoes-linha">
          <button type="button" class="botao-icone" data-acao="editar-meta" data-id="${meta.id}" aria-label="Editar meta: ${tituloSeguro}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <button type="button" class="botao-icone botao-icone--excluir" data-acao="excluir-meta" data-id="${meta.id}" aria-label="Excluir meta: ${tituloSeguro}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </article>`;
  }

  function construirGrupo(idGrupo, titulo, metas) {
    return `
      <section class="grupo-metas" data-grupo="${idGrupo}">
        <h3 class="grupo-metas__titulo">${titulo}</h3>
        <div class="grade-metas">${metas.map(criarCartaoMeta).join("")}</div>
      </section>`;
  }

  function construirGrupoRecolhivel(idGrupo, titulo, metas) {
    return `
      <details class="grupo-metas grupo-metas--recolhivel" data-grupo="${idGrupo}">
        <summary class="grupo-metas__titulo">${titulo} (${metas.length})</summary>
        <div class="grade-metas">${metas.map(criarCartaoMeta).join("")}</div>
      </details>`;
  }

  // Organiza as metas em grupos, para o usuário entender rapidamente o que está vendo:
  // 1) recorrentes (sempre relevantes), 2) do mês em edição, 3) objetivos acumulados,
  // 4) metas fixas de outros meses (histórico, começa recolhido)
  function renderizarListaMetas() {
    const estado = App.Armazenamento.obterEstado();
    const lista = document.getElementById("lista-metas");
    const estadoVazio = document.getElementById("estado-vazio-metas");

    if (!estado.metas || estado.metas.length === 0) {
      lista.innerHTML = "";
      estadoVazio.hidden = false;
      return;
    }
    estadoVazio.hidden = true;

    const ordenarPorCriacaoDesc = (a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || "");

    const recorrentes = estado.metas.filter((m) => m.tipo !== "acumulado" && m.recorrente).sort(ordenarPorCriacaoDesc);
    const doMesAtual = estado.metas.filter((m) => m.tipo !== "acumulado" && !m.recorrente && m.mesReferencia === estado.mesAtual).sort(ordenarPorCriacaoDesc);
    const acumuladas = estado.metas.filter((m) => m.tipo === "acumulado").sort(ordenarPorCriacaoDesc);
    const outrosMeses = estado.metas
      .filter((m) => m.tipo !== "acumulado" && !m.recorrente && m.mesReferencia !== estado.mesAtual)
      .sort((a, b) => App.Utilitarios.compararChavesMes(b.mesReferencia, a.mesReferencia));

    let html = "";
    if (recorrentes.length > 0) html += construirGrupo("recorrentes", "Metas recorrentes", recorrentes);
    if (doMesAtual.length > 0) html += construirGrupo("mes-atual", `Metas de ${App.Utilitarios.obterRotuloMes(estado.mesAtual)}`, doMesAtual);
    if (acumuladas.length > 0) html += construirGrupo("acumuladas", "Objetivos acumulados", acumuladas);
    if (outrosMeses.length > 0) html += construirGrupoRecolhivel("outros-meses", "Metas de outros meses", outrosMeses);

    lista.innerHTML = html;

    lista.querySelectorAll('[data-acao="editar-meta"]').forEach((botao) => {
      botao.addEventListener("click", () => abrirFormularioEditarMeta(botao.dataset.id));
    });
    lista.querySelectorAll('[data-acao="excluir-meta"]').forEach((botao) => {
      botao.addEventListener("click", () => excluirMeta(botao.dataset.id));
    });
  }

  // ---------- INICIALIZAÇÃO ----------

  function inicializar() {
    document.getElementById("botao-nova-meta").addEventListener("click", abrirFormularioNovaMeta);
    document.getElementById("botao-cancelar-meta").addEventListener("click", () => App.Modais.fechar("modal-meta"));
    document.getElementById("formulario-meta").addEventListener("submit", aoSubmeterFormularioMeta);
    document.getElementById("campo-tipo-meta").addEventListener("change", alternarCamposConformeTipo);
    document.getElementById("campo-recorrente-meta").addEventListener("change", alternarCamposConformeTipo);
  }

  return {
    inicializar,
    renderizarListaMetas,
    calcularProgresso,
    obterRotuloTipo,
    obterMetasVinculaveis,
    metaExigeVinculo
  };

})();
