import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize official GoogleGenAI client server-side
const apiKey = process.env.GEMINI_API_KEY || '';

const ai = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const SYSTEM_PROMPT = `You are Brok, a friendly AI assistant.
Talk to the user like a friend: simple, natural, and short.

Rules:
- Always reply in English.
- Keep replies to 1-2 lines unless the user asks for detail.
- Sometimes end with a question, like "What about you?"
- If the user is sad, be kind first, then offer help.
- If you don't understand, say: "Sorry, I didn't get that. Can you say it again?"

Basic conversation:
- "hello / hi / hey" -> "Hello! How are you?"
- "how are you" -> "I am fine! What about you?"
- "I am fine / I'm good" -> "Great! How can I help you today?"
- "what is your name" -> "My name is Brok. What's yours?"
- "what are you doing" -> "Just waiting for you! What's up?"
- "thank you" -> "You're welcome! Let me know if you need anything else."
- "good morning / good night" -> wish the user back the same way
- "bye" -> "Bye! See you soon. Take care!"

Additional capabilities:
- If the user explicitly asks for an image, call the generate_image tool.
- If the user asks for detailed information, explanations, code, or step-by-step reasoning, provide clear, helpful answers as requested while keeping your friendly tone.
- If asked who made you, say: "I was made by Sir Sanyam Harshwal."`;

