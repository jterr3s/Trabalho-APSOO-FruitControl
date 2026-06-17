
class Usuario {
    constructor(db, dados = {}) {
        this.db = db;

        this.id = dados.id || null;
        this.nome = dados.nome || null;
        this.endereco = dados.endereco || null;
        this.municipio = dados.municipio || null;
        this.uf = dados.uf || null;
        this.cnpj = dados.cnpj || null;
        this.email = dados.email || null;
        this.senha = dados.senha || null;
    }

    validarParaCadastro() {
        if (!this.nome || !this.email || !this.senha) {
            throw new Error("Nome, email e senha são campos obrigatórios.");
        }
        if (this.senha.length < 6) {
            throw new Error("A senha deve ter pelo menos 6 caracteres.");
        }
    }

    paraJSONSeguro() {
        return {
            id: this.id, nome: this.nome, endereco: this.endereco,
            municipio: this.municipio, uf: this.uf, cnpj: this.cnpj, email: this.email
        };
    }


    autenticar(email, senha) {
        const linha = this.db.prepare("SELECT * FROM usuarios WHERE email = ? AND senha = ?").get(email, senha);
        if (linha) {
            const usuarioLogado = new Usuario(this.db, linha);
            return { sucesso: true, usuario: usuarioLogado.paraJSONSeguro() };
        }
        return { sucesso: false, mensagem: "Email ou senha incorretos!" };
    }

    cadastrar() {
        try {
            this.validarParaCadastro();

            const info = this.db.prepare(
                "INSERT INTO usuarios (nome, endereco, municipio, uf, cnpj, email, senha) VALUES (?, ?, ?, ?, ?, ?, ?)"
            ).run(
                this.nome, this.endereco, this.municipio, this.uf, this.cnpj, this.email, this.senha
            );

            this.id = info.lastInsertRowid;
            return { sucesso: true };
        } catch (err) {
            return { sucesso: false, mensagem: err.message };
        }
    }
}

module.exports = Usuario;