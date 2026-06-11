const services = require("./service");

async function main() {
  try {
    console.log("\n--- INICIANDO NOVO CICLO ---");

    // 1. Escrita: Cliente
    const cliente = await services.inserirCliente();
    console.log(
      `[ESCRITA - PRIMÁRIO] Cliente criado: ID ${cliente.id} | Nome: ${cliente.nome} | Email: ${cliente.email}`,
    );

    // 2. Escrita: Produto (Cria por padrao 2 para o pedido)
    const prod1 = await services.inserirProduto();
    const prod2 = await services.inserirProduto();
    console.log(
      `[ESCRITA - PRIMÁRIO] Produto criado: ID ${prod1.id} | Descrição: ${prod1.descricao} | Valor: R$${prod1.valor} | Estoque: ${prod1.estoque}`,
    );
    console.log(
      `[ESCRITA - PRIMÁRIO] Produto criado: ID ${prod2.id} | Descrição: ${prod2.descricao} | Valor: R$${prod2.valor} | Estoque: ${prod2.estoque}`,
    );

    // 3. Criação de Pedido
    // Sorteia QUALQUER cliente do banco (pode ser o que acabou de criar ou um antiggo)
    const clienteSorteado = await services.buscarClienteAleatorio();
    console.log(
      `[INFO] Cliente sorteado para receber o pedido: ID ${clienteSorteado.id} | Nome: ${clienteSorteado.nome}`,
    );

    // Cria o pedido vinculando ao cliente sorteado
    const pedido = await services.criarPedido(clienteSorteado.id, [
      prod1,
      prod2,
    ]);
    console.log(
      `[ESCRITA - PRIMÁRIO] Pedido criado: ID ${pedido.id} | Cliente ID: ${pedido.clienteId} | Total: R$${pedido.valorTotal} | Qtd Itens: ${pedido.qtdItens}`,
    );

    // Delay de 1 sec pra garantir a replicação no banco do GCP antes de ler
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 4. Leitura: Buscar Pedido
    const pedidoLido = await services.buscarPedidoPorId(pedido.id);
    console.log(`\n[LEITURA - RÉPLICA] Buscando Pedido ${pedido.id}:`);
    console.log(
      ` Cliente: ${pedidoLido.cliente} | Total: R$${pedidoLido.valor_total} | Status: ${pedidoLido.status}`,
    );

    // 4. Leitura: Buscar Itens
    const itens = await services.buscarItensPedido(pedido.id);
    console.log(`[LEITURA - RÉPLICA] Itens do Pedido ${pedido.id}:`);
    itens.forEach((item) => {
      console.log(` -> Produto: ${item.produto} | Qtd: ${item.quantidade}`);
    });

    // 4.3 Leitura: Histórico do Cliente (sorteado para receber o pedido)
    const historico = await services.buscarHistoricoCliente(clienteSorteado.id);
    console.log(
      `\n[LEITURA - RÉPLICA] Histórico do Cliente ID ${clienteSorteado.id} (Últimos 5):`,
    );
    if (historico.length > 0) {
      historico.forEach((hist) => {
        console.log(
          ` -> Pedido ${hist.id} - R$ ${parseFloat(hist.valor_total).toFixed(2)}`,
        );
      });
    } else {
      console.log(` -> Nenhum pedido anterior encontrado.`);
    }

    // 4.4 Leitura: Relatório Agregado
    const relatorio = await services.gerarRelatorioAgregado();
    console.log(`\n[LEITURA - RÉPLICA] Relatório Agregado Global:`);
    console.log(` -> Quantidade total de pedidos: ${relatorio.qtd_pedidos}`);
    console.log(
      ` -> Valor médio dos pedidos: R$ ${parseFloat(relatorio.valor_medio || 0).toFixed(2)}`,
    );
    console.log(
      ` -> Valor total vendido: R$ ${parseFloat(relatorio.valor_total_vendido || 0).toFixed(2)}\n`,
    );
  } catch (error) {
    console.error("Erro no ciclo:", error.message);
  }
}

console.log("Iniciando gerador de dados Grupo 4...");
setInterval(main, 5000);

main();
