function addToBlockList(site) {
  if (!blockedSites.includes(site)) {
    blockedSites.push(site);
    chrome.storage.sync.set({ blockedSites });
  }
}

function removeFromBlockList(site) {
  blockedSites = blockedSites.filter(item => item !== site);
  chrome.storage.sync.set({ blockedSites });
}