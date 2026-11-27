const btnSalvar = document.getElementById("salvar-senha");

btnSalvar.addEventListener("click", async () => {

    const novaSenha = document.getElementById("nova-senha").value;

    const { error } = await supabase.auth.updateUser({
        password: novaSenha
    });

    if (error) {
        alert("Erro: " + error.message);
    } else {
        alert("Senha alterada com sucesso!");
        window.location.href = "petrace.html";
    }

});