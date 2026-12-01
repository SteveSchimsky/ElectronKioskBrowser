const form = document.getElementById('address-form');
const address = document.getElementById('address');
const back = document.getElementById('back');
const forward = document.getElementById('forward');
const loading = document.getElementById('loading');
const statusText = document.getElementById('status-text');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = await window.kiosk.navigate(address.value);
  if (!result?.ok) {
    statusText.textContent = result?.error || 'Unable to open address';
    address.focus();
  }
});

document.getElementById('home').addEventListener('click', () => window.kiosk.home());
document.getElementById('reload').addEventListener('click', () => window.kiosk.reload());
back.addEventListener('click', () => window.kiosk.back());
forward.addEventListener('click', () => window.kiosk.forward());

window.kiosk.onState((state) => {
  if (state.url && document.activeElement !== address) address.value = state.url;
  back.disabled = !state.canGoBack;
  forward.disabled = !state.canGoForward;
  loading.hidden = !state.isLoading;
  if (state.isLoading) statusText.textContent = 'Loading';
  else statusText.textContent = state.title || 'Ready';
  document.title = state.title ? `${state.title} — Kiosk Browser` : 'Kiosk Browser';
});

address.addEventListener('focus', () => address.select());
