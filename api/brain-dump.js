const GEMINI_INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1/interactions';
const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

const BRAIN_DUMP_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          lifeArea: { type: 'string', enum: ['work', 'kid', 'household', 'self'] },
          dueDate: { type: 'string' },
          assignedTo: { type: 'string' }
        },
        required: ['title', 'lifeArea']
      }
    },
    groceryItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          itemName: { type: 'string' },
          category: {
            type: 'string',
            enum: ['produce', 'dairy', 'bakery', 'pantry', 'frozen', 'household']
          },
          isRecurring: { type: 'boolean' }
        },
        required: ['itemName', 'category']
      }
    },
    scheduleItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          childName: { type: 'string' },
          startTime: { type: 'string' },
          endTime: { type: 'string' },
          recurring: { type: 'boolean' },
          recurrenceRule: { type: 'string' },
          notes: { type: 'string' }
        },
        required: ['title', 'startTime', 'endTime']
      }
    },
    medicines: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          personName: { type: 'string' },
          medicineName: { type: 'string' },
          dosage: { type: 'string' },
          times: { type: 'array', items: { type: 'string' } }
        },
        required: ['personName', 'medicineName', 'dosage', 'times']
      }
    }
  },
  required: ['tasks', 'groceryItems', 'scheduleItems', 'medicines']
};

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function parseBody(body) {
  if (!body) {
    return {};
  }

  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }

  return body;
}

function buildSystemInstruction(children) {
  const childNames = Array.isArray(children)
    ? children
        .map((child) => String(child?.name || '').trim())
        .filter(Boolean)
    : [];
  const childHint = childNames.length > 0 ? childNames.join(', ') : 'Child';

  return [
    'You organize a remote working mom’s spoken or typed brain dump into structured RemoteMom app entries.',
    `Known children in this household: ${childHint}.`,
    'Split the input into tasks, groceryItems, scheduleItems (kid activities with times), and medicines.',
    'If the user delegates a task (e.g. "remind Mark to..."), put the person name in assignedTo and write the clean action in title.',
    'For medicines, copy only the exact name, dosage, and times the user explicitly stated—never recommend or invent medical dosages. If dosage was omitted, use "Confirm dosage".',
    'Use 12-hour time strings like "4:00 PM". If no endTime is stated for a schedule item, add 1 hour.'
  ].join(' ');
}

function extractOutputText(interactionPayload) {
  if (!interactionPayload || typeof interactionPayload !== 'object') {
    return null;
  }

  if (typeof interactionPayload.output_text === 'string') {
    return interactionPayload.output_text;
  }

  if (Array.isArray(interactionPayload.steps)) {
    for (let index = interactionPayload.steps.length - 1; index >= 0; index -= 1) {
      const step = interactionPayload.steps[index];
      if (step && Array.isArray(step.content)) {
        const textParts = step.content
          .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
          .map((part) => part.text);
        if (textParts.length > 0) {
          return textParts.join('');
        }
      }
    }
  }

  if (Array.isArray(interactionPayload.outputs)) {
    const textParts = interactionPayload.outputs
      .filter((part) => part && typeof part.text === 'string')
      .map((part) => part.text);
    if (textParts.length > 0) {
      return textParts.join('');
    }
  }

  return null;
}

module.exports = async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST brain dump requests are supported.' });
  }

  const payload = parseBody(req.body);
  const transcript = String(payload.transcript || '').trim();
  const audioBase64 = typeof payload.audioBase64 === 'string' ? payload.audioBase64.trim() : '';
  const audioMimeType =
    typeof payload.audioMimeType === 'string' && payload.audioMimeType.trim()
      ? payload.audioMimeType.trim()
      : 'audio/mp4';

  if (!transcript && !audioBase64) {
    return res.status(400).json({ error: 'Provide a transcript or audio recording to organize.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Gemini API is not configured yet. Use local brain dump parsing.',
      fallbackRecommended: true
    });
  }

  const input = audioBase64
    ? [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: audioMimeType
        },
        {
          type: 'text',
          text: transcript || 'Organize this voice brain dump into RemoteMom entries.'
        }
      ]
    : transcript;

  try {
    const response = await fetch(GEMINI_INTERACTIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        model: process.env.GEMINI_BRAIN_DUMP_MODEL || DEFAULT_GEMINI_MODEL,
        system_instruction: buildSystemInstruction(payload.children),
        input,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: BRAIN_DUMP_RESPONSE_SCHEMA
        }
      })
    });

    if (!response.ok) {
      return res.status(502).json({
        error: 'Could not organize brain dump with Gemini right now.',
        fallbackRecommended: true
      });
    }

    const interaction = await response.json();
    const rawJson = extractOutputText(interaction);

    if (!rawJson) {
      return res.status(502).json({
        error: 'Received an empty response from Gemini.',
        fallbackRecommended: true
      });
    }

    const parsed = JSON.parse(rawJson);

    return res.status(200).json({
      ok: true,
      source: 'gemini',
      parsed
    });
  } catch {
    return res.status(502).json({
      error: 'Brain dump AI service is temporarily unavailable.',
      fallbackRecommended: true
    });
  }
};
