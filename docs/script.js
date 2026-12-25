"use strict";

const REPO = "https://github.com/x-helpers/requested-items";
// GitHub rejects very long addresses, and signing in on the way encodes them twice.
const MAX_URL_LENGTH = 5500;

const $ = (id) => document.getElementById(id);

async function copy(text, button) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Couldn't copy";
  }
  button.disabled = true;
  setTimeout(() => {
    button.textContent = label;
    button.disabled = false;
  }, 1600);
}

/* ---------- Request form ---------- */

function issueUrl(fields) {
  const params = new URLSearchParams({ template: "request.yml" });
  for (const [key, value] of Object.entries(fields)) {
    if (value) params.set(key, value);
  }
  return `${REPO}/issues/new?${params}`;
}

function setError(id, message) {
  $(id).setAttribute("aria-invalid", String(Boolean(message)));
  $(`${id}-error`).textContent = message;
}

const form = $("requestForm");
let lastText = "";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, value.trim()])
  );

  setError("title", data.title ? "" : "Give your tool a short name.");
  setError(
    "description",
    data.description ? "" : "Tell us what the tool should do."
  );
  const invalid = form.querySelector("[aria-invalid=true]");
  if (invalid) {
    invalid.focus();
    return;
  }

  lastText = data.today
    ? `${data.description}\n\nHow I handle this today:\n${data.today}`
    : data.description;

  let url = issueUrl(data);
  const tooLong = url.length > MAX_URL_LENGTH;
  if (tooLong) {
    url = issueUrl({
      title: data.title,
      kind: data.kind,
      works_with: data.works_with,
    });
  }
  // Start copying before the new tab takes the focus away from this page.
  const copied = tooLong
    ? navigator.clipboard?.writeText(lastText).then(
        () => true,
        () => false
      )
    : null;
  const opened = window.open(url, "_blank");
  if (opened) opened.opener = null;

  $("afterLink").href = url;
  $("afterLink").textContent = opened ? "Open GitHub again" : "Open GitHub";
  $("after").hidden = false;
  if (!tooLong) {
    $("afterText").textContent = opened
      ? "GitHub is open in a new tab with your request filled in. Press Create there to send it."
      : "Your request is ready. Open GitHub and press Create to send it.";
  } else if (await copied) {
    $("afterText").textContent =
      "Your description is too long to pass along, so we copied it. On GitHub, paste it under “What should it do?” and press Create.";
  } else {
    $("afterText").textContent =
      "Your description is too long to pass along. Copy it here, paste it on GitHub under “What should it do?” and press Create.";
  }
});

for (const id of ["title", "description"]) {
  $(id).addEventListener("input", () => {
    if ($(id).value.trim()) setError(id, "");
  });
}

$("afterCopy").addEventListener("click", (event) => {
  copy(lastText, event.currentTarget);
});

/* ---------- Crypto ---------- */

const EVM_ADDRESS = "0x65F6cD8F2FbD74E13a6dbC5DF0BB74feED4365d3";
const COINS = [
  { id: "btc", name: "Bitcoin", network: "Bitcoin network", address: "bc1qcvc7pmh2fqh83ts44enwfn3ey72m2v437xmr0j" },
  { id: "eth", name: "Ethereum", network: "Ethereum network", address: EVM_ADDRESS, chain: 1 },
  { id: "sol", name: "Solana", network: "Solana network", address: "7T4DcQpbRwJkyaT396VCAmBeQGkLF6rZHRJnG1uZSZwJ" },
  { id: "trx", name: "Tron", network: "Tron network (TRC-20)", address: "TEoBR7sFJhYU7rFp1k5qNmFMrKoaSHaeoG" },
  { id: "bnb", name: "BNB", network: "BNB Smart Chain (BEP-20)", address: EVM_ADDRESS, chain: 56 },
];

const tabs = COINS.map((coin, index) => {
  const tab = document.createElement("button");
  tab.type = "button";
  tab.id = `coin-${coin.id}`;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", "coinPanel");
  const icon = new Image(28, 28);
  icon.src = `assets/${coin.id}.svg`;
  icon.alt = "";
  tab.append(icon, coin.name);
  tab.addEventListener("click", () => showCoin(index));
  tab.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + COINS.length) % COINS.length;
    showCoin(next);
    tabs[next].focus();
  });
  return tab;
});
$("coinTabs").append(...tabs);

function showCoin(index) {
  const coin = COINS[index];
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  });
  $("coinPanel").setAttribute("aria-labelledby", tabs[index].id);
  $("coinQr").src = `assets/qr-${coin.id}.svg`;
  $("coinQr").alt = `QR code of our ${coin.name} address`;
  $("coinName").textContent = coin.name;
  $("coinNetwork").textContent = coin.network;
  $("coinAddress").textContent = coin.address;
  const metamask = $("coinMetamask");
  metamask.hidden = !coin.chain;
  if (coin.chain) {
    metamask.href = `https://link.metamask.io/send/${coin.address}@${coin.chain}`;
  }
}
showCoin(0);

$("coinCopy").addEventListener("click", (event) => {
  copy($("coinAddress").textContent, event.currentTarget);
});
