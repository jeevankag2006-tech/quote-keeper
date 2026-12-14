// Quote Keeper in the browser: shows the quote of the day, fetches new quotes, and keeps the saved list.

const els = {
  todayBtn: document.querySelector('#today-quote'),
  label: document.querySelector('#quote-label'),
  text: document.querySelector('#quote-text'),
  author: document.querySelector('#quote-author'),
  source: document.querySelector('#quote-source'),
  status: document.querySelector('#status'),
  newBtn: document.querySelector('#new-quote'),
  saveBtn: document.querySelector('#save-quote'),
  copyBtn: document.querySelector('#copy-quote'),
  search: document.querySelector('#search'),
  list: document.querySelector('#saved-list'),
  count: document.querySelector('#saved-count'),
  empty: document.querySelector('#empty'),
};

let savedRequest = 0;
let saving = false;
let current = null;                        // the quote on screen: { text, author, source }

function say(message) {
  els.status.textContent = message;
}

// Show one quote in the big card (done).
function showQuote(quote, label) {
  current = quote;
  els.saveBtn.disabled = saving;
  els.copyBtn.disabled = false;
  els.label.textContent = label;
  els.text.textContent = quote.text;
  els.author.textContent = quote.author;
  els.source.textContent = quote.source === 'api' ? 'From the quote service' : 'From the built-in list';
}

// A new random quote (done).
async function newQuote() {
  els.newBtn.disabled = true;
  els.todayBtn.disabled = true;
  try {
    const res = await fetch('/api/quotes/random');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `The server answered ${res.status}.`);
    showQuote(data, 'Random quote');
    say('');
  } catch (err) {
    say(`Could not get a quote: ${err.message}`);
  } finally {
    els.newBtn.disabled = false;
    els.todayBtn.disabled = false;
  }
}

// The quote of the day (done). If the endpoint fails, try the random endpoint.
async function loadToday() {
  els.newBtn.disabled = true;
  els.todayBtn.disabled = true;
  try {
    const res = await fetch('/api/quotes/today');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    const day = new Date(`${data.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
    showQuote(data, `Quote of the day, ${day}`);
  } catch {
    await newQuote();
  } finally {
    els.newBtn.disabled = false;
    els.todayBtn.disabled = false;
  }
}

// Load the saved quotes, filtered by the search box, and draw them (done).
async function loadSaved() {
  const q = els.search.value.trim();
  const request = ++savedRequest;
  try {
    const res = await fetch(q ? `/api/favorites?q=${encodeURIComponent(q)}` : '/api/favorites');
    const list = await res.json();
    if (!res.ok) throw new Error(list.error);
    if (request === savedRequest) renderSaved(list, q);
  } catch {
    say('Could not load your saved quotes.');
  }
}

function renderSaved(list, q) {
  els.count.textContent = list.length;
  els.empty.hidden = list.length > 0;
  els.empty.textContent = q ? `No saved quotes match "${q}".` : 'Nothing saved yet. Press Save on a quote you like.';
  els.list.replaceChildren(...list.map((f) => {
    const li = document.createElement('li');
    li.className = 'saved-item';
    li.dataset.id = f.id;
    const text = document.createElement('p');
    text.className = 'saved-text';
    text.textContent = f.text;
    const meta = document.createElement('p');
    meta.className = 'saved-meta';
    const author = document.createElement('span');
    author.className = 'saved-author';
    author.textContent = f.author;
    const when = document.createElement('span');
    when.textContent = `Saved ${new Date(f.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    meta.append(author, when);
    const tools = document.createElement('div');
    tools.className = 'saved-tools';
    for (const [action, label] of [['copy', 'Copy'], ['remove', 'Remove']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `link ${action}`;
      button.dataset.action = action;
      button.textContent = label;
      tools.append(button);
    }
    li.append(text, meta, tools);
    return li;
  }));
}

// Completed: save the quote on screen.
//   POST /api/favorites with { text, author } from `current`, as JSON with the Content-Type header.
//   201: say('Saved.') and loadSaved().  409: say('You have already saved this quote.')
//   Anything else: say() the server's error. Turn the button off while the request runs, so a double
//   click cannot send it twice, and back on when it ends.
els.saveBtn.addEventListener('click', async () => {
  if (!current || saving) return;
  saving=true;
  const {text,author}=current;
  els.saveBtn.disabled=true;
  try {
    const res=await fetch('/api/favorites',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,author})});
    const data=await res.json();
    if(res.status===201){say('Saved to your collection.');await loadSaved();}
    else if(res.status===409){say('You have already saved this quote.');}
    else throw Error(data.error || 'Could not save quote.');
  } catch(err){say(err.message);} finally{saving=false;els.saveBtn.disabled=false;}
});

// Completed: copy a quote.
//   Make one line, such as: "Measure twice, cut once." - Proverb
//   Then await navigator.clipboard.writeText(line) and say('Copied.').
//   The clipboard only works on https:// pages and on localhost, and the browser can refuse. When it
//   fails, select the quote on the page instead (the element passed in) and say('Press Ctrl + C to copy.').
async function copyQuote(text, author, element) {
  try {
    await navigator.clipboard.writeText(`“${text}” — ${author}`);
    say('Copied to clipboard.');
  } catch {
    const range=document.createRange();range.selectNodeContents(element);
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    say('Quote selected. Press Ctrl + C or Command + C to copy.');
  }
}

els.newBtn.addEventListener('click', newQuote);
els.todayBtn.addEventListener('click', loadToday);
els.copyBtn.addEventListener('click', () => {
  if (current) copyQuote(current.text, current.author, els.text);
});

// Copy and Remove in the saved list: one listener for every button (done).
els.list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const item = button.closest('.saved-item');
  const text = item.querySelector('.saved-text');
  if (button.dataset.action === 'copy') {
    copyQuote(text.textContent, item.querySelector('.saved-author').textContent, text);
    return;
  }
  button.disabled = true;
  try {
    const res = await fetch(`/api/favorites/${encodeURIComponent(item.dataset.id)}`, { method: 'DELETE' });
    if (res.status !== 204 && res.status !== 404) throw new Error(String(res.status));
    say('Removed from your saved quotes.');
    loadSaved();
  } catch {
    button.disabled = false;
    say('Could not remove it. Please try again.');
  }
});

// Search as you type, waiting until typing pauses for a quarter of a second (done).
let searchTimer;
els.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadSaved, 250);
});

loadToday();
loadSaved();
