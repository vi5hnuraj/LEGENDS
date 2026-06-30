document.addEventListener('DOMContentLoaded', () => {
  const openBtn = document.getElementById('mm-open-btn');
  const overlay = document.getElementById('matchmind-overlay');
  const closeBtn = document.getElementById('mm-overlay-close');
  const cards = document.querySelectorAll('.mm-card');
  const modal = document.getElementById('mm-timeline-modal');
  const modalClose = document.getElementById('mm-modal-close');
  const responseArea = document.getElementById('mm-timeline-response');

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      overlay.classList.add('active');
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      overlay.classList.remove('active');
    });
  }

  if (modalClose) {
    modalClose.addEventListener('click', () => {
      modal.classList.remove('active');
    });
  }

  // Handle clicking on a module card
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const moduleType = card.dataset.module;
      
      if (moduleType === 'explain-moment') {
        overlay.classList.remove('active');
        setTimeout(() => {
          modal.classList.add('active');
        }, 300);
      } else if (moduleType === 'ai-assistant') {
        overlay.classList.remove('active');
        document.getElementById('ai-fab').click();
      } else {
        alert(`${card.querySelector('.mm-card-title').innerText} module will be implemented in the next phase!`);
      }
    });
  });

  // Handle Timeline Event Clicks
  const timelineEvents = document.querySelectorAll('.mm-timeline-event');
  timelineEvents.forEach(event => {
    event.addEventListener('click', async () => {
      const eventTime = event.dataset.time;
      const eventType = event.dataset.type;
      const eventDesc = event.querySelector('.mm-event-label').innerText;
      
      responseArea.innerHTML = `<div class="ai-typing"><span></span><span></span><span></span></div>`;
      
      // Construct a query for the backend
      const query = `Explain what happened at minute ${eventTime} (${eventDesc}) and how it changed the tactical momentum of the match.`;
      
      try {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ message: query })
        });

        const data = await response.json();
        
        let html = `<div class="ai-message system">`;
        
        // Render Metadata Badges
        html += `<div class="ai-tag-container">
          <span class="ai-tag insight">⚙️ Module: Explain This Moment</span>
        </div>`;
        
        html += `<div>${data.reply ? data.reply.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') : 'Error parsing response.'}</div>`;
        
        if (data.citations && data.citations.length > 0) {
          html += `<div class="ai-citations"><strong>Sources:</strong><br>${data.citations.map(c => `📄 <em>${c.split('/').pop()}</em>`).join('<br>')}</div>`;
        }
        
        html += `</div>`;
        responseArea.innerHTML = html;
        
      } catch (err) {
        responseArea.innerHTML = `<div class="ai-message system">Error communicating with backend.</div>`;
      }
    });
  });
});