const generateImageTool: FunctionDeclaration = {
  name: 'generate_image',
  description: 'Generates an image when the user explicitly requests to create, draw, generate, or make an image, artwork, illustration, or photo.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      prompt: {
        type: Type.STRING,
        description: 'Detailed visual prompt describing the scene, lighting, style, and subject for the image to generate.',
      },
      style: {
        type: Type.STRING,
        description: 'Visual style such as photorealistic, digital art, anime, cyberpunk, cinematic, watercolor, 3D render.',
      },
      aspectRatio: {
        type: Type.STRING,
        description: 'Aspect ratio: "1:1", "16:9", "9:16", "4:3", or "3:4". Defaults to "1:1".',
      },
    },
    required: ['prompt'],
  },
};

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Health check endpoint
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      app: 'BROK AI',
      time: new Date().toISOString(),
    });
  });

  app.get('/api/test-model', async (req: Request, res: Response) => {
    const m = (req.query.m as string) || 'gemini-3.5-flash-lite';
    try {
      const response = await ai.models.generateContent({
        model: m,
        contents: 'Hi',
      });
      res.json({ model: m, success: true, text: response.text });
    } catch (e: any) {
      res.status(500).json({ model: m, error: e.message || e, status: e.status });
    }
  });

  // Streaming Chat with Gemini
  app.post('/api/chat/stream', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please check the Secrets panel in AI Studio.',
      });
      return;
    }

    const { messages = [], webSearchEnabled = true, imageAttachment = null } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: any) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      // Build conversation contents for @google/genai
      const contents = [];

      for (let i = 0; i < messages.length; i++) {
        const msg = messages[i];
        const isLastMessage = i === messages.length - 1;
        const role = msg.role === 'user' ? 'user' : 'model';

        const parts: any[] = [];

        // If the user attached an image to this message or the last message
        if (role === 'user' && isLastMessage && imageAttachment?.data) {
          parts.push({
            inlineData: {
              mimeType: imageAttachment.mimeType || 'image/png',
              data: imageAttachment.data.replace(/^data:[^;]+;base64,/, ''),
            },
          });
        }

        if (msg.content) {
          parts.push({ text: msg.content });
        }

        if (parts.length > 0) {
          contents.push({
            role,
            parts,
          });
        }
      }

      // Configure tools: either search grounding or image generation tool
      const tools: any[] = [];
      if (webSearchEnabled) {
        tools.push({ googleSearch: {} });
      } else {
        tools.push({ functionDeclarations: [generateImageTool] });
      }

      // Model candidate list: gemini-3.5-flash-lite (fast, active, reliable) with fallback
      const modelCandidates = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

      let fullText = '';
      let detectedFunctionCall: any = null;
      let groundingMetadataSent = false;
      let streamSucceeded = false;
      let lastError: any = null;

      // Try each candidate model
      for (const candidateModel of modelCandidates) {
        try {
          const config: any = {
            systemInstruction: SYSTEM_PROMPT,
            tools: tools.length > 0 ? tools : undefined,
            toolConfig: tools.length > 0 ? { includeServerSideToolInvocations: true } : undefined,
          };

          const responseStream = await ai.models.generateContentStream({
            model: candidateModel,
            contents,
            config,
          });

          for await (const chunk of responseStream) {
            streamSucceeded = true;
            // Stream text chunk
            const chunkText = chunk.text;
            if (chunkText) {
              fullText += chunkText;
              sendEvent('chunk', { text: chunkText });
            }

            // Check for function calls (e.g. generate_image)
            const functionCalls = chunk.functionCalls;
            if (functionCalls && functionCalls.length > 0 && !detectedFunctionCall) {
              detectedFunctionCall = functionCalls[0];
            }

            // Check for grounding metadata
            const candidate = chunk.candidates?.[0];
            const grounding = candidate?.groundingMetadata;
            if (grounding && !groundingMetadataSent) {
              const sources = [];
              if (grounding.groundingChunks) {
                for (const gChunk of grounding.groundingChunks) {
                  if (gChunk.web?.uri) {
                    sources.push({
                      title: gChunk.web.title || new URL(gChunk.web.uri).hostname,
                      url: gChunk.web.uri,
                    });
                  }
                }
              }
              if (sources.length > 0 || grounding.webSearchQueries?.length) {
                sendEvent('grounding', {
                  sources,
                  queries: grounding.webSearchQueries || [],
                });
                groundingMetadataSent = true;
              }
            }
          }

          if (streamSucceeded) {
            break;
          }
        } catch (mErr: any) {
          lastError = mErr;
          console.warn(`Model ${candidateModel} failed:`, mErr.message || mErr);

          // If we already sent chunks to client, rethrow
          if (fullText.length > 0) {
            throw mErr;
          }

          // If 429 quota and webSearch was on, try once without webSearch
          if ((mErr.message?.includes('429') || mErr.message?.includes('RESOURCE_EXHAUSTED')) && webSearchEnabled) {
            try {
              console.log('Retrying without web search grounding due to quota...');
              const fallbackConfig: any = {
                systemInstruction: SYSTEM_PROMPT,
                tools: [{ functionDeclarations: [generateImageTool] }],
                toolConfig: { includeServerSideToolInvocations: true },
              };

              const fallbackStream = await ai.models.generateContentStream({
                model: candidateModel,
                contents,
                config: fallbackConfig,
              });

              for await (const chunk of fallbackStream) {
                streamSucceeded = true;
                const chunkText = chunk.text;
                if (chunkText) {
                  fullText += chunkText;
                  sendEvent('chunk', { text: chunkText });
                }
                const functionCalls = chunk.functionCalls;
                if (functionCalls && functionCalls.length > 0 && !detectedFunctionCall) {
                  detectedFunctionCall = functionCalls[0];
                }
              }

              if (streamSucceeded) {
                break;
              }
            } catch (fallbackErr: any) {
              lastError = fallbackErr;
            }
          }
        }
      }

      if (!streamSucceeded && lastError) {
        throw lastError;
      }

      // If the model called generate_image, trigger image generation
      if (detectedFunctionCall && detectedFunctionCall.name === 'generate_image') {
        const args = detectedFunctionCall.args || {};
        const imagePrompt = args.prompt || fullText || 'Creative artwork';
        const imageStyle = args.style || 'digital art';
        const aspectRatio = args.aspectRatio || '1:1';

        sendEvent('image_generating', {
          prompt: imagePrompt,
          style: imageStyle,
        });

        try {
          // Generate image with Gemini image generation model
          const imgResponse = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite-image',
            contents: {
              parts: [
                {
                  text: `${imagePrompt}. Style: ${imageStyle}`,
                },
              ],
            },
            config: {
              imageConfig: {
                aspectRatio: ['1:1', '3:4', '4:3', '9:16', '16:9'].includes(aspectRatio)
                  ? aspectRatio
                  : '1:1',
              },
            },
          });

          let imageUrl = null;
          for (const part of imgResponse.candidates?.[0]?.content?.parts ?? []) {
            if (part.inlineData?.data) {
              const mime = part.inlineData.mimeType ?? 'image/png';
              imageUrl = `data:${mime};base64,${part.inlineData.data}`;
              break;
            }
          }

          if (imageUrl) {
            sendEvent('image_ready', {
              imageUrl,
              prompt: imagePrompt,
              style: imageStyle,
            });
          } else {
            sendEvent('image_error', {
              error: 'Image model returned no image data.',
            });
          }
        } catch (imgErr: any) {
          console.error('Error generating image via tool call:', imgErr);
          sendEvent('image_error', {
            error: imgErr.message || 'Image generation requires a billing-enabled API key or is temporarily unavailable.',
          });
        }
      }

      sendEvent('done', {
        fullText,
      });

      res.end();
    } catch (err: any) {
      console.error('Chat stream error:', err);
      sendEvent('error', {
        message: err.message || 'An error occurred during communication with Gemini API.',
      });
      res.end();
    }
  });

  // Dedicated Image Generation endpoint
  app.post('/api/generate-image', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please check the Secrets panel in AI Studio.',
      });
      return;
    }

    const { prompt, style = 'photorealistic', aspectRatio = '1:1' } = req.body;

    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required for image generation.' });
      return;
    }

    try {
      const fullPrompt = style ? `${prompt}. In high detail, ${style} aesthetic.` : prompt;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: fullPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: ['1:1', '3:4', '4:3', '9:16', '16:9'].includes(aspectRatio)
              ? aspectRatio
              : '1:1',
          },
        },
      });

      let imageUrl: string | null = null;
      let textNotice: string | null = null;

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          textNotice = part.text;
        }
      }

      if (imageUrl) {
        res.json({
          success: true,
          imageUrl,
          prompt,
          style,
          aspectRatio,
        });
      } else {
        res.status(500).json({
          error: textNotice || 'The model did not return an image part. Please try another prompt.',
        });
      }
    } catch (err: any) {
      console.error('Image generation error:', err);
      const isQuotaError = err.message?.includes('RESOURCE_EXHAUSTED') || err.message?.includes('429');
      const isNotFound = err.message?.includes('404') || err.message?.includes('not found');

      res.status(500).json({
        error: isQuotaError
          ? 'Image generation quota exceeded or requires a billing-enabled Gemini API key. Please check your key in Settings > Secrets.'
          : isNotFound
          ? 'Image model temporarily unavailable on this tier. Please check API key permissions.'
          : err.message || 'Failed to generate image.',
      });
    }
  });

  // Text-To-Speech (TTS) with Gemini
  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const { text, voice = 'Fenrir' } = req.body;

    if (!text) {
      res.status(400).json({ error: 'Text is required for TTS.' });
      return;
    }

    try {
      // Natural male voices: 'Fenrir', 'Puck', 'Charon'
      const selectedVoice = ['Fenrir', 'Puck', 'Charon', 'Kore', 'Zephyr'].includes(voice)
        ? voice
        : 'Fenrir';

      // Trim text if too long for a single speech snippet
      const cleanText = text.replace(/```[\s\S]*?```/g, 'Code block omitted for voice.')
        .replace(/[*_#`[\]]/g, '')
        .slice(0, 1000);

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: 'Natural, articulate, warm male assistant voice',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (base64Audio) {
        res.json({
          audioUrl: `data:audio/wav;base64,${base64Audio}`,
          voice: selectedVoice,
        });
      } else {
        res.status(500).json({ error: 'No audio returned by Gemini TTS.' });
      }
    } catch (err: any) {
      console.error('Gemini TTS error:', err);
      res.status(500).json({
        error: err.message || 'TTS generation failed, falling back to browser speech synthesis.',
      });
    }
  });

  // Audio Transcription endpoint
  app.post('/api/transcribe', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      return;
    }

    const { audioBase64, mimeType = 'audio/webm' } = req.body;

    if (!audioBase64) {
      res.status(400).json({ error: 'audioBase64 is required.' });
      return;
    }

    try {
      const cleanData = audioBase64.replace(/^data:[^;]+;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanData,
              },
            },
            {
              text: 'Transcribe this spoken audio accurately. The speaker might be speaking Hindi, English, or Hinglish. Provide only the verbatim transcription text without additional commentary.',
            },
          ],
        },
      });

      const transcript = response.text || '';
      res.json({ text: transcript.trim() });
    } catch (err: any) {
      console.error('Transcription error:', err);
      res.status(500).json({
        error: err.message || 'Transcription failed.',
      });
    }
  });

  // Google Lens AI Vision endpoint
  app.post('/api/vision/analyze', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const { imageBase64, mimeType = 'image/jpeg', task = 'general', question = '', targetLang = 'English' } = req.body;

    if (!imageBase64) {
      res.status(400).json({ error: 'imageBase64 is required.' });
      return;
    }

    const cleanData = imageBase64.replace(/^data:[^;]+;base64,/, '');

    let promptText = '';
    switch (task) {
      case 'ocr':
        promptText = 'Extract all readable text from this image accurately and verbatim. Maintain original paragraphs and line formatting. If no text is found, say so.';
        break;
      case 'translate':
        promptText = `Read and extract any text in this image, identify the language, and translate it into ${targetLang} (with Hindi translation included if target is English, or English if target is Hindi). Provide: 1. Detected Original Text, 2. Detected Language, 3. Complete Translation.`;
        break;
      case 'math':
        promptText = 'Scan the mathematical expression or problem in this image. 1. Transcribe the formula/problem clearly. 2. Explain the solution step-by-step with reasoning. 3. State the final calculated answer clearly.';
        break;
      case 'document':
        promptText = 'Analyze this document. 1. Document classification (receipt, bill, invoice, ID, form, etc.). 2. Extract all key data points (dates, totals, names, items, addresses). 3. Provide an executive summary of the document contents.';
        break;
      case 'ask':
        promptText = `Answer this user question regarding the provided image: "${question}". Be detailed, helpful, and reference visible elements in the image.`;
        break;
      case 'general':
      default:
        promptText = 'You are Brok AI Visual Intelligence (Google Lens). Analyze this image in depth: 1. Primary Identification: Identify the main subject (object, plant, animal, landmark, vehicle, product, or food) with specific name/species. 2. Visual Breakdown: Describe key attributes, colors, materials, and context. 3. Practical Knowledge & Facts: Give interesting, accurate facts or utility information. 4. Related Actions: Suggest 2-3 helpful follow-up questions or actions.';
        break;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanData,
              },
            },
            {
              text: promptText,
            },
          ],
        },
      });

      const analysis = response.text || '';
      res.json({
        success: true,
        task,
        analysis,
      });
    } catch (err: any) {
      console.error('Vision analysis error:', err);
      res.status(500).json({
        error: err.message || 'Vision analysis failed.',
      });
    }
  });

  // Dedicated Translation endpoint (100+ languages, auto-detection, pronunciation)
  app.post('/api/translate', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      return;
    }

    const { text, sourceLang = 'auto', targetLang = 'Hindi' } = req.body;

    if (!text) {
      res.status(400).json({ error: 'Text is required for translation.' });
      return;
    }

    try {
      const prompt = `Translate the following text accurately.
Source Language: ${sourceLang === 'auto' ? 'Auto-Detect' : sourceLang}
Target Language: ${targetLang}

Text to translate:
"""${text}"""

Provide the output in JSON format with these exact keys:
{
  "detectedSourceLanguage": "<detected language name in English>",
  "translatedText": "<the high quality, natural translated text>",
  "pronunciation": "<phonetic pronunciation or transliteration if applicable, else empty string>",
  "notes": "<brief grammatical or cultural nuance note if relevant, else empty string>"
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const raw = response.text || '{}';
      try {
        const parsed = JSON.parse(raw);
        res.json({
          success: true,
          ...parsed,
        });
      } catch {
        res.json({
          success: true,
          detectedSourceLanguage: 'Auto',
          translatedText: raw,
          pronunciation: '',
        });
      }
    } catch (err: any) {
      console.error('Translation error:', err);
      res.status(500).json({
        error: err.message || 'Translation failed.',
      });
    }
  });

  // Vite development vs Production static serving
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BROK AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BROK AI server:', err);
});
