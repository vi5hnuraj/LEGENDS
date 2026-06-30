document.addEventListener('DOMContentLoaded', () => {
  const fab = document.getElementById('ai-fab');
  const hub = document.getElementById('ai-intelligence-hub');
  const closeBtn = document.getElementById('ai-hub-close');
  const input = document.getElementById('ai-hub-input');
  const submitBtn = document.getElementById('ai-hub-submit');
  const body = document.getElementById('ai-hub-body');

  fab.addEventListener('click', () => {
    hub.classList.add('open');
    fab.style.display = 'none';
    input.focus();
  });

  closeBtn.addEventListener('click', () => {
    hub.classList.remove('open');
    setTimeout(() => {
      fab.style.display = 'flex';
    }, 300);
  });

  const appendMessage = (text, type, tags = [], citations = []) => {
    const msgDiv = document.createElement('div');
    msgDiv.className = `ai-message ${type}`;

    // Add tags if present
    if (tags.length > 0) {
      const tagContainer = document.createElement('div');
      tagContainer.className = 'ai-tag-container';
      tags.forEach(tag => {
        const span = document.createElement('span');
        span.className = `ai-tag ${tag.class}`;
        span.textContent = tag.label;
        tagContainer.appendChild(span);
      });
      msgDiv.appendChild(tagContainer);
    }

    const textDiv = document.createElement('div');
    // Basic markdown parsing for bold
    textDiv.innerHTML = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    msgDiv.appendChild(textDiv);

    // Add citations if present
    if (citations.length > 0) {
      const citContainer = document.createElement('div');
      citContainer.className = 'ai-citations';
      citContainer.innerHTML = '<strong>Sources:</strong><br>' + citations.map(c => `📄 <em>${c.split('/').pop()}</em>`).join('<br>');
      msgDiv.appendChild(citContainer);
    }

    body.appendChild(msgDiv);
    body.scrollTop = body.scrollHeight;
  };

  const showTyping = () => {
    const typing = document.createElement('div');
    typing.className = 'ai-typing';
    typing.id = 'ai-typing-indicator';
    typing.innerHTML = '<span></span><span></span><span></span>';
    body.appendChild(typing);
    body.scrollTop = body.scrollHeight;
  };

  const hideTyping = () => {
    const typing = document.getElementById('ai-typing-indicator');
    if (typing) typing.remove();
  };

  const parseTagsFromResponse = (tagsData) => {
    if (!tagsData || !Array.isArray(tagsData)) return [];
    return tagsData.map(t => ({ label: t, class: 'insight' }));
  };

  const sendMessage = async () => {
    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    appendMessage(text, 'user');
    showTyping();

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text,
          context: window.AppState ? window.AppState.matchData : null
        })
      });

      const data = await response.json();
      hideTyping();

      const tags = parseTagsFromResponse(data.tags);
      appendMessage(data.answer || 'Sorry, I encountered an error.', 'system', tags, data.sources || []);

    } catch (err) {
      hideTyping();
      appendMessage('Error connecting to the Intelligence Platform.', 'system');
    }
  };

  submitBtn.addEventListener('click', sendMessage);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
});
