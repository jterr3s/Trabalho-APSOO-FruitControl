
class Plantio {
    constructor(db, dados = {}) {
        this.db = db;

 
        this.id = dados.id || null;
        this.nome = dados.nome || null;
        this.data_plantio = dados.data_plantio || dados.data || null; 
        this.quantidade = dados.quantidade || null;
        this.local = dados.local || null;
        this.cor = dados.cor || null;
        this.validade_dias = dados.validade_dias || null;
        this.aplicacoes = dados.aplicacoes || [];
        this.colheitas = dados.colheitas || [];
        this.estoque_valido_calculado = dados.estoque_valido_calculado || 0;
    }

    validarParaCadastro() {
        if (!this.nome || !this.data_plantio) {
            throw new Error("Nome e Data do plantio são campos obrigatórios!");
        }
    }

    paraJSON() {
        return {
            id: this.id,
            nome: this.nome,
            data_plantio: this.data_plantio,
            quantidade: this.quantidade,
            local: this.local,
            cor: this.cor,
            validade_dias: this.validade_dias,
            aplicacoes: this.aplicacoes,
            colheitas: this.colheitas,
            estoque_valido_calculado: this.estoque_valido_calculado
        };
    }


    cadastrar() {
        try {
            this.validarParaCadastro();

            const info = this.db.prepare(
                "INSERT INTO plantios (nome, data_plantio, quantidade, local, cor, validade_dias) VALUES (?, ?, ?, ?, ?, ?)"
            ).run(
                this.nome, 
                this.data_plantio, 
                this.quantidade, 
                this.local, 
                this.cor, 
                this.validade_dias
            );
            
            this.id = info.lastInsertRowid;
            return { sucesso: true };
        } catch (err) { 
            return { sucesso: false, mensagem: err.message }; 
        }
    }

    buscarTodos() {

        return this.db.prepare("SELECT * FROM plantios ORDER BY id DESC").all();
    }

    buscarPorId(id) {
        try {
            const linha = this.db.prepare("SELECT * FROM plantios WHERE id = ?").get(id);
            if (!linha) return null;

            const plantioInstanciado = new Plantio(this.db, linha);

            plantioInstanciado.aplicacoes = this.db.prepare(`
                SELECT a.*, m.nome as nome_medida, m.periodo_carencia 
                FROM aplicacoes a 
                JOIN medidas m ON a.medida_id = m.id 
                WHERE a.plantio_id = ? 
                ORDER BY a.data_aplicacao DESC
            `).all(id);

            plantioInstanciado.colheitas = this.db.prepare(`
                SELECT * FROM colheitas 
                WHERE plantio_id = ? 
                ORDER BY data_colheita DESC
            `).all(id);

            const resultadoSoma = this.db.prepare(`
                SELECT SUM(CAST(quantidade AS REAL)) as total_valido 
                FROM colheitas 
                WHERE plantio_id = ? AND (data_validade >= date('now') OR data_validade IS NULL OR data_validade = '')
            `).get(id);

            plantioInstanciado.estoque_valido_calculado = resultadoSoma.total_valido || 0;

            return plantioInstanciado.paraJSON();
        } catch (err) { 
            return null; 
        }
    }
}

module.exports = Plantio;