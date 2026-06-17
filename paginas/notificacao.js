function mostrarNotificacao(mensagem, tipo = 'info') {
    let container = document.getElementById('toast-container');
    
    // Cria o container no canto inferior direito se não existir
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = `
            position: fixed; 
            bottom: 20px; 
            right: 20px; 
            z-index: 9999; 
            display: flex; 
            flex-direction: column; 
            gap: 10px; 
            pointer-events: none;
        `;
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    
    const cores = {
        sucesso: '#0E7335', 
        erro: '#D32F2F',    
        aviso: '#F57C00',   
        info: '#1976D2'     
    };
    const cor = cores[tipo] || cores.info;

    toast.style.cssText = `
        background-color: #FFFFFF;
        border-left: 6px solid ${cor};
        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        padding: 15px 20px;
        border-radius: 8px;
        font-family: 'Inter', sans-serif;
        font-size: 14px;
        font-weight: 600;
        color: #333;
        min-width: 280px;
        max-width: 400px;
        word-wrap: break-word;
        transform: translateX(120%);
        opacity: 0;
        transition: transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), opacity 0.3s ease-out;
        pointer-events: auto;
        display: flex;
        align-items: center;
    `;
    toast.textContent = mensagem;

    container.appendChild(toast);

    // Animação de entrada
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            toast.style.transform = 'translateX(0)';
            toast.style.opacity = '1';
        });
    });

    // Animação de saída auto-destrutiva
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        toast.style.opacity = '0';
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 3500);
}