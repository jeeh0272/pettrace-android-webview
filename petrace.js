// petrace.js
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

    // --- ELEMENTOS DO LOGIN ---
    const formLogin = document.getElementById("form-login");
    const btnEntrar = document.getElementById("btn-entrar");
    const esqueceuSenhaLink = document.getElementById("esqueceu-senha");

    // --- ELEMENTOS DO MODAL DE RECUPERAÇÃO ---
    const modal = document.getElementById("modal-esqueceu-senha");
    const btnFecharModal = document.getElementById("btn-fechar-modal");
    const formRecuperar = document.getElementById("form-recuperar-senha");
    const emailRecuperacaoInput = document.getElementById("email-recuperacao");
    const btnEnviarRecuperacao = formRecuperar?.querySelector("button[type='submit']");

    // 1. FLUXO DE LOGIN COM SUPABASE
    if (formLogin) {
        formLogin.addEventListener("submit", async (event) => {
            event.preventDefault();

            const email = document.getElementById("login-email").value.trim();
            const senha = document.getElementById("login-senha").value;

            btnEntrar.disabled = true;
            btnEntrar.innerText = "Entrando...";

            try {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password: senha
                });

                if (error) throw error;

                window.location.href = "index.html";

            } catch (error) {
                console.error(error);

                if (error.message.includes("Invalid login credentials")) {
                    mostrarToast("E-mail ou senha incorretos.", "error");
                } else {
                    mostrarToast(error.message, "error");
                }

            } finally {
                btnEntrar.disabled = false;
                btnEntrar.innerText = "ENTRAR";
            }
        });
    }

    // 2. CONTROLE DO MODAL (ABRIR E FECHAR)
    if (esqueceuSenhaLink && modal) {
        esqueceuSenhaLink.addEventListener("click", (e) => {
            e.preventDefault();
            
            const emailLogin = document.getElementById("login-email")?.value.trim();
            if (emailLogin && emailRecuperacaoInput) {
                emailRecuperacaoInput.value = emailLogin;
            }

            modal.classList.add("active");
        });

        btnFecharModal?.addEventListener("click", () => {
            modal.classList.remove("active");
        });

        modal.addEventListener("click", (e) => {
            if (e.target === modal) {
                modal.classList.remove("active");
            }
        });
    }

    // 3. ENVIO DE RECUPERAÇÃO DE SENHA VIA SUPABASE
    if (formRecuperar) {
        formRecuperar.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = emailRecuperacaoInput.value.trim();

            if (!email) {
                mostrarToast("Por favor, digite seu e-mail.", "error");
                return;
            }

            const textoOriginal = btnEnviarRecuperacao ? btnEnviarRecuperacao.innerText : "ENVIAR";
            if (btnEnviarRecuperacao) {
                btnEnviarRecuperacao.disabled = true;
                btnEnviarRecuperacao.innerText = "Enviando...";
            }

            try {
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: "https://jeeh0272.github.io/PetTrace/redefinir-senha.html"
                });

                if (error) throw error;

                mostrarToast("E-mail de redefinição enviado com sucesso!", "success");
                
                formRecuperar.reset();
                modal.classList.remove("active");

            } catch (error) {
                console.error("Erro na recuperação:", error);
                mostrarToast("Erro ao enviar e-mail: " + error.message, "error");

            } finally {
                if (btnEnviarRecuperacao) {
                    btnEnviarRecuperacao.disabled = false;
                    btnEnviarRecuperacao.innerText = textoOriginal;
                }
            }
        });
    }

});