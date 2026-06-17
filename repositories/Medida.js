const fs = require("fs");
const path = require("path");

class Medida {
    constructor(db, uploadsDir, dados = {}) {
        this.db = db;
        this.uploadsDir = uploadsDir;


        this.id = dados.id || null;
        this.nome = dados.nome || null;
        this.periodo_carencia = dados.periodo_carencia || null;
    }


    validarParaCadastro() {
        if (!this.nome || !this.periodo_carencia) {
            throw new Error("O nome da medida e o período de carência são campos obrigatórios.");
        }
        if (isNaN(this.periodo_carencia) || this.periodo_carencia < 0) {
            throw new Error("O período de carência deve ser um número válido de dias.");
        }
    }

    paraJSON() {
        return {
            id: this.id,
            nome: this.nome,
            periodo_carencia: this.periodo_carencia
        };
    }


    cadastrar() {
        try {
            this.validarParaCadastro();

            const info = this.db.prepare(
                "INSERT INTO medidas (nome, periodo_carencia) VALUES (?, ?)"
            ).run(this.nome, this.periodo_carencia);
            
            this.id = info.lastInsertRowid;
            return { sucesso: true };
        } catch (err) { 
            return { sucesso: false, mensagem: err.message }; 
        }
    }

    buscarTodos() {
        try {
            return this.db.prepare("SELECT * FROM medidas ORDER BY nome ASC").all();
        } catch (e) { 
            return []; 
        }
    }

    aplicar(dadosAplicacao) {
        try {
            let savedPath = null;
            
            if (dadosAplicacao.filePath && fs.existsSync(dadosAplicacao.filePath)) {
                savedPath = path.join(this.uploadsDir, Date.now() + "_" + path.basename(dadosAplicacao.filePath));
                fs.copyFileSync(dadosAplicacao.filePath, savedPath);
            }
            
            this.db.prepare(
                "INSERT INTO aplicacoes (plantio_id, medida_id, data_aplicacao, quantidade, receituario_path) VALUES (?, ?, ?, ?, ?)"
            ).run(
                dadosAplicacao.plantio_id, 
                dadosAplicacao.medida_id, 
                dadosAplicacao.data_aplicacao, 
                dadosAplicacao.quantidade, 
                savedPath
            );
            
            return { sucesso: true };
        } catch (err) { 
            return { sucesso: false, mensagem: err.message }; 
        }
    }
}

module.exports = Medida;