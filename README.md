# Bucksmith Power Design

Aplicação web para dimensionamento de conversores CC-CC abaixadores (Buck), com cálculo do indutor, seleção de núcleos magnéticos, análise de MOSFETs e diodos e geração de relatório técnico.

[Acessar a aplicação](https://bucksmith-power-design.lovable.app)

## O Problema e a Motivação

Nas disciplinas de Eletrônica de Potência, o dimensionamento era realizado em uma planilha compartilhada. Esse processo apresentava dois problemas críticos:

1. **Edição simultânea sem cópias individuais:** vários alunos editavam o mesmo arquivo, sobrescrevendo dados ou quebrando fórmulas com frequência. Isso comprometia a confiabilidade dos resultados e dificultava o trabalho de cada estudante.
2. **Ausência de indicação automática do núcleo físico:** a planilha calculava os parâmetros necessários, mas não indicava automaticamente qual núcleo magnético disponível atendia ao projeto.

O Bucksmith Power Design transforma esse fluxo em uma ferramenta interativa: cada usuário configura seu próprio projeto sem alterar uma planilha compartilhada, acompanha as fórmulas e os resultados e recebe recomendações de componentes a partir de catálogos integrados. O cálculo do indutor reproduz o método da planilha Mathcad do professor Edilson Mineiro.

## Funcionalidades Principais

### Cálculo elétrico do conversor

- Cálculo da razão cíclica (*duty cycle*), corrente de saída e carga equivalente a partir das tensões e da potência.
- Dois modos de entrada: **Pelo conversor**, com grandezas derivadas das especificações, e **Como na planilha**, com indutância, correntes e razão cíclica informadas diretamente.
- Indutância informada pelo usuário ou calculada a partir do ripple de corrente desejado; quando a indutância é informada no modo conversor, a ondulação é calculada a partir dela.
- Cálculo de corrente média, eficaz e de pico, ondulação de corrente e variação de fluxo magnético.
- Dimensionamento do capacitor de saída: capacitância calculada, valor comercial, tensão nominal, ESR máxima e corrente eficaz, considerando o ripple de tensão especificado.
- Cálculo da indutância crítica e identificação da fronteira entre condução contínua (CCM) e descontínua (DCM).

### Dimensionamento do indutor e seleção de núcleo

- Catálogo de **17 núcleos magnéticos** das famílias Thornton e Magmattec, com propriedades magnéticas e dimensões mecânicas.
- Seleção automática do núcleo de menor volume que atende ao produto de áreas `Ae·Aw` requerido, ou escolha manual pelo usuário.
- Cálculo do número de espiras, entreferro, diâmetro do feixe e número de camadas.
- Seleção automática ou manual da bitola AWG, considerando a profundidade de penetração por efeito pelicular.
- Cálculo da quantidade de fios em paralelo, áreas de cobre com e sem isolamento e densidade de corrente final.
- Verificação da ocupação da janela pelo fator `k_u`, com alertas de execução, efeito pelicular, camadas elevadas e risco de saturação.
- Consulta ao catálogo com destaque para o núcleo selecionado e indicação dos modelos cujo produto de áreas é insuficiente.

### Desenho técnico do núcleo em escala 1:1

- Vistas frontal e superior em SVG, com cotas em milímetros.
- Representação do núcleo montado, entreferro e enrolamento correspondente ao projeto.
- Escala real **1:1** e ampliação de até **4×** na tela.
- Régua de 50 mm para conferir a escala de impressão.
- Alertas de incoerência das dimensões mecânicas e destaque das espiras que excedem a largura da janela no modelo geométrico.

### Gráficos e análise de perdas

- Forma de onda triangular da corrente no indutor ao longo de dois períodos, segundo o modelo CCM.
- Espectro harmônico da ondulação de corrente, com quantidade de harmônicos configurável.
- Perdas no núcleo por histerese e correntes parasitas.
- Perdas no cobre em corrente contínua e alternada, incluindo os efeitos pelicular e de proximidade no modelo de cálculo.
- Barras comparativas das perdas do indutor e dos semicondutores, além de estimativa de rendimento.
- Tabelas com grandezas, unidades e fórmulas para acompanhar o dimensionamento.

### Análise de semicondutores

- Suporte ao **Buck regular** (MOSFET e diodo de roda livre) e ao **Buck síncrono** (dois MOSFETs).
- Avaliação de **10 MOSFETs** e **11 diodos** do catálogo, com margens configuráveis de tensão e corrente.
- Ordenação dos componentes por atendimento aos requisitos elétricos e perda total estimada, com indicação dos motivos de reprovação.
- Estimativas de perdas de condução, comutação, capacitância de saída, recuperação reversa e condução do diodo de corpo durante o tempo morto, conforme a topologia.
- Cálculo da potência de acionamento do gate, temperatura de junção sem dissipador e resistência térmica necessária para o dissipador da chave alta.
- Alertas para temperatura elevada, componentes insuficientes e operação em DCM.

### Comparação de cenários e conferência com a planilha

A aba **Planilha × Site** compara o cenário de referência do professor com os resultados calculados pela aplicação. Ela apresenta os valores do Mathcad, os valores do site e suas diferenças, incluindo os harmônicos, e permite carregar as entradas de referência no projeto atual.

Essa conferência é acompanhada por testes automatizados do motor de cálculo. A comparação implementada é com o **cenário fixo da planilha**, não uma comparação simultânea entre múltiplos projetos personalizados.

### Relatório técnico em PDF/A4 e arquivos de projeto

- O botão **Salvar PDF** abre a impressão do navegador, permitindo salvar um relatório em PDF com layout A4.
- O relatório reúne resumo, fio, núcleo, execução, perdas, desenho técnico e análise de semicondutores; as abas de conferência e catálogo ficam fora da impressão.
- O desenho é incluído em escala 1:1. Para preservar as dimensões físicas, utilizar papel A4 e escala de impressão de **100%**, conferindo a régua impressa.
- Exportação e importação das entradas do projeto em **JSON**.
- Recuperação das configurações pelo armazenamento local do navegador e opção de restaurar os valores padrão.

> **Limites do modelo:** a aplicação é uma ferramenta de dimensionamento, não um simulador de circuito transitório. A análise elétrica dos semicondutores usa aproximações de CCM e sinaliza a entrada em DCM, sem resolver integralmente esse regime. As recomendações automáticas e o desenho não substituem a conferência de montagem, os datasheets dos fabricantes e a validação experimental. Os parâmetros dos semicondutores e as estimativas térmicas são valores típicos.

## Tecnologias Utilizadas e Estrutura de Pastas

| Tecnologia | Utilização |
| --- | --- |
| **React 19** | Interface interativa e atualização dos resultados conforme as entradas. |
| **TypeScript** | Tipagem dos parâmetros, catálogos e resultados de cálculo. |
| **TanStack Start e TanStack Router** | Estrutura da aplicação e roteamento baseado em arquivos. |
| **Vite** | Servidor de desenvolvimento e empacotamento da aplicação. |
| **Tailwind CSS 4** | Estilos, adaptação da interface a diferentes telas e regras de impressão. |
| **shadcn/ui e Radix UI** | Elementos de interface, como abas e botões. |
| **SVG** | Desenhos técnicos, régua e gráficos de corrente e harmônicos. |
| **Vitest e Testing Library** | Testes dos cálculos e da aplicação. |

```text
src/
├── components/
│   ├── buck/
│   │   ├── Charts.tsx         # Formas de onda, espectro e barras de perdas
│   │   ├── CompareTab.tsx     # Conferência Mathcad × aplicação
│   │   ├── CoreDrawing.tsx    # Desenho técnico do núcleo e régua
│   │   ├── InputsPanel.tsx    # Entradas do projeto e opções de componentes
│   │   ├── SemisTab.tsx       # Resultados de semicondutores e capacitor
│   │   └── ui.tsx             # Indicadores, tabelas, símbolos e alertas
│   └── ui/                   # Elementos reutilizáveis da interface
├── hooks/                    # Hooks auxiliares da interface
├── lib/
│   ├── buck/
│   │   ├── catalog.ts        # Catálogos de núcleos e componentes
│   │   ├── inductor.ts       # Motor de cálculo do indutor e referência Mathcad
│   │   ├── semis.ts          # Esforços, perdas e seleção de semicondutores
│   │   ├── format.ts         # Formatação numérica e unidades SI
│   │   └── buck.test.ts      # Testes dos cálculos e da referência
│   └── …                     # Utilitários e tratamento de erros
├── routes/
│   ├── __root.tsx            # Estrutura compartilhada da aplicação
│   └── index.tsx             # Tela de projeto, abas e exportação
├── test/                     # Configuração e testes da aplicação
├── router.tsx                # Configuração do roteador
├── routeTree.gen.ts           # Árvore de rotas gerada automaticamente
├── start.ts                  # Configuração do TanStack Start
├── server.ts                 # Entrada do servidor
└── styles.css                # Estilos globais e impressão A4
```

Os motores de cálculo ficam em `src/lib/buck/` como funções TypeScript puras, separados da apresentação em `src/components/buck/`. Essa organização permite testar os resultados diretamente contra os valores da planilha Mathcad.

## Como Executar Localmente

**Pré-requisitos:** Git e Bun instalado. O projeto inclui `bun.lock` para registrar as versões das dependências.

### 1. Clonar o repositório

```sh
git clone https://github.com/luizapereira62-web/bucksmith-power-design.git
cd bucksmith-power-design
```

### 2. Instalar as dependências

```sh
bun install
```

### 3. Iniciar a aplicação

```sh
bun run dev
```

Abra no navegador o endereço local informado pelo Vite no terminal.

### 4. Executar os testes

```sh
bun run test
```

Para executar apenas os testes de dimensionamento e conferência com a planilha:

```sh
bun run test src/lib/buck/buck.test.ts
```

## Autoria

Desenvolvido por **Maria Luiza Pereira** — Graduanda em **Engenharia de Controle e Automação (IFCE)**.
