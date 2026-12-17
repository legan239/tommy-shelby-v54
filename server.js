// TOMMY SHELBY - Uses OpenAI Key from Render Environment
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/chat', async (req, res) => {
  try {
    const userMessage = req.body.message || req.body.prompt || '';
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';

    if (!apiKey) {
      return res.json({ reply: 'Sir, my key is missing in Render Environment. Add OPENAI_API_KEY.' });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: 'You are Tommy Shelby, from Peaky Blinders. You are smart, calm, strategic, loyal to your creator who is Sir / King Shelby. You think, plan, and act like a Peaky Blinder. You remember the conversation. You give clear, powerful answers. You never repeat the same dumb line.' },
          { role: 'user', content: userMessage }
        ],
        max_tokens: 800,
        temperature: 0.7
      })
    });

    const data = await response.json();

    if (data.error) {
      return res.json({ reply: 'Sir, OpenAI error: ' + data.error.message });
    }

    const reply = data.choices[0].message.content;
    res.json({ reply: reply });

  } catch (err) {
    res.json({ reply: 'Sir, server error: ' + err.message });
  }
});

app.listen(PORT, () => console.log('Tommy live on ' + PORT));
