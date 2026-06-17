
class Colheita {
    constructor(db, dados = {}) {
        this.db = db;


        this.id = dados.id || null;
        this.plantio_id = dados.plantio_id || null;
        this.lote_colheita = dados.lote_colheita || null;
        this.data_colheita = dados.data_colheita || null;
        this.data_validade = dados.data_validade || null;
        this.quantidade = dados.quantidade || null;
        
        this.quantidade_atual = dados.quantidade_atual !== undefined ? dados.quantidade_atual : this.quantidade;
        this.status = dados.status || 'Disponível';
    }

    validarParaCadastro() {
        if (!this.plantio_id || !this.data_colheita || !this.quantidade) {
            throw new Error("Plantio, data de colheita e quantidade são obrigatórios.");
        }
        if (isNaN(this.quantidade) || this.quantidade <= 0) {
            throw new Error("A quantidade deve ser um número maior que zero.");
        }
    }

    verificarCarencia() {
        const aplicacoes = this.db.prepare(`
            SELECT a.data_aplicacao, m.periodo_carencia 
            FROM aplicacoes a 
            JOIN medidas m ON a.medida_id = m.id 
            WHERE a.plantio_id = ?
        `).all(this.plantio_id);
        
        const hoje = new Date(); 
        hoje.setHours(0, 0, 0, 0);
        
        for (const app of aplicacoes) {
            if (app.periodo_carencia) {
                const dataExpiracao = new Date(app.data_aplicacao + "T00:00:00");
                dataExpiracao.setDate(dataExpiracao.getDate() + parseInt(app.periodo_carencia, 10));
                
                if (hoje < dataExpiracao) {
                    return { sucesso: false, mensagem: "Ainda existe medida protetiva em carência para este plantio." };
                }
            }
        }
        return { sucesso: true };
    }

    calcularValidade() {
        const plantio = this.db.prepare("SELECT validade_dias FROM plantios WHERE id = ?").get(this.plantio_id);
        const diasValidade = plantio && plantio.validade_dias ? parseInt(plantio.validade_dias, 10) : 0;

        const dataValidadeObj = new Date(this.data_colheita + "T00:00:00");
        dataValidadeObj.setDate(dataValidadeObj.getDate() + diasValidade);
        
        this.data_validade = dataValidadeObj.toISOString().split('T')[0];
    }

    gerarLote() {
        const dataParsed = new Date(this.data_colheita + "T00:00:00");
        const prefixo = `${dataParsed.getFullYear()}-${String(dataParsed.getMonth() + 1).padStart(2, '0')}-`;
        const rowCount = this.db.prepare(`SELECT COUNT(*) as total FROM colheitas WHERE lote_colheita LIKE ?`).get(prefixo + '%');
        
        this.lote_colheita = prefixo + String(rowCount.total + 1).padStart(4, '0');
    }

    cadastrar() {
        try {
            this.validarParaCadastro();

            const carenciaLivre = this.verificarCarencia();
            if (!carenciaLivre.sucesso) return carenciaLivre;

            this.calcularValidade();
            this.gerarLote();

            this.db.prepare(`
                INSERT INTO colheitas (plantio_id, lote_colheita, data_colheita, data_validade, quantidade, quantidade_atual) 
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                this.plantio_id, this.lote_colheita, this.data_colheita, 
                this.data_validade, parseFloat(this.quantidade), parseFloat(this.quantidade_atual)
            );
            
            return { sucesso: true, lote: this.lote_colheita, data_validade: this.data_validade };
        } catch (e) { 
            return { sucesso: false, mensagem: e.message }; 
        }
    }

    buscarLotes() {
        try {
            return this.db.prepare(`
                SELECT c.lote_colheita as id, c.plantio_id, c.data_colheita, c.data_validade, c.quantidade, c.quantidade_atual, c.status, 
                       p.nome as produto, p.local, p.cor 
                FROM colheitas c 
                JOIN plantios p ON c.plantio_id = p.id
                ORDER BY c.data_colheita DESC
            `).all();
        } catch (e) { 
            return []; 
        }
    }

    alterarStatusLote(lote_id, status) {
        try {
            this.db.prepare("UPDATE colheitas SET status = ? WHERE lote_colheita = ?").run(status, lote_id);
            return { sucesso: true };
        } catch (err) { 
            return { sucesso: false, mensagem: err.message }; 
        }
    }

    buscarEstoqueValido(plantio_id) {
        try {
            const hojeObj = new Date();
            const hojeString = `${hojeObj.getFullYear()}-${String(hojeObj.getMonth() + 1).padStart(2, '0')}-${String(hojeObj.getDate()).padStart(2, '0')}`;

            const resultado = this.db.prepare(`
                SELECT SUM(CAST(quantidade_atual AS REAL)) as estoque_total, MIN(data_validade) as validade_proxima
                FROM colheitas 
                WHERE plantio_id = ? AND data_validade >= ? AND quantidade_atual > 0
            `).get(plantio_id, hojeString);

            return { 
                sucesso: true, 
                estoque_total: resultado.estoque_total || 0,
                validade_proxima: resultado.validade_proxima || null
            };
        } catch (e) {
            return { sucesso: false, mensagem: e.message, estoque_total: 0, validade_proxima: null };
        }
    }
}

module.exports = Colheita;