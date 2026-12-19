import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { parseResumeBuffer } from './src/lib/documentParser';
import { analyzeResumeAgainstJob } from './src/lib/resumeAnalyzer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT ?? '3000', 10);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_JD_LENGTH = 40000;
const MIN_JD_LENGTH = 20;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 5,
    fieldSize: 100 * 1024,
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', (req: Request, res: Response) => {
    // Ensure uploaded resume data and results are never cached
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    upload.single('resume')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            error: 'File is too large. Please upload a PDF or DOCX resume under 10 MB.',
          });
          return;
        }
        res.status(400).json({
          error: 'Could not process the uploaded file. Please try uploading a valid PDF or DOCX resume.',
        });
        return;
      }

      const file = req.file;
      const rawJobDescription =
        typeof req.body?.jobDescription === 'string' ? req.body.jobDescription : '';
      const jobDescription = rawJobDescription.trim();

      if (!file || !file.buffer || file.buffer.length === 0) {
        res.status(400).json({
          error: 'Please upload your resume in PDF or DOCX format before analyzing.',
        });
        return;
      }

      if (jobDescription.length < MIN_JD_LENGTH) {
        res.status(400).json({
          error: 'Please paste a job description (at least 20 characters) before analyzing.',
        });
        return;
      }

      if (jobDescription.length > MAX_JD_LENGTH) {
        res.status(400).json({
          error: 'Job description is too long. Please limit it to 40,000 characters.',
        });
        return;
      }

      try {
        const sanitizedName = path
          .basename(file.originalname || 'resume')
          .replace(/[^\w.\- ()]/g, '_')
          .slice(0, 120);

        const parsed = await parseResumeBuffer(
          file.buffer,
          sanitizedName,
          file.mimetype || ''
        );

        const analysis = analyzeResumeAgainstJob({
          resumeText: parsed.text,
          jobDescriptionText: jobDescription,
          fileName: sanitizedName,
          fileSizeBytes: file.size,
          fileType: parsed.fileType,
        });

        res.status(200).json(analysis);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while analyzing the resume.';
        res.status(400).json({ error: message });
      } finally {
        // Explicitly release reference to uploaded buffer in memory
        if (req.file) {
          req.file.buffer = Buffer.alloc(0);
        }
      }
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Resume Analyzer listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
