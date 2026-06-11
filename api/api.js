const express = require("express");
const cors = require("cors");
const services = require("../service");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;

// GET /pedidos/{id}
app.get("/pedidos/:id", async (req, res) => {
  try {
    const pedidoId = req.params.id;
    const pedido = await services.buscarPedidoPorId(pedidoId);

    if (!pedido) {
      return res.status(404).json({ erro: "Pedido não encontrado" });
    }

    const itens = await services.buscarItensPedido(pedidoId);
    pedido.itens = itens;

    res.json(pedido);
  } catch (error) {
    res.status(500).json({ erro: error.message });
  }
});

// GET /clientes/{id}/pedidos
app.get("/clientes/:id/pedidos", async (req, res) => {
  try {
    const clienteId = req.params.id;
    const pedidos = await services.buscarTodosPedidosPorCliente(clienteId);
    res.json(pedidos);
  } catch (error) {
    res.status(500).json({ erro: error.message });
  }
});

// GET /produtos/baixo-estoque
app.get("/produtos/baixo-estoque", async (req, res) => {
  try {
    const produtos = await services.buscarProdutosBaixoEstoque();
    res.json(produtos);
  } catch (error) {
    res.status(500).json({ erro: error.message });
  }
});

// GET /relatorios/vendas
app.get("/relatorios/vendas", async (req, res) => {
  try {
    const relatorio = await services.gerarRelatorioAgregado();
    res.json({
      quantidade_total_pedidos: relatorio.qtd_pedidos,
      valor_medio_pedidos: parseFloat(relatorio.valor_medio || 0).toFixed(2),
      valor_total_vendido: parseFloat(
        relatorio.valor_total_vendido || 0,
      ).toFixed(2),
    });
  } catch (error) {
    res.status(500).json({ erro: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API Grupo 4 rodando na porta ${PORT}`);
  console.log(
    `Rotas disponíveis:(Ex: http://localhost:3000/relatorios/vendas)`,
  );
});
