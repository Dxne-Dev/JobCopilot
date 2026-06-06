import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with User-Agent required for telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Lazy initialize Stripe to prevent crash on startup if key is missing
let stripe: Stripe | null = null;
function getStripe(): Stripe | null {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (stripeKey && !stripe) {
    stripe = new Stripe(stripeKey, {
      apiVersion: "2025-01-27.preview" as any,
    });
  }
  return stripe;
}

// Database location
const DB_PATH = path.join(process.cwd(), "db.json");

// Define custom interfaces matching types.ts
interface DBUser {
  id: string;
  email: string;
  passwordHash: string; // Plaintext for minimal MVP, or simple hash
  name: string;
  plan: 'free' | 'pro';
  credits: number;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

interface DBGeneration {
  id: string;
  userId: string;
  cvText: string;
  jobOfferText: string;
  optimizedCv: string;
  coverLetter: string;
  atsKeywords: string[];
  analysis: {
    strengths: string[];
    weaknesses: string[];
    atsScore: number;
    quickFixes: string[];
  };
  createdAt: string;
}

interface DBStructure {
  users: DBUser[];
  generations: DBGeneration[];
}

// Ensure database file exists
function readDB(): DBStructure {
  if (!fs.existsSync(DB_PATH)) {
    const defaultDB: DBStructure = { users: [], generations: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(defaultDB, null, 2));
    return defaultDB;
  }
  try {
    const content = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(content) as DBStructure;
  } catch (err) {
    console.error("Error reading database file, resetting:", err);
    return { users: [], generations: [] };
  }
}

function writeDB(data: DBStructure) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Simple Authorization Middleware
function authenticateToken(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    res.status(401).json({ error: "Non autorisé : Token absent" });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    res.status(401).json({ error: "Non autorisé : Format incorrect" });
    return;
  }

  try {
    // Basic decode of base64 email:id string
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [email, id] = decoded.split(':');
    
    const db = readDB();
    const user = db.users.find(u => u.email === email && u.id === id);
    if (!user) {
      res.status(401).json({ error: "Non autorisé : Utilisateur inexistant ou invalide" });
      return;
    }

    (req as any).user = user;
    next();
  } catch (err) {
    res.status(401).json({ error: "Non autorisé : Token invalide" });
  }
}

// --- API ROUTES ---

// Healthcheck
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", stripeConfigured: !!process.env.STRIPE_SECRET_KEY, geminiConfigured: !!process.env.GEMINI_API_KEY });
});

// Authentication: Signup
app.post("/api/auth/signup", (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    res.status(400).json({ error: "Veuillez remplir tous les champs obligatoires (nom, email, mot de passe)" });
    return;
  }

  const db = readDB();
  const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    res.status(400).json({ error: "Cet email est déjà associé à un compte." });
    return;
  }

  const newUser: DBUser = {
    id: "user_" + Math.random().toString(36).substring(2, 11),
    email: email.toLowerCase(),
    passwordHash: password, // For simplicity in MVP
    name,
    plan: 'free',
    credits: 1 // Limit 1 free generation for MVP
  };

  db.users.push(newUser);
  writeDB(db);

  // Generate a simple base64 token
  const token = Buffer.from(`${newUser.email}:${newUser.id}`).toString('base64');

  res.status(201).json({
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      plan: newUser.plan,
      credits: newUser.credits
    }
  });
});

// Authentication: Login
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email et mot de passe requis." });
    return;
  }

  const db = readDB();
  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === password);
  if (!user) {
    res.status(401).json({ error: "Identifiants inconnus ou invalides." });
    return;
  }

  const token = Buffer.from(`${user.email}:${user.id}`).toString('base64');

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
      credits: user.credits
    }
  });
});

// Get active profile info
app.get("/api/auth/me", authenticateToken, (req, res) => {
  const reqUser = (req as any).user as DBUser;
  // Always query latest details
  const db = readDB();
  const dbUser = db.users.find(u => u.id === reqUser.id);
  if (!dbUser) {
    res.status(404).json({ error: "Utilisateur introuvable." });
    return;
  }

  res.json({
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    plan: dbUser.plan,
    credits: dbUser.credits
  });
});

// Developer/Sandbox manual Subscription upgrade (simulation)
app.post("/api/subscription/simulate-upgrade", authenticateToken, (req, res) => {
  const reqUser = (req as any).user as DBUser;
  const db = readDB();
  const userIndex = db.users.findIndex(u => u.id === reqUser.id);
  if (userIndex === -1) {
    res.status(404).json({ error: "Utilisateur non trouvé" });
    return;
  }

  db.users[userIndex].plan = 'pro';
  db.users[userIndex].credits = 9999; // Unlimited virtual credits
  writeDB(db);

  res.json({
    message: "Abonnement simulé avec succès !",
    user: {
      id: db.users[userIndex].id,
      email: db.users[userIndex].email,
      name: db.users[userIndex].name,
      plan: 'pro',
      credits: 9999
    }
  });
});

