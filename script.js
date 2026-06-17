const stages = ['pre-impressao', 'impressao', 'corte', 'acabamento', 'expedicao'];
let ordensDeServico = JSON.parse(localStorage.getItem('ws_os')) || [];
let historico = JSON.parse(localStorage.getItem('ws_hist')) || [];
let arquivados = JSON.parse(localStorage.getItem('ws_arquivados')) || [];
let listaOperarios = JSON.parse(localStorage.getItem('ws_operarios')) || [];

let osCount = ordensDeServico.length > 0 ? Math.max(...ordensDeServico.map(o => o.id)) : 0;

function realizarLogin() {
    const user = document.getElementById('loginEmail').value.toLowerCase().trim();
    const pass = document.getElementById('loginPass').value;
    const errorEl = document.getElementById('loginError');

    if (user === "administrador" && pass === "1234") {
        sessionStorage.setItem('logado', 'true');
        sessionStorage.setItem('tipoUsuario', 'admin');
        sessionStorage.setItem('nomeUsuario', 'Administrador');
        errorEl.style.display = 'none';
        verificarAcesso();
        return;
    }

    const operarioEncontrado = listaOperarios.find(op => op.usuario === user && op.senha === pass);

    if (operarioEncontrado) {
        sessionStorage.setItem('logado', 'true');
        sessionStorage.setItem('tipoUsuario', 'operario');
        sessionStorage.setItem('nomeUsuario', operarioEncontrado.usuario);
        errorEl.style.display = 'none';
        verificarAcesso();
    } else {
        errorEl.innerText = "Usuário ou Senha incorretos! Verifique os dados.";
        errorEl.style.display = 'block';
    }
}

function logout() { 
    sessionStorage.removeItem('logado'); 
    sessionStorage.removeItem('tipoUsuario');
    sessionStorage.removeItem('nomeUsuario');
    location.reload(); 
}

function verificarAcesso() {
    if (sessionStorage.getItem('logado') === 'true') {
        document.getElementById('login-container').style.display = 'none';
        document.getElementById('app-content').style.display = 'block';
        
        const tipo = sessionStorage.getItem('tipoUsuario');
        const nome = sessionStorage.getItem('nomeUsuario');
        const badge = document.getElementById('user-badge');
        
        if (tipo === 'admin') {
            badge.innerText = `Usuário: ${nome} (Acesso Total)`;
            badge.style.color = "#10b981";
            document.getElementById('admin-controls').style.display = 'flex';
            document.getElementById('btn-mover-arquivo').style.display = 'block';
            document.getElementById('btn-gerenciar-usuarios').style.display = 'block';
        } else {
            badge.innerText = `Operário Logado: ${nome} (Controle de Fluxo)`;
            badge.style.color = "#3b82f6";
            document.getElementById('admin-controls').style.display = 'none';
            document.getElementById('btn-mover-arquivo').style.display = 'none';
            document.getElementById('btn-gerenciar-usuarios').style.display = 'none';
        }
        
        carregarSistema();
    }
}

window.onload = verificarAcesso;

function abrirModalUsuarios() {
    document.getElementById('modal-usuarios').style.display = 'block';
    renderizarListaUsuarios();
}

function fecharModalUsuarios() {
    document.getElementById('modal-usuarios').style.display = 'none';
}

function cadastrarOperario() {
    const userInp = document.getElementById('newUsername');
    const passInp = document.getElementById('newUserPassword');
    const usuario = userInp.value.toLowerCase().trim();
    const senha = passInp.value;

    if(!usuario || !senha) return alert("Preencha o Nome e a Senha do Operário!");
    
    if(usuario === 'admin' || listaOperarios.some(op => op.usuario === usuario)) {
        return alert("Nome indisponível ou já cadastrado!");
    }

    listaOperarios.push({ usuario, senha });
    localStorage.setItem('ws_operarios', JSON.stringify(listaOperarios));
    
    userInp.value = "";
    passInp.value = "";
    renderizarListaUsuarios();
    alert(`Operário '${usuario}' adicionado com sucesso!`);
}

function removerOperario(usuario) {
    if(!confirm(`Deseja remover o operário '${usuario}' do sistema?`)) return;
    listaOperarios = listaOperarios.filter(op => op.usuario !== usuario);
    localStorage.setItem('ws_operarios', JSON.stringify(listaOperarios));
    renderizarListaUsuarios();
}

