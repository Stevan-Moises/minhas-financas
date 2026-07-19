# MinhasFinanças

Aplicativo web de controle financeiro pessoal, feito com **HTML, CSS e JavaScript puro** (sem frameworks, sem build step). Todos os dados ficam salvos no `localStorage` do navegador — não existe backend nem banco de dados.

> Projeto de portfólio focado em: semântica HTML correta, acessibilidade, SEO on-page, responsividade real (mobile-first) e um sistema de design autoral com identidade própria.

## ✨ Funcionalidades

- **Registro de transações** — recebido, investido e gasto, cada um com categorias próprias.
- **Metas financeiras** — quatro tipos, cada um com uma explicação de para que serve exibida no próprio formulário:
  - **Limite de gasto**: alerta se você ultrapassar um teto de gastos (opcionalmente numa categoria). Automático: soma todos os gastos do período.
  - **Meta de receita**: acompanha se sua receita atinge um valor mínimo (opcionalmente numa categoria). Também automático.
  - **Meta de investimento** e **Objetivo acumulado** (ex: "juntar R$ 10.000 para uma viagem"): **não** são automáticos. Como o saldo em caixa não pertence a nenhuma meta por padrão, essas duas só contam as transações de investimento que você **vincular explicitamente** a elas — o campo aparece na hora de registrar uma transação de investimento. Isso evita que duas metas diferentes contem o mesmo dinheiro só porque ele está "sobrando" no saldo.

  As metas automáticas (limite de gasto e receita) e a meta de investimento podem ser **recorrentes** — avaliadas automaticamente contra o mês em edição, sem precisar recriar a meta todo mês — ou fixas a um mês específico. A página de Metas agrupa tudo em seções (recorrentes, do mês atual, objetivos acumulados e um histórico recolhível de metas de outros meses).
