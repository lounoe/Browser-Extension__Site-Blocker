const BLOCKED_KEY = 'blockedSites';

async function updateBlockingRules() {
  try {
    // 1. Limpiar todas las reglas existentes
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: Array.from({length: 1000}, (_, i) => i + 1)
    });

    // 2. Obtener sitios bloqueados
    const {[BLOCKED_KEY]: blockedSites = []} = await chrome.storage.sync.get(BLOCKED_KEY);

    // 3. Crear reglas de bloqueo completas
    const rules = blockedSites.flatMap((domain, index) => {
      const baseDomain = domain.replace('www.', '');
      return [
        // Bloqueo directo del dominio
        {
          id: index * 4 + 1,
          priority: 1,
          action: {type: "block"},
          condition: {
            urlFilter: `||${baseDomain}`,
            resourceTypes: ["main_frame"]
          }
        },
        // Bloqueo de subpáginas
        {
          id: index * 4 + 2,
          priority: 1,
          action: {type: "block"},
          condition: {
            urlFilter: `||${baseDomain}/`,
            resourceTypes: ["main_frame", "sub_frame"]
          }
        },
        // Bloqueo de iframes
        {
          id: index * 4 + 3,
          priority: 1,
          action: {type: "block"},
          condition: {
            urlFilter: `||${baseDomain}^`,
            resourceTypes: ["sub_frame"]
          }
        },
        // Bloqueo de redirecciones (Google, etc.)
        {
          id: index * 4 + 4,
          priority: 1,
          action: {type: "block"},
          condition: {
            regexFilter: `.*${baseDomain.replace('.', '\\.')}.*`,
            resourceTypes: ["main_frame", "sub_frame"]
          }
        }
      ];
    });

    // 4. Aplicar reglas
    await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: rules
    });

    console.log("Reglas aplicadas:", rules);
  } catch (error) {
    console.error("Error al actualizar reglas:", error);
  }
}

// Comunicación con popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "updateRules") {
    updateBlockingRules().then(() => sendResponse({success: true}));
    return true;
  }
});

// Inicialización
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.sync.set({[BLOCKED_KEY]: []});
  await updateBlockingRules();
});

// Mantener activo el service worker
setInterval(() => {
  chrome.storage.sync.get(BLOCKED_KEY).catch(() => {});
}, 25000);