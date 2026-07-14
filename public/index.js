/**
 * KnowYourRepo - Frontend JavaScript
 * Handles repository clone, parsing, RAG chat, semantic search, and README generation.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const repoUrlInput = document.getElementById('repo-url');
  const btnClone = document.getElementById('btn-clone');
  const btnProcess = document.getElementById('btn-process');
  const cloneStatus = document.getElementById('clone-status');
  const activeRepoBadge = document.getElementById('active-repo-badge');
  const activeRepoName = document.getElementById('active-repo-name');
  const apiKeyInput = document.getElementById('api-key');
  const btnToggleKey = document.getElementById('btn-toggle-key');

  const tabLinks = document.querySelectorAll('.tab-link');
  const tabContents = document.querySelectorAll('.tab-content');

  // Chat Elements
  const chatMessages = document.getElementById('chat-messages');
  const chatInput = document.getElementById('chat-input');
  const btnChatSend = document.getElementById('btn-chat-send');

  // Search Elements
  const searchInput = document.getElementById('search-input');
  const btnSearch = document.getElementById('btn-search');
  const searchResults = document.getElementById('search-results');

  // README Elements
  const btnReadmeGenerate = document.getElementById('btn-readme-generate');
  const btnReadmeCopy = document.getElementById('btn-readme-copy');
  const btnReadmeDownload = document.getElementById('btn-readme-download');
  const readmeMarkdown = document.getElementById('readme-markdown');
  const readmePreview = document.getElementById('readme-preview');

  // State
  let activeRepository = null;
  let chatHistory = [];

  // API base URL (since front-end is served statically, empty string is current host)
  const API_BASE = '';

  // 1. Load Saved API Key
  const savedKey = localStorage.getItem('gemini_api_key');
  if (savedKey) {
    apiKeyInput.value = savedKey;
  }

  apiKeyInput.addEventListener('input', () => {
    localStorage.setItem('gemini_api_key', apiKeyInput.value.trim());
  });

  // Toggle API Key visibility
  btnToggleKey.addEventListener('click', () => {
    const isPassword = apiKeyInput.type === 'password';
    apiKeyInput.type = isPassword ? 'text' : 'password';
    const icon = btnToggleKey.querySelector('i');
    icon.setAttribute('data-lucide', isPassword ? 'eye-off' : 'eye');
    lucide.createIcons();
  });

  // 2. Tab Navigation
  tabLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetTab = link.getAttribute('data-tab');
      
      tabLinks.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      link.classList.add('active');
      document.getElementById(targetTab).classList.add('active');
    });
  });

  // Auto-grow chat textarea
  chatInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
  });

  // 3. Clone Repository Action
  btnClone.addEventListener('click', async () => {
    const url = repoUrlInput.value.trim();
    if (!url) {
      alert('Please enter a valid GitHub repository URL.');
      return;
    }

    setCloneStatus('cloning', 'Cloning git repository...');
    btnClone.disabled = true;
    btnProcess.disabled = true;

    try {
      const res = await fetch(`${API_BASE}/repo/clone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clone repository.');

      setCloneStatus('success', 'Repository cloned. Ready to process!');
      btnProcess.disabled = false;
      activeRepository = url;
    } catch (err) {
      setCloneStatus('error', err.message);
      btnClone.disabled = false;
    }
  });

  // 4. Process Repository Action
  btnProcess.addEventListener('click', async () => {
    const url = repoUrlInput.value.trim();
    setCloneStatus('processing', 'Parsing files and generating embeddings...');
    btnProcess.disabled = true;
    btnClone.disabled = true;

    try {
      const res = await fetch(`${API_BASE}/repo/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process codebase.');

      setCloneStatus('success', `Ready! Embedded ${data.totalChunks} chunks across ${data.totalFiles} files.`);
      
      // Update UI state
      const repoName = data.repoName || url.split('/').pop().replace('.git', '');
      activeRepoBadge.classList.remove('hidden');
      activeRepoName.textContent = repoName;

      // Enable operations
      btnChatSend.disabled = false;
      btnSearch.disabled = false;
      btnReadmeGenerate.disabled = false;
      btnClone.disabled = false;

      appendSystemMessage(`Analysis complete. Loaded repository **${repoName}** successfully. You can now chat, search, or generate a README.`);
    } catch (err) {
      setCloneStatus('error', err.message);
      btnProcess.disabled = false;
      btnClone.disabled = false;
    }
  });

  // 5. Chat Actions
  btnChatSend.addEventListener('click', sendChatMessage);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  });

  async function sendChatMessage() {
    const question = chatInput.value.trim();
    if (!question || btnChatSend.disabled) return;

    // Display user message
    appendUserMessage(question);
    chatInput.value = '';
    chatInput.style.height = 'auto';

    // Show model loading/thinking state
    const loadingId = appendLoadingMessage();
    btnChatSend.disabled = true;

    const apiKey = apiKeyInput.value.trim();

    try {
      const res = await fetch(`${API_BASE}/query/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: chatHistory,
          apiKey: apiKey || null
        })
      });

      const data = await res.json();
      removeMessage(loadingId);

      if (!res.ok) throw new Error(data.error || 'Chat query failed.');

      // Add to history
      chatHistory.push({ role: 'user', content: question });
      chatHistory.push({ role: 'model', content: data.answer });

      appendModelMessage(data.answer, data.sources);
    } catch (err) {
      removeMessage(loadingId);
      appendSystemMessage(`Error: ${err.message}`, 'error');
    } finally {
      btnChatSend.disabled = false;
    }
  }

  // 6. Search Actions
  btnSearch.addEventListener('click', executeSearch);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      executeSearch();
    }
  });

  async function executeSearch() {
    const query = searchInput.value.trim();
    if (!query || btnSearch.disabled) return;

    btnSearch.disabled = true;
    searchResults.innerHTML = `
      <div class="search-empty-state">
        <i data-lucide="loader-2" class="empty-icon status-icon spinning"></i>
        <h3>Searching codebase...</h3>
        <p>Generating query vectors and calculating cosine similarity index.</p>
      </div>
    `;
    lucide.createIcons();

    try {
      const res = await fetch(`${API_BASE}/query/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query, limit: 5 })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Search failed.');

      renderSearchResults(data.results);
    } catch (err) {
      searchResults.innerHTML = `
        <div class="search-empty-state">
          <i data-lucide="alert-circle" class="empty-icon" style="color:var(--error)"></i>
          <h3>Search Failed</h3>
          <p>${err.message}</p>
        </div>
      `;
      lucide.createIcons();
    } finally {
      btnSearch.disabled = false;
    }
  }

  // 7. README Generator Actions
  btnReadmeGenerate.addEventListener('click', async () => {
    if (btnReadmeGenerate.disabled) return;

    btnReadmeGenerate.disabled = true;
    readmePreview.innerHTML = `
      <div class="preview-empty">
        <i data-lucide="loader-2" class="empty-icon status-icon spinning"></i>
        <h3>Generating README.md...</h3>
        <p>Analyzing whole repository layout, processing main configs and generating human-style documentation.</p>
      </div>
    `;
    lucide.createIcons();

    const apiKey = apiKeyInput.value.trim();

    try {
      const res = await fetch(`${API_BASE}/query/readme`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKey || null })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Readme generation failed.');

      // Load into panels
      readmeMarkdown.value = data.readme;
      readmePreview.innerHTML = parseMarkdown(data.readme);
      
      btnReadmeCopy.disabled = false;
      btnReadmeDownload.disabled = false;
    } catch (err) {
      readmePreview.innerHTML = `
        <div class="preview-empty">
          <i data-lucide="alert-circle" class="empty-icon" style="color:var(--error)"></i>
          <h3>Generation Failed</h3>
          <p>${err.message}</p>
        </div>
      `;
      lucide.createIcons();
    } finally {
      btnReadmeGenerate.disabled = false;
    }
  });

  // Watch editor changes to update preview in real-time
  readmeMarkdown.addEventListener('input', () => {
    readmePreview.innerHTML = parseMarkdown(readmeMarkdown.value);
  });

  // Copy Action
  btnReadmeCopy.addEventListener('click', () => {
    const text = readmeMarkdown.value;
    navigator.clipboard.writeText(text).then(() => {
      const originalText = btnReadmeCopy.innerHTML;
      btnReadmeCopy.innerHTML = `<i data-lucide="check" style="color:var(--success)"></i><span>Copied!</span>`;
      lucide.createIcons();
      setTimeout(() => {
        btnReadmeCopy.innerHTML = originalText;
        lucide.createIcons();
      }, 2000);
    });
  });

  // Download Action
  btnReadmeDownload.addEventListener('click', () => {
    const text = readmeMarkdown.value;
    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });


  // Helper Functions
  function setCloneStatus(type, message) {
    cloneStatus.className = `status-card ${type}`;
    
    let iconName = 'circle-dot';
    if (type === 'cloning' || type === 'processing') iconName = 'loader-2';
    else if (type === 'success') iconName = 'check-circle-2';
    else if (type === 'error') iconName = 'alert-circle';
    
    cloneStatus.innerHTML = `
      <i data-lucide="${iconName}" class="status-icon ${type === 'cloning' || type === 'processing' ? 'spinning' : ''}"></i>
      <span class="status-text">${message}</span>
    `;
    lucide.createIcons();
  }

  function appendUserMessage(text) {
    const msg = document.createElement('div');
    msg.className = 'message user';
    msg.innerHTML = `
      <div class="message-icon"><i data-lucide="user"></i></div>
      <div class="message-body">${escapeHTML(text)}</div>
    `;
    chatMessages.appendChild(msg);
    lucide.createIcons();
    scrollToBottom();
  }

  function appendModelMessage(text, sources) {
    const msg = document.createElement('div');
    msg.className = 'message model';
    
    let sourcesHTML = '';
    if (sources && sources.length > 0) {
      sourcesHTML = `
        <div class="message-sources">
          <span class="source-title">Source Citations:</span>
          <div class="source-cards-wrapper">
            ${sources.map(src => `
              <div class="source-card-badge" data-src-id="${src.id}">
                <i data-lucide="code-2"></i>
                <span>${src.file} (L${src.startLine}-${src.endLine})</span>
              </div>
            `).join('')}
          </div>
          <div class="citation-snippets-container"></div>
        </div>
      `;
    }

    msg.innerHTML = `
      <div class="message-icon"><i data-lucide="bot"></i></div>
      <div class="message-body-container" style="display:flex; flex-direction:column; gap:8px;">
        <div class="message-body">${parseMarkdown(text)}</div>
        ${sourcesHTML}
      </div>
    `;
    
    chatMessages.appendChild(msg);
    lucide.createIcons();
    
    // Add citation interactions
    if (sources && sources.length > 0) {
      const badges = msg.querySelectorAll('.source-card-badge');
      const container = msg.querySelector('.citation-snippets-container');
      
      badges.forEach(badge => {
        badge.addEventListener('click', () => {
          const srcId = parseInt(badge.getAttribute('data-src-id'));
          const srcObj = sources.find(s => s.id === srcId);
          
          // Check if already open
          const existing = container.querySelector(`[data-citation-id="${srcId}"]`);
          if (existing) {
            existing.remove();
            return;
          }
          
          // Clear others or append multiple
          container.innerHTML = `
            <div class="citation-snippet-popup" data-citation-id="${srcObj.id}">
              <div class="citation-header">
                <span>Code snippet from ${srcObj.file} (Lines ${srcObj.startLine}-${srcObj.endLine})</span>
                <button class="btn-icon citation-close" title="Close font size text"><i data-lucide="x"></i></button>
              </div>
              <div class="citation-body">
                <pre><code>${escapeHTML(srcObj.snippet)}</code></pre>
              </div>
            </div>
          `;
          lucide.createIcons();
          
          // Bind close button
          container.querySelector('.citation-close').addEventListener('click', () => {
            container.innerHTML = '';
          });
        });
      });
    }

    scrollToBottom();
  }

  function appendLoadingMessage() {
    const id = 'loading-' + Date.now();
    const msg = document.createElement('div');
    msg.className = 'message model';
    msg.id = id;
    msg.innerHTML = `
      <div class="message-icon"><i data-lucide="bot"></i></div>
      <div class="message-body" style="display:flex; align-items:center; gap:8px;">
        <i data-lucide="loader-2" class="spinning" style="width:16px; height:16px;"></i>
        <span>Exploring files and preparing response...</span>
      </div>
    `;
    chatMessages.appendChild(msg);
    lucide.createIcons();
    scrollToBottom();
    return id;
  }

  function appendSystemMessage(text, type = 'info') {
    const msg = document.createElement('div');
    msg.className = 'message system';
    if (type === 'error') {
      msg.style.borderColor = 'rgba(239, 68, 68, 0.3)';
      msg.style.backgroundColor = 'rgba(239, 68, 68, 0.04)';
    }
    msg.innerHTML = `
      <div class="message-icon"><i data-lucide="${type === 'error' ? 'alert-triangle' : 'sparkles'}"></i></div>
      <div class="message-body">${parseMarkdown(text)}</div>
    `;
    chatMessages.appendChild(msg);
    lucide.createIcons();
    scrollToBottom();
  }

  function removeMessage(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function escapeHTML(text) {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderSearchResults(results) {
    if (!results || results.length === 0) {
      searchResults.innerHTML = `
        <div class="search-empty-state">
          <i data-lucide="code-2" class="empty-icon"></i>
          <h3>No Results Found</h3>
          <p>We couldn't find any code sections matching that query. Try using different keywords.</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }

    let cardsHTML = '';
    results.forEach(res => {
      const matchScore = Math.round(res.score * 100);
      cardsHTML += `
        <div class="search-result-card">
          <div class="card-header">
            <div class="file-info">
              <i data-lucide="file-code"></i>
              <span>${res.metadata.file} (Lines ${res.metadata.startLine}-${res.metadata.endLine})</span>
            </div>
            <span class="score-badge">Similarity: ${matchScore}%</span>
          </div>
          <div class="card-body">
            <pre><code>${escapeHTML(res.document)}</code></pre>
          </div>
        </div>
      `;
    });

    searchResults.innerHTML = cardsHTML;
    lucide.createIcons();
  }

  // Simple Markdown Parser
  function parseMarkdown(md) {
    if (!md) return '';
    
    let html = escapeHTML(md);
      
    // Code blocks (```lang ... ```)
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
      return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
    });
    
    // Inline code (`code`)
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Headers
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    
    // Bold
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Process Lists
    const lines = html.split('\n');
    let inList = false;
    const processedLines = [];
    
    for (let line of lines) {
      // bullet items
      let match = line.match(/^\s*[-*]\s+(.*)$/);
      if (match) {
        if (!inList) {
          processedLines.push('<ul>');
          inList = true;
        }
        processedLines.push(`<li>${match[1]}</li>`);
      } else {
        if (inList) {
          processedLines.push('</ul>');
          inList = false;
        }
        processedLines.push(line);
      }
    }
    if (inList) {
      processedLines.push('</ul>');
    }
    html = processedLines.join('\n');
    
    // Paragraphs
    const paragraphs = html.split(/\n\n+/);
    html = paragraphs.map(p => {
      p = p.trim();
      if (!p) return '';
      if (p.startsWith('<h') || p.startsWith('<ul') || p.startsWith('<ol') || p.startsWith('<pre') || p.startsWith('<li>') || p.startsWith('---') || p.startsWith('</pre>')) {
        return p;
      }
      return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');
    
    return html;
  }
});
