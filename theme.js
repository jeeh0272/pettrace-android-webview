// theme.js - Carrega a preferência salva assim que a página abre
(function aplicarTemaSalvo() {
    const temaSalvo = localStorage.getItem("pettrace_theme");
    if (temaSalvo === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
    } else {
        document.documentElement.removeAttribute("data-theme");
    }
})();


