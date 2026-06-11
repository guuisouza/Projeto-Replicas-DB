const { faker } = require("@faker-js/faker");
const { writePool, getReadConnection } = require("./database");

const NOME_GRUPO = "Grupo_4_FGJRY";

async function inserirCliente() {
  const nome = faker.person.fullName();
  const email = `${Date.now()}_${faker.internet.email()}`;

  const [result] = await writePool.query(
    "INSERT INTO cliente (nome, email, criado_por) VALUES (?, ?, ?)",
    [nome, email, NOME_GRUPO],
  );

  return {
    id: result.insertId,
    nome,
    email,
  };
}

async function inserirProduto() {
  const descricao = faker.commerce.productName();
  const categoria = faker.commerce.department();
  const valor = faker.commerce.price({ min: 10, max: 2000 });
  const estoque = faker.number.int({ min: 1, max: 100 });

  const [result] = await writePool.execute(
    `INSERT INTO produto (descricao, categoria, valor, estoque, criado_por) VALUES (?, ?, ?, ?, ?)`,
    [descricao, categoria, valor, estoque, NOME_GRUPO],
  );
  return { id: result.insertId, descricao, valor, estoque };
}

async function criarPedido(clienteId, produtos) {
  let valorTotalCalculado = 0;
  const itensPreparados = [];

  // 1. Prepara os itens e calcula o valor matematico EXATO
  for (const produto of produtos) {
    const quantidade = faker.number.int({ min: 1, max: 3 });

    // Pega o valor real do produto
    const valorUnitario = parseFloat(produto.valor);

    valorTotalCalculado += quantidade * valorUnitario;

    itensPreparados.push({
      produtoId: produto.id,
      quantidade: quantidade,
      valorUnitario: valorUnitario,
    });
  }

  const status = "FINALIZADO";

  // 2. Cria o pedido com o valor total calculado
  const [pedidoResult] = await writePool.execute(
    `INSERT INTO pedido (cliente_id, valor_total, status, criado_por) VALUES (?, ?, ?, ?)`,
    [clienteId, valorTotalCalculado, status, NOME_GRUPO],
  );
  const pedidoId = pedidoResult.insertId;

  // 3. Insere os itens vinculados ao ID do pedido recem criado
  for (const item of itensPreparados) {
    await writePool.execute(
      `INSERT INTO pedido_item (pedido_id, produto_id, quantidade, valor_unitario) VALUES (?, ?, ?, ?)`,
      [pedidoId, item.produtoId, item.quantidade, item.valorUnitario],
    );
  }

  return {
    id: pedidoId,
    clienteId,
    valorTotal: valorTotalCalculado.toFixed(2),
    qtdItens: produtos.length,
  };
}

// -==-=-=--=-=-=- Para a aprte de leituras (read):

// 4.1 — Buscar pedido - Consultar o pedido recem criado
async function buscarPedidoPorId(pedidoId) {
  const db = getReadConnection();
  const [rows] = await db.execute(
    `
        SELECT p.id, c.nome as cliente, p.valor_total, p.status 
        FROM pedido p
        JOIN cliente c ON p.cliente_id = c.id
        WHERE p.id = ?
    `,
    [pedidoId],
  );
  return rows[0];
}

// 4.2 — Buscar itens do pedido - Consultar individualmente cada item do pedido.
async function buscarItensPedido(pedidoId) {
  const db = getReadConnection();
  const [rows] = await db.execute(
    `
        SELECT pi.id, pr.descricao as produto, pi.quantidade 
        FROM pedido_item pi
        JOIN produto pr ON pi.produto_id = pr.id
        WHERE pi.pedido_id = ?
    `,
    [pedidoId],
  );
  return rows;
}

// 4.3 — Histórico do cliente - Buscar os  5 últimos pedidos do cliente
async function buscarHistoricoCliente(clienteId) {
  const db = getReadConnection();
  const [rows] = await db.execute(
    `
        SELECT id, valor_total 
        FROM pedido 
        WHERE cliente_id = ? 
        ORDER BY criado_em DESC 
        LIMIT 5
    `,
    [clienteId],
  );
  return rows;
}

// 4.4 Relatório agregado
async function gerarRelatorioAgregado() {
  const db = getReadConnection();
  const [rows] = await db.execute(`
        SELECT 
            COUNT(id) as qtd_pedidos, 
            AVG(valor_total) as valor_medio, 
            SUM(valor_total) as valor_total_vendido 
        FROM pedido
    `);
  return rows[0];
}

// Função auxiliar para pegar um cliente aleatório (Leitura)
async function buscarClienteAleatorio() {
  const db = getReadConnection();
  const [rows] = await db.execute(
    `SELECT id, nome, email FROM cliente ORDER BY RAND() LIMIT 1`,
  );
  return rows[0]; // Pode ser undefined se o banco estiver vazio
}

// GET /clientes/{id}/pedidos
async function buscarTodosPedidosPorCliente(clienteId) {
  const db = getReadConnection();
  const [rows] = await db.execute(
    `
        SELECT id, valor_total, status, criado_em 
        FROM pedido 
        WHERE cliente_id = ? 
        ORDER BY criado_em DESC
    `,
    [clienteId],
  );
  return rows;
}

// GET /produtos/baixo-estoque
async function buscarProdutosBaixoEstoque() {
  const db = getReadConnection();
  const [rows] = await db.execute(`
        SELECT id, descricao, estoque, valor 
        FROM produto 
        WHERE estoque < 10 
        ORDER BY estoque ASC
    `);
  return rows;
}

module.exports = {
  inserirCliente,
  inserirProduto,
  criarPedido,
  buscarPedidoPorId,
  buscarItensPedido,
  buscarHistoricoCliente,
  gerarRelatorioAgregado,
  buscarClienteAleatorio,
  buscarTodosPedidosPorCliente,
  buscarProdutosBaixoEstoque,
};
