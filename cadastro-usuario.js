import { supabase } from "./supabase-config.js";

// Função para exibir alertas elegantes na tela em vez do alert() nativo
function mostrarToast(mensagem, tipo = "error") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${tipo}`;

    const icone = tipo === "success" ? "ph-check-circle" : "ph-warning-circle";

    toast.innerHTML = `
        <i class="ph ${icone}"></i>
        <span>${mensagem}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => toast.classList.add("show"), 10);

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("form-cadastro");
    const btnCadastrar = document.getElementById("btn-cadastrar");

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const nome = document.getElementById("nome").value.trim();
        let username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const senha = document.getElementById("senha").value;
        const confirmarSenha = document.getElementById("confirmar-senha").value;

        // Limpa username
        username = username
            .toLowerCase()
            .replace("@", "")
            .replace(/\s/g, "");

        if (username.length < 3) {
            mostrarToast("O nome de usuário precisa ter pelo menos 3 caracteres.", "error");
            return;
        }

        // Verifica se username já existe
        const { data: usuarioExistente } = await supabase
            .from("profiles")
            .select("username")
            .eq("username", username)
            .maybeSingle();

        if (usuarioExistente) {
            mostrarToast("Esse nome de usuário já está sendo usado.", "error");
            return;
        }

        if (senha !== confirmarSenha) {
            mostrarToast("As senhas não coincidem.", "error");
            return;
        }

        if (senha.length < 6) {
            mostrarToast("A senha deve ter pelo menos 6 caracteres.", "error");
            return;
        }

        btnCadastrar.disabled = true;
        btnCadastrar.innerText = "Criando conta...";

        try {
            const { error } = await supabase.auth.signUp({
                email,
                password: senha,
                options: {
                    data: {
                        nome: nome,
                        username: username
                    }
                }
            });

            if (error) throw error;

            mostrarToast(`Conta criada! Bem-vindo, @${username}`, "success");

            setTimeout(() => {
                window.location.href = "petrace.html";
            }, 2000);

        } catch (error) {
            console.error("Erro completo:", error);
            const mensagemErro = error.message || error.error_description || "Erro desconhecido";
            mostrarToast("Erro ao criar conta: " + mensagemErro, "error");

            btnCadastrar.disabled = false;
            btnCadastrar.innerText = "CRIAR CONTA";
        }
    });

});