/* ===================================================================
   BACKUP.JS
   ---------------------------------------------------------------
   Cuida de tudo relacionado a não perder dados: exportar e importar
   um arquivo JSON com o estado completo, baixar uma planilha Excel
   com as transações, e lembrar o usuário de fazer backup quando
   passam 7 dias sem um.
   =================================================================== */

window.App = window.App || {};

App.Backup = (function () {

  // Depois de quantos dias sem backup o app passa a exigir um novo
  const DIAS_LIMITE_BACKUP = 7;

  // ---------- EXPORTAR BACKUP (JSON) ----------

  function exportarJSON() {
    const estado = App.Armazenamento.obterEstado();
    const agoraIso = new Date().toISOString();

    // Guarda também a data desta exportação dentro do próprio arquivo,
    // assim quem importar sabe exatamente de quando são os dados
    const dadosParaExportar = { ...estado, exportadoEm: agoraIso };

    const conteudo = JSON.stringify(dadosParaExportar, null, 2);
    const blob = new Blob([conteudo], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `minhas-financas-backup-${agoraIso.slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    estado.ultimoBackup = agoraIso;
    App.Armazenamento.persistir();
    atualizarIndicador();

    // Se o lembrete bloqueante estava na tela, ele já pode sumir
    App.Modais.fechar("modal-lembrete-backup");

    App.Notificacoes.exibir("Backup exportado com sucesso.", "sucesso");
  }

  // ---------- IMPORTAR BACKUP (JSON) ----------

  function acionarSelecaoArquivo() {
    document.getElementById("entrada-arquivo-backup").click();
  }

  function aoSelecionarArquivo(evento) {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;

    const leitor = new FileReader();

    leitor.onload = () => {
      let dadosImportados;
      try {
        dadosImportados = JSON.parse(leitor.result);
      } catch (erro) {
        App.Notificacoes.exibir("Este arquivo não é um backup válido (JSON corrompido).", "erro");
        evento.target.value = "";
        return;
      }

      // Checagem simples de que o arquivo tem a "cara" de um backup do app
      const pareceValido = dadosImportados && typeof dadosImportados === "object"
        && dadosImportados.meses && dadosImportados.mesAtual;

      if (!pareceValido) {
        App.Notificacoes.exibir("Este arquivo não parece ser um backup do MinhasFinanças.", "erro");
        evento.target.value = "";
        return;
      }

      App.Modais.confirmar(
        {
          titulo: "Importar backup",
          mensagem: "Importar este arquivo vai substituir TODOS os dados atuais deste navegador. Essa ação não pode ser desfeita. Deseja continuar?",
          textoConfirmar: "Importar e substituir",
          variante: "perigo"
        },
        () => {
          // A data de "último backup" passa a ser a data de exportação gravada no próprio arquivo
          dadosImportados.ultimoBackup = dadosImportados.exportadoEm || dadosImportados.ultimoBackup || null;
          App.Armazenamento.substituirEstado(dadosImportados);
          App.Principal.renderizarTudo();
          App.Notificacoes.exibir("Backup importado com sucesso.", "sucesso");
          verificarLembreteBackup();
        }
      );

      // Limpa o input para permitir escolher o mesmo arquivo novamente no futuro, se precisar
      evento.target.value = "";
    };

    leitor.onerror = () => {
      App.Notificacoes.exibir("Não foi possível ler o arquivo selecionado.", "erro");
    };

    leitor.readAsText(arquivo);
  }

  // ---------- BAIXAR PLANILHA (EXCEL) ----------

  function exportarPlanilha() {
    const estado = App.Armazenamento.obterEstado();
    const chavesOrdenadas = Object.keys(estado.meses).sort((a, b) => a.localeCompare(b));

    const linhasTransacoes = [];
    const linhasResumo = [];

    chavesOrdenadas.forEach((chave) => {
      const mes = estado.meses[chave];
      const totais = App.Transacoes.calcularTotais(chave);

      linhasResumo.push({
        "Mês": App.Utilitarios.obterRotuloMes(chave),
        "Status": mes.status === "aberto" ? "Aberto" : "Fechado",
        "Recebido": totais.recebido,
        "Investido": totais.investido,
        "Gasto": totais.gasto,
        "Saldo": totais.saldo
      });

      mes.transacoes.forEach((transacao) => {
        linhasTransacoes.push({
          "Mês": App.Utilitarios.obterRotuloMes(chave),
          "Data": App.Utilitarios.formatarDataBr(transacao.data),
          "Tipo": App.Utilitarios.capitalizar(transacao.tipo),
          "Categoria": transacao.categoria,
          "Descrição": transacao.descricao,
          "Valor": transacao.valor
        });
      });
    });

    if (linhasTransacoes.length === 0) {
      App.Notificacoes.exibir("Ainda não há transações para exportar.", "info");
      return;
    }

    const linhasMetas = (estado.metas || []).map((meta) => {
      const progresso = App.Metas.calcularProgresso(meta);
      const mesReferenciaTexto = meta.tipo === "acumulado"
        ? "Sem prazo fixo"
        : meta.recorrente
          ? "Recorrente (mês atual)"
          : App.Utilitarios.obterRotuloMes(meta.mesReferencia);

      return {
        "Título": meta.titulo,
        "Tipo": App.Metas.obterRotuloTipo(meta.tipo),
        "Categoria": meta.categoria || "Todas",
        "Mês de referência": mesReferenciaTexto,
        "Valor alvo": meta.valorAlvo,
        "Valor atual": progresso.valorAtual,
        "Progresso": `${Math.round(progresso.percentual)}%`
      };
    });

    const planilha = XLSX.utils.book_new();
    const abaTransacoes = XLSX.utils.json_to_sheet(linhasTransacoes);
    const abaResumo = XLSX.utils.json_to_sheet(linhasResumo);

    XLSX.utils.book_append_sheet(planilha, abaTransacoes, "Transações");
    XLSX.utils.book_append_sheet(planilha, abaResumo, "Resumo Mensal");

    if (linhasMetas.length > 0) {
      const abaMetas = XLSX.utils.json_to_sheet(linhasMetas);
      XLSX.utils.book_append_sheet(planilha, abaMetas, "Metas");
    }

    const dataArquivo = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(planilha, `minhas-financas-${dataArquivo}.xlsx`);

    App.Notificacoes.exibir("Planilha baixada com sucesso.", "sucesso");
  }

  // ---------- INDICADOR DE STATUS DO BACKUP ----------

  function atualizarIndicador() {
    const estado = App.Armazenamento.obterEstado();
    const ponto = document.getElementById("ponto-status-backup");
    const texto = document.getElementById("texto-status-backup");

    if (!estado.ultimoBackup) {
      ponto.className = "indicador-backup__ponto indicador-backup__ponto--atrasado";
      texto.textContent = "Nunca foi feito backup. Exporte seus dados para não correr riscos.";
      return;
    }

    const dias = App.Utilitarios.diasEntre(estado.ultimoBackup, new Date().toISOString());

    let classeStatus = "indicador-backup__ponto--ok";
    if (dias >= DIAS_LIMITE_BACKUP) classeStatus = "indicador-backup__ponto--atrasado";
    else if (dias >= DIAS_LIMITE_BACKUP - 2) classeStatus = "indicador-backup__ponto--atencao";

    ponto.className = `indicador-backup__ponto ${classeStatus}`;

    if (dias <= 0) texto.textContent = "Último backup: hoje.";
    else if (dias === 1) texto.textContent = "Último backup: há 1 dia.";
    else texto.textContent = `Último backup: há ${dias} dias.`;
  }

  // ---------- LEMBRETE SEMANAL BLOQUEANTE ----------

  // Verifica se já passou uma semana sem backup e, se sim, trava a tela até o usuário fazer um
  function verificarLembreteBackup() {
    const estado = App.Armazenamento.obterEstado();
    // Se nunca houve backup, a contagem começa da data de instalação do app neste navegador
    const dataReferencia = estado.ultimoBackup || estado.instaladoEm;
    const dias = App.Utilitarios.diasEntre(dataReferencia, new Date().toISOString());

    if (dias >= DIAS_LIMITE_BACKUP) {
      document.getElementById("dias-sem-backup").textContent = dias;
      App.Modais.abrir("modal-lembrete-backup", { bloqueante: true });
    }
  }

  // ---------- INICIALIZAÇÃO ----------

  function inicializar() {
    document.getElementById("botao-exportar-backup").addEventListener("click", exportarJSON);
    document.getElementById("botao-importar-backup").addEventListener("click", acionarSelecaoArquivo);
    document.getElementById("entrada-arquivo-backup").addEventListener("change", aoSelecionarArquivo);
    document.getElementById("botao-baixar-planilha").addEventListener("click", exportarPlanilha);
    document.getElementById("botao-fazer-backup-agora").addEventListener("click", exportarJSON);

    atualizarIndicador();
  }

  return { inicializar, atualizarIndicador, verificarLembreteBackup, exportarJSON };

})();
