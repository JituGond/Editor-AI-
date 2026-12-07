import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// speechMetadata and speechConfig require v1beta (@google/genai 3.x defaults to v1).
let cachedTtsAi: GoogleGenAI | null = null;
function getTtsAiClient(): GoogleGenAI {
  if (cachedTtsAi) return cachedTtsAi;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  cachedTtsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedTtsAi;
}

function languageName(code: string): string {
  if (code === 'or') return 'Odia (ଓଡ଼ିଆ script)';
  if (code === 'hi') return 'Hindi (Devanagari हिन्दी script)';
  return 'English';
}

async function startServer() {
  const app = express();
  app.use('/api', (_req, res, next) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    next();
  });
  app.use(express.json({ limit: '25mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Editor AI' });
  });

  // 1. Script to Video & AI Story Generator
  app.post('/api/ai/script-to-video', async (req, res) => {
    try {
      const { topic, style = 'Viral Reel', language = 'en', sceneCount = 4 } = req.body ?? {};
      if (!topic || typeof topic !== 'string') {
        return res.status(400).json({ error: 'Please provide a topic or prompt.' });
      }

      const ai = getAiClient();
      const targetLang = languageName(language);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a ${sceneCount}-scene short video storyboard about: "${topic}". Style: ${style}. Write all narration and on-screen caption text in ${targetLang}. Keep each scene punchy (3 to 5 seconds) for vertical or widescreen social video.`,
        config: {
          systemInstruction:
            'You are a senior short-form video director. Output clean structured scene breakdowns with vivid visual descriptions, natural voiceover narration, and punchy subtitles.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projectTitle: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    visualPrompt: { type: Type.STRING },
                    narration: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    duration: { type: Type.NUMBER },
                    cameraMotion: {
                      type: Type.STRING,
                      description: 'One of: zoom-in, zoom-out, pan-left, pan-right, pulse',
                    },
                    accentHex: {
                      type: Type.STRING,
                      description: 'Hex color like #00E5B0 or #0099FF or #F59E0B',
                    },
                  },
                  required: ['title', 'visualPrompt', 'narration', 'caption', 'duration', 'cameraMotion', 'accentHex'],
                },
              },
            },
            required: ['projectTitle', 'scenes'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate script storyboard.';
      console.error('[script-to-video error]', err);
      res.status(500).json({ error: message });
    }
  });

  // 2. Multilingual AI Captions (Odia / Hindi / English)
  app.post('/api/ai/captions', async (req, res) => {
    try {
      const { context, language = 'en', totalDuration = 12, existingCaptions } = req.body ?? {};
      const ai = getAiClient();
      const targetLang = languageName(language);

      const prompt = existingCaptions?.length
        ? `Translate and adapt these timed captions naturally into ${targetLang}, keeping the exact timing feel across ${totalDuration} seconds:\n${JSON.stringify(existingCaptions)}`
        : `Generate 4 to 6 crisp, engaging timed video captions in ${targetLang} spanning 0 to ${Math.max(6, Math.round(totalDuration))} seconds for a video about: "${context || 'Trending creator vlog & product highlight'}". Each caption should be short (3-7 words) and impactful.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a multilingual subtitle specialist fluent in Odia (ଓଡ଼ିଆ), Hindi (हिन्दी), and English. Return accurate, natural, rhythmic video captions with non-overlapping timestamps.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              language: { type: Type.STRING },
              captions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    startTime: { type: Type.NUMBER },
                    endTime: { type: Type.NUMBER },
                    text: { type: Type.STRING },
                  },
                  required: ['startTime', 'endTime', 'text'],
                },
              },
            },
            required: ['language', 'captions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI captions.';
      console.error('[captions error]', err);
      res.status(500).json({ error: message });
    }
  });

  // 3. Marketing / Viral Sales Ad Video Generator
  app.post('/api/ai/marketing-ad', async (req, res) => {
    try {
      const { productName, category = 'Beauty & Skincare', offer = '20% Off Launch', language = 'en' } = req.body ?? {};
      if (!productName || typeof productName !== 'string') {
        return res.status(400).json({ error: 'Please provide a product name.' });
      }

      const ai = getAiClient();
      const targetLang = languageName(language);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a high-converting 4-scene Viral Sales Ad video for "${productName}" in category "${category}" featuring offer "${offer}". Write hooks, captions, and voiceover in ${targetLang}.`,
        config: {
          systemInstruction:
            'You are a performance video ad creative director. Focus on scroll-stopping 2-second hooks, visual proof, benefit punchlines, and clear CTA.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              adHeadline: { type: Type.STRING },
              hookLine: { type: Type.STRING },
              ctaBadge: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    narration: { type: Type.STRING },
                    duration: { type: Type.NUMBER },
                    cameraMotion: { type: Type.STRING },
                  },
                  required: ['title', 'caption', 'narration', 'duration', 'cameraMotion'],
                },
              },
            },
            required: ['adHeadline', 'hookLine', 'ctaBadge', 'scenes'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate marketing video.';
      console.error('[marketing-ad error]', err);
      res.status(500).json({ error: message });
    }
  });

  // 4. Text-to-Speech & AI Voice Cloning (Real Gemini WAV Audio)
  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, voiceName = 'Kore', style = 'Energetic, crystal-clear social video narrator' } = req.body ?? {};
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'Please enter text to synthesize speech.' });
      }

      const ttsAi = getTtsAiClient();
      const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
      const chosenVoice = allowedVoices.includes(voiceName) ? voiceName : 'Kore';

      let response;
      try {
        response = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: {
                    style,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: chosenVoice },
              },
            },
          },
        });
      } catch (metaErr: unknown) {
        const metaMsg = metaErr instanceof Error ? metaErr.message : '';
        if (/speechMetadata|INVALID_ARGUMENT/i.test(metaMsg)) {
          response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [{ role: 'user', parts: [{ text }] }],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: chosenVoice },
                },
              },
            },
          });
        } else {
          throw metaErr;
        }
      }

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'No audio returned by speech model.' });
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        voiceName: chosenVoice,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Text-to-Speech generation failed.';
      console.error('[tts error]', err);
      const isBusy = /503|UNAVAILABLE|overload|RESOURCE_EXHAUSTED|429/i.test(message);
      res.status(isBusy ? 503 : 500).json({ error: message });
    }
  });

  // 5. Image-to-Video / Text-to-Video / Video Gen Motion Director
  app.post('/api/ai/video-gen', async (req, res) => {
    try {
      const { prompt, mode = 'text-to-video', language = 'en' } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Please provide a visual prompt.' });
      }

      const ai = getAiClient();
      const targetLang = languageName(language);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Design a 3-shot dynamic motion sequence for "${mode}" based on: "${prompt}". Provide shot titles and captions in ${targetLang}, plus camera motion, lighting mood, and particle style.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sequenceTitle: { type: Type.STRING },
              shots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    duration: { type: Type.NUMBER },
                    cameraMotion: { type: Type.STRING },
                    gradientStart: { type: Type.STRING },
                    gradientEnd: { type: Type.STRING },
                  },
                  required: ['title', 'caption', 'duration', 'cameraMotion', 'gradientStart', 'gradientEnd'],
                },
              },
            },
            required: ['sequenceTitle', 'shots'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Video generation failed.';
      console.error('[video-gen error]', err);
      res.status(500).json({ error: message });
    }
  });

  // 6. AI Dubbing Translation (Natural spoken dubbing script + timed subtitle)
  app.post('/api/ai/translate-dub', async (req, res) => {
    try {
      const { dialogue, targetLanguage = 'hi' } = req.body ?? {};
      if (!dialogue || typeof dialogue !== 'string') {
        return res.status(400).json({ error: 'Please enter the original video dialogue.' });
      }
      const ai = getAiClient();
      const targetLang =
        targetLanguage === 'es'
          ? 'Spanish'
          : targetLanguage === 'fr'
          ? 'French'
          : targetLanguage === 'ja'
          ? 'Japanese'
          : languageName(targetLanguage);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate this spoken video script naturally for voice dubbing into ${targetLang} while preserving conversational emotion and timing:\n"${dialogue}"`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: { type: Type.STRING },
              shortCaption: { type: Type.STRING },
            },
            required: ['translatedText', 'shortCaption'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Dubbing translation failed.';
      console.error('[translate-dub error]', err);
      res.status(500).json({ error: message });
    }
  });

  // 7. AI Thumbnail Hook Title Generator
  app.post('/api/ai/thumbnail-hooks', async (req, res) => {
    try {
      const { topic = 'Trending creator video' } = req.body ?? {};
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Suggest 4 punchy high-CTR YouTube/Reels thumbnail headline options (2 to 4 words MAX each) and short badge labels for a video about: "${topic}".`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hooks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    headline: { type: Type.STRING },
                    badge: { type: Type.STRING },
                  },
                  required: ['headline', 'badge'],
                },
              },
            },
            required: ['hooks'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Thumbnail hook generation failed.';
      console.error('[thumbnail-hooks error]', err);
      res.status(500).json({ error: message });
    }
  });

  // 8. AI Live Commentary Chunked Analyzer (1-Min Chunks, Continuous Flow, Zero 503 Full-Video Payload)
  const handleLiveCommentaryChunk = async (req: express.Request, res: express.Response) => {
    try {
      const {
        frames = [],
        chunkIndex = 1,
        totalChunks = 1,
        chunkDurationSec = 60,
        style = 'hindi',
        previousLastLine = '',
        rollingSummary = '',
      } = req.body ?? {};

      const ai = getAiClient();
      const targetStyleDesc =
        style === 'funny_odia'
          ? 'hilarious, super-energetic Funny Odia (ଓଡ଼ିଆ) live creator/gaming commentary written in natural conversational Odia script (ଓଡ଼ିଆ) mixed with relatable funny Odia expressions'
          : style === 'odia'
          ? 'natural energetic Odia (ଓଡ଼ିଆ) live video & gameplay commentary written in clean conversational Odia script (ଓଡ଼ିଆ)'
          : style === 'hindi'
          ? 'energetic natural Hinglish / Hindi gaming & creator commentary (written in clean natural Hindi/Hinglish script easy to pronounce naturally)'
          : style === 'funny'
          ? 'hilarious witty energetic English creator commentary with humorous reactions'
          : 'exciting crisp English live creator commentary';

      const targetWords = Math.max(25, Math.min(105, Math.round(Number(chunkDurationSec || 60) * 1.55)));
      const continuityInstruction =
        chunkIndex <= 1
          ? 'This is Minute 1 (Opening). Hook viewers right away into the on-screen action. End on an engaging bridge sentence that leads smoothly into Minute 2.'
          : chunkIndex >= totalChunks
          ? `This is the FINAL minute (${chunkIndex} of ${totalChunks}). Connect your opening words directly from the end of the previous minute: "${previousLastLine}". Do NOT restart with hello/welcome. Finish with a strong natural outro.`
          : `This is Minute ${chunkIndex} of ${totalChunks}. Connect your VERY FIRST words smoothly from the previous minute's final line: "${previousLastLine}". NEVER say hello, welcome, or restart. End with a cliffhanger/transition sentence into Minute ${chunkIndex + 1}.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      const safeFrames = Array.isArray(frames) ? frames.slice(0, 4) : [];
      for (const frameDataUrl of safeFrames) {
        if (typeof frameDataUrl === 'string' && frameDataUrl.includes('base64,')) {
          const base64 = frameDataUrl.split('base64,')[1];
          if (base64) {
            parts.push({
              inlineData: {
                mimeType: 'image/jpeg',
                data: base64,
              },
            });
          }
        }
      }

      parts.push({
        text: `Write continuous live voiceover commentary in ${targetStyleDesc} for Minute ${chunkIndex}/${totalChunks} (${Math.round(Number(chunkDurationSec) || 60)} seconds long) matching the attached keyframes.
Previous context: ${rollingSummary || 'Beginning of video.'}
${continuityInstruction}
Aim for roughly ${targetWords} spoken words total as natural spoken sentences (no markdown bullets, no timestamps, no stage directions).`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction:
            'You are a pro live video commentator narrating continuous multi-minute video seamlessly across 1-minute parts so listeners never hear abrupt cuts.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              commentaryText: { type: Type.STRING },
              lastLine: { type: Type.STRING },
              shortSummary: { type: Type.STRING },
            },
            required: ['commentaryText', 'lastLine', 'shortSummary'],
          },
        },
      });

      const rawJson = (response.text ?? '{}')
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(rawJson || '{}');
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Chunk commentary generation failed.';
      console.error('[live-commentary-chunk error]', err);
      const isBusy = /503|UNAVAILABLE|overload|RESOURCE_EXHAUSTED|429/i.test(message);
      res.status(isBusy ? 503 : 500).json({ error: message });
    }
  };
  app.post('/api/ai/live-commentary-chunk', handleLiveCommentaryChunk);
  app.post('/api/ai/live-commentary', handleLiveCommentaryChunk);

  // Never let unmatched /api/* requests fall through to Vite / index.html HTML response
  app.use('/api', (req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Always return JSON on any Express/body-parser/middleware error (never HTML error page)
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) return next(err);
      const errObj = err as { status?: number; statusCode?: number; message?: string };
      const status =
        typeof errObj?.status === 'number'
          ? errObj.status
          : typeof errObj?.statusCode === 'number'
          ? errObj.statusCode
          : 500;
      const message = errObj?.message || 'Internal server error.';
      res.status(status).json({ error: message });
    }
  );

  // Vite dev middleware vs production static serve
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Editor AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
