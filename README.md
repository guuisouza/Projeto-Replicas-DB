# Atividade: Replicação de Banco de Dados com Separação de Leitura e Escrita

Este repositório contém a implementação da atividade prática de Banco de Dados em Nuvem, com foco em alta disponibilidade, roteamento de conexões e geração contínua de massa de dados.

O objetivo principal do projeto é garantir o funcionamento de uma aplicação conectada a um ambiente MySQL com uma instância primária (write) e múltiplas instâncias secundárias (read), demonstrando a capacidade de inclusão de N réplicas.

---

## 👥 Equipe e Contribuições

> **Detalhe sobre os commits:** O desenvolvimento central desta aplicação foi realizado de forma online e conjunta em uma chamada no meet e através de sessões de _Pair Programming_ utilizando uma única máquina (Live Share). Por uma questão de organização local e resolução de conflitos de merge de última hora, decidimos unificar os arquivos e realizar um _squash_ no momento do push, resultando em um único autor no repositório final. Abaixo está o detalhamento das responsabilidades de cada membro do grupo:

- **Guilherme (Líder Técnico / Arquitetura):** Responsável pela configuração do roteamento inteligente de banco de dados (`database.js`), desenvolvimento do motor de execução contínua (`runner.js`), arquitetura da API REST e integração geral do projeto.
- **Rafael Victor:** Desenvolvimento da lógica de inserção transacional, cálculos de valores de pedido baseados nos itens dinâmicos e implementação da biblioteca de dados falsos para as entidades.
- **Jorge Patrocínio:** Estruturação das consultas SQL da camada de leitura, desenvolvimento dos `JOINs`, funções de agregação (`SUM`, `COUNT`, `AVG`) e regras de limitação para o histórico de clientes.
- **Frederico Pessoa Barbosa:** Validação do esquema relacional das tabelas e estruturação das lógicas de referências entre pedidos, produtos e clientes.
- **Yago:** Revisão de código, testes de carga dos endpoints de leitura da API REST e auxílio na modelagem das respostas em formato JSON.

---

## 🧠 Arquitetura e Lógica de Implementação

O projeto foi construído em Node.js (JavaScript puro) para garantir uma execução contínua e imune a problemas de tipagem estrita durante demonstrações ao vivo. A lógica foi dividida em quatro pilares principais:

### 1. Roteamento de Conexões (Load Balancing)

Para atender à exigência de separação entre operações de escrita e leitura, evitamos o uso de ORMs pesados. Toda a gestão de infraestrutura é feita dinamicamente através de variáveis de ambiente.

A aplicação conta com um gerenciador central (`database.js`) que inicializa os pools de conexão de forma separada:

- **Pool de Escrita:** Aponta unicamente para a variável que define a instância primária. Todas as funções de `INSERT` consomem exclusivamente esta conexão.
- **Pools de Leitura (N Réplicas):** O sistema varre as variáveis de ambiente buscando dinamicamente qualquer host mapeado como réplica. Ele gera um _array_ de conexões e, a cada operação de `SELECT`, utiliza uma função matemática randômica para balancear a carga entre as réplicas disponíveis, provando o suporte irrestrito a N nós de leitura.

### 2. Serviços e Geração Aleatória

O arquivo `services.js` centraliza as lógicas de negócio. Para simular um ambiente real, implementamos bibliotecas de geração de dados dinâmicos.

- **Prevenção de Conflitos:** Para evitar erros de chaves únicas durante a geração contínua (ex: e-mail já existente), o sistema injeta um `timestamp` em milissegundos na string do e-mail.
- **Consistência Matemática:** Na criação de pedidos, a aplicação não gera um valor total arbitrário. Ela primeiro consolida o preço individual dos produtos escolhidos, multiplica pelas quantidades e insere o valor matematicamente exato na tabela principal do pedido, seguido pelas inserções nas tabelas filhas, garantindo a integridade financeira dos relatórios.

### 3. Motor de Execução Contínua (Runner)

Para demonstrar o fluxo de dados em tempo real, desenvolvemos um laço de repetição (`setInterval`) que opera de forma orgânica:

- **Crescimento de Base:** A cada ciclo, um cliente totalmente novo e dois produtos inéditos são inseridos na instância primária.
- **Distribuição de Histórico:** Na hora de efetuar a compra, o sistema faz uma leitura da réplica com ordenação aleatória para buscar qualquer cliente já existente no banco. Isso garante que alguns clientes comprem várias vezes, preenchendo as consultas de "últimos 5 pedidos" de maneira realista.
- Após as escritas, há um _delay_ intencional de 1 segundo para acomodar o atraso de replicação na nuvem (GCP) antes do sistema ler o resultado das réplicas secundárias.

### 4. API REST (Leitura Balanceada)

Aproveitando a arquitetura modular, a camada de API foi exposta através do microframework Express. Os endpoints (`/pedidos/:id`, `/clientes/:id/pedidos`, `/produtos/baixo-estoque`, `/relatorios/vendas`) reutilizam os mesmos serviços construídos para o motor contínuo.

Desta forma, a API herda automaticamente a característica de balanceamento de carga, batendo somente nas réplicas de leitura para servir os dados em formato JSON, isolando todo o tráfego HTTP da instância primária do banco.