// Resets account simulation to Free Tier
app.post("/api/subscription/simulate-cancel", authenticateToken, (req, res) => {
  const reqUser = (req as any).user as DBUser;
  const db = readDB();
  const userIndex = db.users.findIndex(u => u.id === reqUser.id);
  if (userIndex === -1) {
    res.status(404).json({ error: "Utilisateur non trouvé" });
    return;
  }

  db.users[userIndex].plan = 'free';
  db.users[userIndex].credits = 1;
  writeDB(db);

  res.json({
    message: "Abonnement simulé annulé !",
    user: {
      id: db.users[userIndex].id,
      email: db.users[userIndex].email,
      name: db.users[userIndex].name,
      plan: 'free',
      credits: 1
    }
  });
});

// Stripe Checkout Session Creation (Real Checkout with gracefully handled absence of keys)
app.post("/api/subscription/checkout", authenticateToken, async (req, res) => {
  const reqUser = (req as any).user as DBUser;
  const stripeInstance = getStripe();

  if (!stripeInstance) {
    // Graceful fallback to simulated flow since Stripe Key is missing
    res.json({
      simulated: true,
      message: "Clé API Stripe absente. Simulation d'abonnement activée."
    });
    return;
  }

  try {
    const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    const session = await stripeInstance.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: 'JobCopilot Pro Monthly Subscription',
              description: 'Optimisations de CV illimitées, Lettres de motivation sur mesure, Analyse de compatibilité ATS complète.',
            },
            unit_amount: 1900, // 19.00 EUR
            recurring: { interval: 'month' },
          },
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${appUrl}/?checkout_status=success`,
      cancel_url: `${appUrl}/?checkout_status=cancel`,
      metadata: {
        userId: reqUser.id,
      },
    });

    res.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe Session Creation Error:", err);
    res.status(500).json({ error: "Erreur technique lors de l'initialisation du tunnel de paiement Stripe." });
  }
});

// Stripe webhook handler
app.post("/api/stripe-webhook", express.raw({ type: 'application/json' }), async (req, res) => {
  const stripeInstance = getStripe();
  if (!stripeInstance) {
    res.status(400).send("Stripe non configuré");
    return;
  }

  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    if (endpointSecret && sig) {
      event = stripeInstance.webhooks.constructEvent(req.body, sig, endpointSecret);
    } else {
      // In development/sandbox/fallback mode with no secret configured
      event = JSON.parse(req.body.toString());
    }
  } catch (err: any) {
    console.error(`Webhook Error: ${err.message}`);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  // Handle the stripe events
  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const customerId = session.customer as string;
      const subId = session.subscription as string;

      if (userId) {
        const db = readDB();
        const userIndex = db.users.findIndex(u => u.id === userId);
        if (userIndex !== -1) {
          db.users[userIndex].plan = 'pro';
          db.users[userIndex].credits = 9999;
          db.users[userIndex].stripeCustomerId = customerId;
          db.users[userIndex].stripeSubscriptionId = subId;
          writeDB(db);
          console.log(`User upgraded to PRO via Stripe webhook: ${db.users[userIndex].email}`);
        }
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      const db = readDB();
      const userIndex = db.users.findIndex(u => u.stripeSubscriptionId === sub.id);
      if (userIndex !== -1) {
        db.users[userIndex].plan = 'free';
        db.users[userIndex].credits = 1;
        writeDB(db);
        console.log(`User subscription cancelled via Stripe webhook: ${db.users[userIndex].email}`);
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Error handling Stripe event:", err);
    res.status(500).send("Internal processing error");
  }
});

// Get past generations history
app.get("/api/history", authenticateToken, (req, res) => {
  const reqUser = (req as any).user as DBUser;
  const db = readDB();
  const userGenerations = db.generations
    .filter(g => g.userId === reqUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json(userGenerations);
});

// Core AI CV optimization feature using @google/genai SDK
app.post("/api/generate", authenticateToken, async (req, res) => {
  const reqUser = (req as any).user as DBUser;
  const { cv, jobOffer } = req.body;

  if (!cv || !jobOffer) {
    res.status(400).json({ error: "Veuillez fournir à la fois votre CV et l'offre d'emploi." });
    return;
  }

  // Reload current user details to check credits
  const db = readDB();
  const userIndex = db.users.findIndex(u => u.id === reqUser.id);
  if (userIndex === -1) {
    res.status(404).json({ error: "Utilisateur non trouvé" });
    return;
  }

  const user = db.users[userIndex];
  if (user.plan === 'free' && user.credits <= 0) {
    res.status(403).json({
      error: "Crédit épuisé",
      code: "CREDITS_EXHAUSTED",
      message: "Votre essai gratuit de 1 génération est épuisé. Évoluez vers le forfait Pro illimité pour continuer !"
    });
    return;
  }

  let processedJobOfferText = jobOffer;
  const isUrl = jobOffer.trim().startsWith("http://") || jobOffer.trim().startsWith("https://");
  
  if (isUrl) {
    try {
      const fetchRes = await fetch(jobOffer.trim(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
        }
      });
      if (fetchRes.ok) {
        const html = await fetchRes.text();
        const cleaned = html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        processedJobOfferText = `OFFRE D'EMPLOI EXTRAITE DU LIEN : ${jobOffer.trim()}\n\nContenu :\n${cleaned.substring(0, 9000)}`;
      }
    } catch (err: any) {
      console.error("Url scraping error inside /api/generate:", err);
    }
  }

  try {
    const prompt = `
Tu es un expert en recrutement et optimisation ATS (Applicant Tracking Systems).

Transforme le CV et l’offre d’emploi pour maximiser les chances de sélection. Respecte scrupuleusement les exigences suivantes :
1) CV optimisé adapté à l’offre (rédigé entièrement en français et formaté proprement de manière professionnelle).
2) Lettre de motivation personnalisée de 300 à 400 mots très incisive et professionnelle en français.
3) Liste des mots-clés ATS clés extraits et que tu as intégrés dans les versions.
4) Analyse d'impact du profil (forces, faiblesses stratégiques, score estimé ATS global et actions rapides).

Ne crée pas d’informations inventées ou de fausses expériences de travail. Base-toi uniquement sur le profil fourni du CV en le formulant de la manière la plus efficace.

OFFRE :
${processedJobOfferText}

CV :
${cv}
`;

    // Modern Gemini JSON compilation structure using the defined type system
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Tu es un expert mondial en recrutement et intégrateur ATS de haut niveau.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            optimizedCv: {
              type: Type.STRING,
              description: "Le CV rédigé et optimisé au complet en français."
            },
            coverLetter: {
              type: Type.STRING,
              description: "La lettre de motivation personnalisée de 300 à 400 mots en français."
            },
            atsKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Mots-clés recherchés par les outils ATS."
            },
            analysis: {
              type: Type.OBJECT,
              properties: {
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Liste des points forts de la candidature."
                },
                weaknesses: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Points faibles ou lacunes par rapport à l'offre."
                },
                atsScore: {
                  type: Type.INTEGER,
                  description: "Un score global estimé sur 100 de compatibilité ATS."
                },
                quickFixes: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Conseils immédiats d'ajustement."
                }
              },
              required: ["strengths", "weaknesses", "atsScore", "quickFixes"]
            }
          },
          required: ["optimizedCv", "coverLetter", "atsKeywords", "analysis"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("L'intelligence artificielle n'a renvoyé aucune structure de texte.");
    }

    const aiOutput = JSON.parse(resultText);

    // Create the generation result
    const newGen: DBGeneration = {
      id: "gen_" + Math.random().toString(36).substring(2, 11),
      userId: user.id,
      cvText: cv,
      jobOfferText: jobOffer,
      optimizedCv: aiOutput.optimizedCv,
      coverLetter: aiOutput.coverLetter,
      atsKeywords: aiOutput.atsKeywords || [],
      analysis: {
        strengths: aiOutput.analysis?.strengths || [],
        weaknesses: aiOutput.analysis?.weaknesses || [],
        atsScore: aiOutput.analysis?.atsScore || 70,
        quickFixes: aiOutput.analysis?.quickFixes || []
      },
      createdAt: new Date().toISOString()
    };

    // Store generation record
    db.generations.push(newGen);

    // Deduct credits if user is on free plan
    if (user.plan === 'free') {
      db.users[userIndex].credits = Math.max(0, user.credits - 1);
    }
    writeDB(db);

    res.json(newGen);
  } catch (err: any) {
    console.error("Gemini Generation Error:", err);
    res.status(500).json({ error: "Une erreur est survenue lors de l'analyse avec l'IA. Veuillez vérifier vos entrées ou rééssayer." });
  }
});

// --- VITE MIDDLEWARE SERVER BOOTSTRAP ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched on http://0.0.0.0:${PORT}`);
  });
}

startServer();
