// Función para normalizar dominios
function normalizeDomain(url) {
  return url.trim()
    .toLowerCase()
    .replace(/^(https?:\/\/)?(www\.)?/, '')
    .split('/')[0];
}

// Función para enviar mensajes con reintento
async function sendMessageWithRetry(message, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await chrome.runtime.sendMessage(message);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 200 * (i + 1)));
    }
  }
}

// Cargar lista de sitios bloqueados
async function refreshBlockedList() {
  try {
    const { blockedSites = [] } = await chrome.storage.sync.get('blockedSites');
    document.getElementById('sitesList').innerHTML = blockedSites
      .map(site => `
        <li class="site-item">
          <span>${site}</span>
          <button class="remove-btn" data-site="${site}">×</button>
        </li>
      `).join('');
  } catch (error) {
    console.error("Error al cargar lista:", error);
  }
}

// Manejador de eventos
document.addEventListener('DOMContentLoaded', async () => {
  // Inicializar UI
  await refreshBlockedList();

  // Agregar sitio
  document.getElementById('addBtn').addEventListener('click', async () => {
    const domain = normalizeDomain(document.getElementById('siteInput').value);
    if (!domain) return;

    try {
      const { blockedSites = [] } = await chrome.storage.sync.get('blockedSites');
      if (!blockedSites.includes(domain)) {
        await chrome.storage.sync.set({
          blockedSites: [...blockedSites, domain]
        });
        await sendMessageWithRetry({ action: "updateRules" });
        document.getElementById('siteInput').value = '';
        await refreshBlockedList();
      }
    } catch (error) {
      console.error("Error al agregar sitio:", error);
    }
  });

  // Eliminar sitio (delegación de eventos)
  document.getElementById('sitesList').addEventListener('click', async (e) => {
    if (e.target.classList.contains('remove-btn')) {
      const site = e.target.dataset.site;
      if (confirm(`¿Desbloquear ${site}?`)) {
        try {
          const { blockedSites = [] } = await chrome.storage.sync.get('blockedSites');
          await chrome.storage.sync.set({
            blockedSites: blockedSites.filter(s => s !== site)
          });
          await sendMessageWithRetry({ action: "updateRules" });
          await refreshBlockedList();
        } catch (error) {
          console.error("Error al eliminar sitio:", error);
        }
      }
    }
  });
});