- **Percentuais** — mostra que fatia do total recebido no mês foi investida, gasta ou sobrou de saldo, com detalhamento por categoria de gasto e de investimento.
- **Fechamento de mês** — como um talão de cheques: o usuário "fecha" o mês em edição (podendo escolher a qual mês aquele fechamento se refere) e o sistema abre automaticamente o mês seguinte.
- **Reabertura de mês** — qualquer mês fechado pode voltar a ser editado.
- **Histórico por mês e por ano** — todos os meses fechados ficam disponíveis para consulta, com totais e lista de transações; um alternador na mesma página troca para a visão por ano, com o total somado de cada ano e a lista de meses daquele ano.
- **Gráficos** (Chart.js): distribuição do mês atual (rosca), evolução mensal e evolução anual — dois gráficos combinados de barras (recebido/investido/gasto) com uma linha de saldo sobreposta, pensados para o usuário entender "o que aconteceu" de relance, sem precisar comparar linhas separadas.
- **Exportação para planilha Excel** (SheetJS) — baixa um `.xlsx` com transações, resumo mensal e metas.
- **Backup em JSON** — exportar e importar todos os dados do app (transações e metas) em um único arquivo `.json`.
- **Lembrete automático de backup** — se passarem 7 dias corridos sem um backup, um modal bloqueante impede o uso do app até que o usuário exporte os dados.
- **Modais de confirmação** em toda ação que cria, edita ou exclui algo (transações, metas, fechamento/reabertura de mês, importação de backup).
- **Feedback dos usuários** — formulário com categoria (elogio, ideia, sugestão ou problema), avaliação por estrelas e mensagem, enviado via [FormSubmit](https://formsubmit.co/) direto para o seu e-mail, sem precisar de backend e sem guardar nada no navegador. Veja a seção "Configurar o Feedback" mais abaixo para ativar o envio.
- **Tema claro/escuro**, com preferência salva.
- **Micro-interações discretas** — hover e clique com leve elevação, escala ou nudge em botões, cartões de meta, itens de histórico, chips e ícones; nada de animação em listas que são re-renderizadas o tempo todo (transações, percentuais), só nos momentos certos (abrir modal, toast, trocar de página).
- **Totalmente responsivo**, com menu lateral que vira uma gaveta deslizante no celular e a tabela de transações virando cartões.

## 🧭 Navegação

O app é dividido em páginas independentes, acessadas por um **menu lateral fixo** (uma gaveta deslizante no celular): Resumo, Metas, Percentuais, Gráficos, Transações, Histórico e Backup. A navegação usa o hash da URL (`#metas`, `#graficos`, etc.), então cada página pode ser acessada por um link direto e funciona com os botões de voltar/avançar do navegador — sem precisar de um framework de rotas.

## 🗂 Estrutura de arquivos

```
minhas-financas/
├── index.html              # Estrutura semântica: menu lateral + todas as páginas + modais
├── css/
│   └── styles.css          # Design tokens, layout do menu lateral e responsividade
├── js/
│   ├── utils.js            # Funções puras (formatação de moeda/data/percentual, ids, etc.)
│   ├── storage.js          # Toda a leitura/escrita no localStorage
│   ├── notifications.js    # Sistema de toasts
│   ├── modals.js           # Sistema genérico de modais e confirmação
│   ├── charts.js           # Configuração dos gráficos (Chart.js)
│   ├── transactions.js     # CRUD de transações, fechamento/reabertura de mês
│   ├── goals.js            # CRUD de metas e cálculo de progresso
│   ├── percentages.js      # Cálculo e renderização da página de Percentuais
│   ├── backup.js           # Exportar/importar JSON, planilha e lembrete semanal
│   ├── feedback.js         # Formulário de feedback, enviado direto por e-mail
│   └── main.js             # Inicialização geral, tema, menu lateral e roteador de páginas
└── assets/
    └── favicon.svg
```

> Os **nomes dos arquivos** seguem a convenção do mercado em inglês. Comentários, nomes de classes, ids, variáveis e funções continuam em português — o código é para ser lido por quem mantém o projeto, mas a estrutura de arquivos segue o padrão esperado por quem avalia o repositório.

Cada arquivo JS é um módulo isolado (padrão IIFE), pendurado em `window.App`. Não há build step: os arquivos são carregados diretamente via `<script defer>`. `App.Principal.renderizarTudo()` é o ponto único que redesenha a tela inteira depois de qualquer mudança nos dados — é chamado por `transactions.js`, `goals.js` e `backup.js` sempre que algo é criado, editado, excluído ou importado.

## 🎨 Sistema de design

O visual é inspirado em livro-caixa / talão financeiro:

- Números sempre em fonte monoespaçada (**IBM Plex Mono**) com alinhamento tabular, como um extrato de verdade.
- Título e rótulos em **Space Grotesk**; texto corrido em **Inter**.
- Cada mês tem um "carimbo" (selo rotacionado) indicando se está **Aberto** ou **Fechado**.
- Linhas de transação com régua horizontal, lembrando um registro de talão.
- Paleta funcional consistente em cartões, gráficos, badges e barras de progresso:
  - 🟢 Verde `#1E7A52` — recebido
  - 🔵 Azul `#2C5C97` — investido
  - 🟠 Terracota `#B23F2C` — gasto
  - 🟡 Dourado `#B8862A` — saldo / destaque
- **Tema escuro em cinza neutro** (grafite `#19191B`, sem tingimento verde ou azul), com as mesmas cores funcionais em tons mais vivos para manter contraste.

## ▶️ Como rodar

Como o app é 100% estático, basta abrir o `index.html` em qualquer navegador moderno — não precisa de servidor. Para uma experiência mais próxima de produção (e evitar qualquer bloqueio de segurança do navegador para `file://`), você também pode servir a pasta localmente:

```bash
# dentro da pasta do projeto
python3 -m http.server 8080
# depois acesse http://localhost:8080
```

## 📦 Bibliotecas externas usadas

- [Chart.js](https://www.chartjs.org/) — gráficos.
- [SheetJS (xlsx)](https://sheetjs.com/) — geração da planilha Excel.

Ambas são carregadas via CDN diretamente no `index.html`.

## 🔍 SEO

- `<title>` e `<meta name="description">` únicos e descritivos, atualizados para refletir as novas funcionalidades (metas, percentuais).
- `<meta name="keywords">`, `<meta name="author">`, `<meta name="robots" content="index, follow">` e `<link rel="canonical">`.
- Open Graph e Twitter Card (`og:title`, `og:description`, `og:locale`, `twitter:card`).
- Dados estruturados **schema.org/WebApplication** em JSON-LD.
- HTML semântico (`header`, `nav`, `main`, `section`, `footer`), hierarquia de headings única por documento (`h1` dinâmico na barra superior, `h2`/`h3` organizando cada página) e `lang="pt-BR"`.
- Como o menu lateral navega por hash (`#metas`, `#graficos`...) e não por JavaScript assíncrono, todo o conteúdo de todas as páginas já está presente no HTML carregado — nada depende de uma requisição extra para ser indexado.

## 📬 Configurar o Feedback

A página de Feedback usa o [FormSubmit](https://formsubmit.co/) para encaminhar as mensagens por e-mail sem precisar de backend. O e-mail de destino já está configurado em `js/feedback.js` (`EMAIL_DESTINO_FEEDBACK = "stevanmoises67@gmail.com"`). Falta só ativar:

1. Publique o site e envie um feedback de teste pela própria página.
2. O FormSubmit manda um e-mail de **confirmação** para `stevanmoises67@gmail.com` na primeira vez — clique no link de ativação dentro dele. A partir daí, todo feedback novo cai direto na caixa de entrada.

Se o envio online falhar por qualquer motivo (sem internet, e-mail ainda não confirmado, CORS, etc.), o formulário mostra uma mensagem de erro e deixa a pessoa tentar novamente — nada é salvo no navegador nem enviado por outro canal.

## 🔗 Configurar o rodapé

O rodapé já vem com créditos e um link para o portfólio do desenvolvedor, mas com uma URL de exemplo. Antes de publicar, troque `https://seuportfolio.com` pelo link real em **dois pontos** do `index.html` (busque por `<!-- Troque pelo link real do seu portfólio -->`): no link "Portfólio do desenvolvedor" e no nome "Stevan Moises" da assinatura no rodapé.

## ⚠️ Sobre os dados

Todos os seus **dados financeiros** (transações, metas, mês em edição) são salvos **apenas neste navegador**, neste aparelho. Limpar os dados de navegação, trocar de navegador ou de dispositivo apaga o histórico — por isso o app cobra backups regulares. Use os botões de **Exportar backup (JSON)** para guardar uma cópia dos seus dados fora do navegador.

A única exceção é a página de **Feedback**: ao enviar uma mensagem por lá, ela é encaminhada para o e-mail do desenvolvedor através do FormSubmit — é a única informação que sai do navegador, e só quando você decide enviá-la.
