
class Venda {
    constructor(db, dados = {}) {
        this.db = db;

        this.id = dados.id || null;
        this.loteId = dados.loteId || null;
        this.cliente = dados.cliente || null;
        this.cnpj = dados.cnpj || null;
        this.quantidade = dados.quantidade ? parseFloat(dados.quantidade) : 0;
        this.valorUnitario = dados.valorUnitario ? parseFloat(dados.valorUnitario) : 0;
        this.valorTotal = dados.valorTotal ? parseFloat(dados.valorTotal) : 0;
        this.data = dados.data || null;
        this.obs = dados.obs || null;
    }

    validarParaRegistro() {
        if (!this.loteId) {
            throw new Error("O Lote de origem é obrigatório para realizar a venda.");
        }
        if (this.quantidade <= 0) {
            throw new Error("A quantidade vendida deve ser maior que zero.");
        }
        if (!this.data) {
            throw new Error("A data da venda é obrigatória.");
        }
    }

    registrar() {
        try {
            this.validarParaRegistro();

            const transaction = this.db.transaction(() => {
                
                const loteInfo = this.db.prepare("SELECT quantidade_atual FROM colheitas WHERE lote_colheita = ?").get(this.loteId);
                
                if (!loteInfo || loteInfo.quantidade_atual < this.quantidade) {
                    throw new Error("Estoque insuficiente neste lote para realizar a venda.");
                }
                
                const info = this.db.prepare(`
                    INSERT INTO vendas (lote_colheita, cliente, cnpj, quantidade, valor_unitario, valor_total, data_venda, observacoes) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `).run(
                    this.loteId, this.cliente, this.cnpj, this.quantidade, 
                    this.valorUnitario, this.valorTotal, this.data, this.obs
                );
                
                this.id = info.lastInsertRowid;
                
                const novoEstoque = loteInfo.quantidade_atual - this.quantidade;
                const novoStatus = novoEstoque <= 0 ? 'Indisponível' : 'Disponível';
                
                this.db.prepare("UPDATE colheitas SET quantidade_atual = ?, status = ? WHERE lote_colheita = ?")
                       .run(novoEstoque, novoStatus, this.loteId);
            });
            
            transaction();
            return { sucesso: true };
        } catch (e) { 
            return { sucesso: false, mensagem: e.message }; 
        }
    }
}

module.exports = Venda;