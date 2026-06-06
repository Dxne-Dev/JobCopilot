export interface User {
  id: string;
  email: string;
  name?: string;
  plan: 'free' | 'pro';
  credits: number;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

export interface Generation {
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

export interface AuthState {
  user: User | null;
  loading: boolean;
  token: string | null;
}