function renderizarListaUsuarios() {
    const container = document.getElementById('lista-usuarios-cadastrados');
    if(!container) return;

    if(listaOperarios.length === 0) {
        container.innerHTML = '<p style="color:#94a3b8; font-size:0.85rem; text-align:center;">Nenhum operário cadastrado.</p>';
        return;
    }

    container.innerHTML = listaOperarios.map(op => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#1e293b; padding:8px 12px; border-radius:6px; border:1px solid #334155;">
            <span style="font-size:0.9rem; text-transform: capitalize;">👤 ${op.usuario} (Senha: ***)</span>
            <button onclick="removerOperario('${op.usuario}')" style="background:#ef4444; color:white; padding:4px 8px; font-size:0.75rem;">Remover</button>
        </div>
    `).join('');
}

// Lógicas do Quadro Kanban e Produção
function carregarSistema() {
    stages.forEach(stage => atualizarColunaVisual(stage));
    renderHistorico();
    atualizarKPIs();
}

function salvarDados() {
    localStorage.setItem('ws_os', JSON.stringify(ordensDeServico));
    localStorage.setItem('ws_hist', JSON.stringify(historico));
    localStorage.setItem('ws_arquivados', JSON.stringify(arquivados));
    atualizarKPIs();
}

function atualizarKPIs() {
    document.getElementById('kpi-ativa').innerText = ordensDeServico.length;
    const concluidas = historico.filter(os => os.status === 'CONCLUÍDA');
    document.getElementById('kpi-concluida').innerText = concluidas.length;
    
    if(concluidas.length > 0) {
        const soma = concluidas.reduce((acc, os) => acc + os.leadTime, 0);
        const media = (soma / concluidas.length).toFixed(1);
        document.getElementById('kpi-leadtime').innerText = `${media} min`;
    } else {
        document.getElementById('kpi-leadtime').innerText = `0 min`;
    }
}

function getPesoPrioridade(p) {
    return { 'Crítica': 3, 'Alta': 2, 'Normal': 1 }[p] || 0;
}

function addOS() {
    const name = document.getElementById('productName');
    const code = document.getElementById('productCode');
    const priority = document.getElementById('productPriority');
    
    if (!name.value || !code.value) return alert("Preencha todos os campos do pedido!");

    osCount++;
    ordensDeServico.push({
        id: osCount,
        product: name.value,
        code: code.value,
        priority: priority.value,
        start: Date.now(),
        timeStr: new Date().toLocaleTimeString(),
        etapaAtual: 'pre-impressao'
    });

    salvarDados();
    atualizarColunaVisual('pre-impressao');
    name.value = ""; code.value = "";
}

function atualizarColunaVisual(colId) {
    const list = document.querySelector(`#${colId} .list`);
    if(!list) return;
    list.innerHTML = "";
    
    const osFiltradas = ordensDeServico
        .filter(os => os.etapaAtual === colId)
        .sort((a, b) => getPesoPrioridade(b.priority) - getPesoPrioridade(a.priority));
    
    const tipoUsuario = sessionStorage.getItem('tipoUsuario');

    osFiltradas.forEach(os => {
        const card = document.createElement('div');
        const classePrio = os.priority.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        card.className = `os-card p-${classePrio}`;
        const idx = stages.indexOf(colId);
        const icone = os.priority === 'Crítica' ? '🚨' : (os.priority === 'Alta' ? '⚡' : '📄');

        let botoesAcao = "";

        // 1. Botão de Avançar ou Finalizar (Disponível para Todos)
        if (idx < stages.length - 1) {
            botoesAcao += `<button class="btn-next" onclick="mover('${os.id}', ${idx+1})">Próximo ➔</button>`;
        } else {
            botoesAcao += `<button class="btn-add" style="width:100%; margin-top:5px;" onclick="finalizar('${os.id}', 'CONCLUÍDA')">Finalizar</button>`;
        }

        // 2. Botão de Voltar (Disponível para Todos se não for a primeira etapa)
        if (idx > 0) {
            botoesAcao += `<button class="btn-back" onclick="mover('${os.id}', ${idx-1})">⬅ Voltar</button>`;
        }

        // 3. Botão de Remover (Exclusivo do Admin)
        if (tipoUsuario === 'admin') {
            botoesAcao += `<button class="btn-cancel" onclick="finalizar('${os.id}', 'CANCELADA')">Remover</button>`;
        }

        card.innerHTML = `
            <strong>${icone} ${os.priority}</strong><br>
            <strong>#${os.id} - ${os.product}</strong>
            <p style="margin: 5px 0; font-size: 0.9rem; color: #cbd5e1;">Código/SKU: ${os.code}</p>
            <div class="actions">${botoesAcao}</div>
        `;
        list.appendChild(card);
    });
}

function mover(id, nextIdx) {
    const os = ordensDeServico.find(o => o.id == id);
    if (!os) return;
    const etapaAntiga = os.etapaAtual;
    os.etapaAtual = stages[nextIdx];
    salvarDados();
    atualizarColunaVisual(etapaAntiga);
    atualizarColunaVisual(os.etapaAtual);
}

function finalizar(id, status) {
    if(!confirm(`Deseja marcar esta O.S. como ${status}?`)) return;
    const idx = ordensDeServico.findIndex(o => o.id == id);
    if (idx === -1) return;
    
    const os = ordensDeServico.splice(idx, 1)[0];
    os.status = status;
    os.leadTime = Math.floor((Date.now() - os.start) / 60000);
    os.endStr = new Date().toLocaleTimeString();
    
    historico.unshift(os);
    renderHistorico();
    salvarDados();
    atualizarColunaVisual(os.etapaAtual);
}

function renderHistorico() {
    const container = document.getElementById('lista-historico');
    if(!container) return;
    container.innerHTML = historico.map(os => `
        <div class="hist-card" style="border-left-color: ${os.status === 'CONCLUÍDA' ? '#10b981' : '#ef4444'}">
            <strong>#${os.id} - ${os.product}</strong> [${os.status}]<br>
            <small style="color: #94a3b8;">⏱️ Lead Time: ${os.leadTime} min | Finalizado às: ${os.endStr}</small>
        </div>
    `).join('');
}

function pesquisarOS() {
    const termo = document.getElementById('searchInput').value.toLowerCase();
    document.querySelectorAll('.os-card').forEach(card => {
        card.style.display = card.innerText.toLowerCase().includes(termo) ? "block" : "none";
    });
}

function limparPesquisa() { 
    document.getElementById('searchInput').value = ""; 
    carregarSistema(); 
}

function limparHistorico() {
    if (historico.length === 0) return alert("Não há atividades para arquivar.");
    if (sessionStorage.getItem('tipoUsuario') !== 'admin') return alert("Apenas administradores podem arquivar.");
    
    if (confirm("Deseja mover todo o Registro de Atividades para o Arquivo Definitivo?")) {
        const dataAtual = new Date().toLocaleDateString() + " às " + new Date().toLocaleTimeString();
        arquivados = [...historico.map(os => ({ ...os, dataArquivamento: dataAtual })), ...arquivados];
        historico = [];
        salvarDados();
        renderHistorico();
        alert("Atividades arquivadas com sucesso!");
    }
}

function abrirModalArquivados() {
    document.getElementById('modal-arquivados').style.display = 'block';
    renderizarArquivados();
}

function fecharModalArquivados() {
    document.getElementById('modal-arquivados').style.display = 'none';
}

function renderizarArquivados() {
    const listaContainer = document.getElementById('lista-arquivados');
    if (!listaContainer) return;
    if (arquivados.length === 0) {
        listaContainer.innerHTML = '<p style="color: #94a3b8; text-align: center; padding: 20px; grid-column: 1/-1;">Nenhuma ordem arquivada.</p>';
        return;
    }
    listaContainer.innerHTML = arquivados.map(os => `
        <div class="hist-card" style="border-left-color: #64748b; background-color: #334155;">
            <strong style="color: #f8fafc;">#${os.id} - ${os.product}</strong> 
            <span style="color: ${os.status === 'CONCLUÍDA' ? '#10b981' : '#ef4444'}; font-size:0.85rem; font-weight:bold;">[${os.status}]</span><br>
            <small style="color: #cbd5e1; display:block; margin: 4px 0;">Código: ${os.code} | Prioridade: ${os.priority}</small>
            <small style="color: #94a3b8; font-size:0.75rem;">⏱️ Lead Time: ${os.leadTime} min <br> 📦 Mover p/ Arquivo em: ${os.dataArquivamento}</small>
        </div>
    `).join('');
}

window.onclick = function(event) {
    const modalArq = document.getElementById('modal-arquivados');
    const modalUsr = document.getElementById('modal-usuarios');
    if (event.target == modalArq) modalArq.style.display = "none";
    if (event.target == modalUsr) modalUsr.style.display = "none";
}