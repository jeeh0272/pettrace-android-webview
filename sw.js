const CACHE_NAME = "pettrace-pwa-v1";
const ASSETS_TO_CACHE = [
  "./",
  "./Starter pfp.jpg",
  "./adicionar-contato.html",
  "./adicionar-contato.js",
  "./adocao.css",
  "./adocao.html",
  "./adocao.js",
  "./animal.css",
  "./animal.html",
  "./animal.js",
  "./cadastrar-pet.html",
  "./cadastro-usuario.html",
  "./cadastro-usuario.js",
  "./cadastro.js",
  "./chat.css",
  "./chat.html",
  "./chat.js",
  "./conversa.css",
  "./conversa.html",
  "./conversa.js",
  "./criar-grupo.html",
  "./criar-grupo.js",
  "./download (1).jpg",
  "./index.css",
  "./index.html",
  "./index.js",
  "./info_conversa.css",
  "./info_conversa.html",
  "./info_conversa.js",
  "./manifest.json",
  "./mapa.css",
  "./mapa.html",
  "./mapa.js",
  "./notificacao.css",
  "./notificacao.html",
  "./notificacao.js",
  "./perfil.css",
  "./perfil.html",
  "./perfil.js",
  "./petrace.css",
  "./petrace.html",
  "./petrace.js",
  "./redefinir-senha.html",
  "./redefinir-senha.js",
  "./supabase-config.js",
  "./theme.js",
  "./usuario.html",
  "./usuario.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
