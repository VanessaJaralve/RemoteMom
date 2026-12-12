declare function require(moduleName: string): any;
declare const global: any;
declare const process: {
  env: Record<string, string | undefined>;
};

const handler = require('../api/brain-dump.js');

function createMockRes() {
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    body: null as unknown,
    headers,
    setHeader(key: string, value: string) {
      headers[key] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    }
  };
  return res;
}

describe('api/brain-dump endpoint', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    global.fetch = jest.fn();
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('rejects non-POST methods with 405', async () => {
    const res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(405);
  });

  it('returns 400 when neither transcript nor audio is provided', async () => {
    const res = createMockRes();
    await handler({ method: 'POST', body: {} }, res);
    expect(res.statusCode).toBe(400);
  });

  it('returns 503 with fallbackRecommended when GEMINI_API_KEY is not configured', async () => {
    const res = createMockRes();
    await handler(
      { method: 'POST', body: { transcript: 'Buy milk and remind Mark to pack cleats' } },
      res
    );
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual(expect.objectContaining({ fallbackRecommended: true }));
  });

  it('calls Gemini Interactions API with gemini-4-hydrogen and store: false when configured', async () => {
    process.env.GEMINI_API_KEY = 'synthetic-key';
    const expectedParsed = {
      tasks: [{ title: 'Pack cleats', lifeArea: 'kid', assignedTo: 'Mark' }],
      groceryItems: [{ itemName: 'Milk', category: 'dairy', isRecurring: true }],
      scheduleItems: [],
      medicines: []
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        output_text: JSON.stringify(expectedParsed)
      })
    });

    const res = createMockRes();
    await handler(
      {
        method: 'POST',
        body: {
          transcript: 'Remind Mark to pack cleats and buy milk',
          children: [{ id: 'child-1', name: 'Emma' }]
        }
      },
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      source: 'gemini',
      parsed: expectedParsed
    });

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1/interactions');
    const sentBody = JSON.parse(init.body);
    expect(sentBody.model).toBe('gemini-4-hydrogen');
    expect(sentBody.store).toBe(false);
    expect(sentBody.response_format).toEqual(
      expect.objectContaining({
        type: 'text',
        mime_type: 'application/json'
      })
    );
  });
});
