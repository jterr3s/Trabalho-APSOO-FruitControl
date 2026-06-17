const { app, BrowserWindow, ipcMain } = require("electron");
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const Usuario = require("./repositories/Usuario");
const Plantio = require("./repositories/Plantio");
const Colheita = require("./repositories/Colheita");
const Medida = require("./repositories/Medida"); 
const Venda = require("./repositories/Venda");


const dbPath = path.join(__dirname, "banco.db");
const uploadsDir = path.join(app.getPath("userData"), "FruitControl_Uploads");

let db;


function iniciarBanco() {
    try {
        if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
        db = new Database(dbPath);
        
        db.exec(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT, endereco TEXT, cnpj TEXT, email TEXT UNIQUE, senha TEXT
            );
            CREATE TABLE IF NOT EXISTS plantios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT, data_plantio TEXT, quantidade TEXT, local TEXT, cor TEXT,
                validade_dias INTEGER
            );
            CREATE TABLE IF NOT EXISTS medidas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT, periodo_carencia TEXT
            );
            CREATE TABLE IF NOT EXISTS aplicacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                plantio_id INTEGER, medida_id INTEGER, data_aplicacao TEXT,
                quantidade TEXT, receituario_path TEXT,
                FOREIGN KEY(plantio_id) REFERENCES plantios(id),
                FOREIGN KEY(medida_id) REFERENCES medidas(id)
            );
            CREATE TABLE IF NOT EXISTS colheitas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                plantio_id INTEGER, lote_colheita TEXT UNIQUE, data_colheita TEXT,
                quantidade REAL, quantidade_atual REAL, status TEXT DEFAULT 'Disponível',
                data_validade TEXT, FOREIGN KEY(plantio_id) REFERENCES plantios(id)
            );
            CREATE TABLE IF NOT EXISTS vendas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                lote_colheita TEXT, cliente TEXT, cnpj TEXT, 
                quantidade REAL, valor_unitario REAL, valor_total REAL, 
                data_venda TEXT, observacoes TEXT,
                FOREIGN KEY(lote_colheita) REFERENCES colheitas(lote_colheita)
            );
            
        `);
        
        usuario = new Usuario(db);
        plantio = new Plantio(db);
        colheita = new Colheita(db);
        venda = new Venda(db);
        medida = new Medida(db, uploadsDir);
        
        try { db.exec("ALTER TABLE plantios ADD COLUMN validade_dias INTEGER"); } catch (e) {}
        try { db.exec("ALTER TABLE usuarios ADD COLUMN municipio TEXT"); } catch (e) {}
        try { db.exec("ALTER TABLE usuarios ADD COLUMN uf TEXT"); } catch (e) {}
    } catch (error) { console.error("Erro ao inicializar o banco:", error); }
}

function criarJanela() {
    const janela = new BrowserWindow({
        width: 1280, height: 720, minWidth: 1024, minHeight: 600,
        webPreferences: { nodeIntegration: true, contextIsolation: false }
    });

    // Tenta primeiro procurar o login.html direto na raiz
    janela.loadFile(path.join(__dirname, "login.html")).catch(() => {
        // Se der erro (ERR_FILE_NOT_FOUND), tenta procurar dentro da pasta "paginas"
        janela.loadFile(path.join(__dirname, "paginas", "login.html")).catch(err => {
            console.log("Erro: O arquivo login.html não foi encontrado na raiz e nem na pasta 'paginas'.");
        });
    });
}

app.whenReady().then(() => { iniciarBanco(); criarJanela(); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("will-quit", () => { if (db) db.close(); });



// -- USUÁRIOS --
ipcMain.handle("login", (event, { email, senha }) => {
    return usuario.autenticar(email, senha); 
});

ipcMain.handle("cadastrar-usuario", (event, dados) => {
    const novoUsuario = new Usuario(db, dados);
    
    return novoUsuario.cadastrar();
});


// -- PLANTIOS --
ipcMain.handle("buscar-frutas", () => {
    return plantio.buscarTodos();
});

ipcMain.handle("buscar-plantio-por-id", (event, id) => {
    return plantio.buscarPorId(id);
});

ipcMain.handle("cadastrar-plantio", (event, dados) => {
    const novoPlantio = new Plantio(db, dados);
    
    return novoPlantio.cadastrar();
});

// -- MEDIDAS E APLICAÇÕES --

ipcMain.handle("cadastrar-medida", (event, dados) => {
    const novaMedida = new Medida(db, uploadsDir, dados);
    
    return novaMedida.cadastrar();
});

ipcMain.handle("buscar-medidas", () => {
    return medida.buscarTodos();
});

ipcMain.handle("aplicar-medida", (event, dados) => {

    return medida.aplicar(dados);
});

// -- COLHEITAS E LOTES --

ipcMain.handle("cadastrar-colheita", (event, dados) => {
    const novaColheita = new Colheita(db, dados);
    
    return novaColheita.cadastrar();
});

ipcMain.handle("buscar-lotes", () => {
    return colheita.buscarLotes();
});

ipcMain.handle("alterar-status-lote", (event, { lote_id, status }) => {
    return colheita.alterarStatusLote(lote_id, status);
});

ipcMain.handle("buscar-estoque-valido", (event, dados) => {
    return colheita.buscarEstoqueValido(dados.plantio_id);
});


// -- VENDAS --
ipcMain.handle("registrar-venda", (event, dados) => {
    const novaVenda = new Venda(db, dados);
    
    return novaVenda.registrar();
});