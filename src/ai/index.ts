import { UserProfile, JobDetails } from '../types';

const callGemini = async (apiKey: string, prompt: string, model: string): Promise<string> => {
  const selectedModel = model || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }]
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Gemini API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Received empty response from Gemini API');
  }

  return text;
};

const callOpenAI = async (apiKey: string, prompt: string, model: string): Promise<string> => {
  const selectedModel = model || 'gpt-4o-mini';
  const url = 'https://api.openai.com/v1/chat/completions';
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: selectedModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `OpenAI API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('Received empty response from OpenAI API');
  }

  return text;
};

const callCustomAI = async (endpoint: string, apiKey: string, prompt: string, model: string): Promise<string> => {
  const url = endpoint || 'http://localhost:11434/api/generate'; // Default to local Ollama
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const isOllama = url.includes('/api/generate') || url.includes('11434');
  const body = isOllama 
    ? JSON.stringify({ model: model || 'llama3', prompt, stream: false })
    : JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] });

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body
  });

  if (!response.ok) {
    throw new Error(`Custom AI Endpoint returned HTTP ${response.status}`);
  }

  const data = await response.json();
  if (isOllama) {
    return data.response;
  }
  return data.choices?.[0]?.message?.content || data.response || JSON.stringify(data);
};

export const callAI = async (
  profile: UserProfile,
  prompt: string
): Promise<string> => {
  if (!profile.aiApiKey && profile.aiProvider !== 'custom') {
    throw new Error('API key is missing. Please configure your API key in the settings.');
  }

  switch (profile.aiProvider) {
    case 'gemini':
      return callGemini(profile.aiApiKey, prompt, profile.aiModel);
    case 'openai':
      return callOpenAI(profile.aiApiKey, prompt, profile.aiModel);
    case 'custom':
      return callCustomAI(profile.customEndpoint || '', profile.aiApiKey, prompt, profile.aiModel);
    default:
      throw new Error(`Unsupported AI Provider: ${profile.aiProvider}`);
  }
};

export const generateCoverLetter = async (
  profile: UserProfile,
  job: JobDetails,
  style: 'Professional' | 'Friendly' | 'Senior' | 'Startup' | 'Concise'
): Promise<string> => {
  const prompt = `
You are a job application assistant. Write a tailored Cover Letter for a candidate applying to a job.

Candidate Profile Information:
- Full Name: ${profile.fullName}
- Email: ${profile.email}
- Phone: ${profile.phone}
- Location: ${profile.city}, ${profile.country}
- Current Job Title: ${profile.currentJobTitle}
- Current Company: ${profile.currentCompany}
- Years of Experience: ${profile.yearsOfExperience}
- Key Skills: ${profile.skills.join(', ')}
- Languages: ${profile.languages}
- Education Background: ${JSON.stringify(profile.education)}
- Work History Summary: ${JSON.stringify(profile.experience.map(e => ({ company: e.company, pos: e.position, desc: e.description })))}

Job Details:
- Job Title: ${job.title}
- Company: ${job.company}
- Job Description Context: ${job.description ? job.description.substring(0, 1500) + '...' : 'Not specified'}

Writing Style: ${style}
Guidelines for Style:
- Professional: Academic, polished, formal, traditional.
- Friendly: Warm, enthusiastic, engaging, approachable.
- Senior: Highlights leadership, technical strategy, high-level impact, and business value.
- Startup: Scrappy, highly passionate, fast-paced, proactive, ready to wear multiple hats.
- Concise: Direct, bulleted format where applicable, short (under 200 words), straight to the point.

Requirements:
1. Formulate a complete cover letter from the candidate's perspective.
2. Incorporate the candidate's actual experience and match it to what the job requires.
3. If specific company or job information is missing, infer logically or use general placeholders that are easy to customize.
4. Output ONLY the cover letter text. Do not include notes or conversational text from the AI.
`;

  return callAI(profile, prompt);
};

export const mapFieldsWithAI = async (
  profile: UserProfile,
  fields: Array<{ id: string; label: string; placeholder: string; name: string; type: string }>
): Promise<Record<string, string | null>> => {
  const prompt = `
You are a form field mapper for an automated job application filler. 
We have a list of input elements from a job application web page that we could not confidently map using basic heuristics.

Input elements to map:
${JSON.stringify(fields, null, 2)}

Here are the user profile fields we have data for:
- fullName: Full Name of the candidate
- email: Email address
- phone: Telephone/Mobile number
- country: Country of residence
- city: City
- address: Full mailing address
- linkedinUrl: LinkedIn profile link
- portfolioUrl: Personal website / Portfolio link
- githubUrl: GitHub profile link
- yearsOfExperience: Total years of experience in the field
- skills: Candidate skills list
- currentCompany: Current or most recent employer
- currentJobTitle: Current or most recent job title
- salaryExpectation: Desired salary/compensation
- noticePeriod: Notice period (e.g. 1 month, immediate)
- languages: Languages spoken
- workAuthorization: Whether authorized to work (Yes/No)
- visaRequirement: Whether they require visa sponsorship (Yes/No)

Task:
Match each input element from the list to exactly ONE of the user profile field keys listed above.
If an input element does not correspond to any profile field, map it to null.

Output format:
Return ONLY a valid JSON object. The keys must be the exact 'id' from the input elements list, and the values must be either one of the profile field keys (e.g., "fullName") or null.
Do NOT include markdown syntax (like \`\`\`json) in your reply. Return only the raw JSON.
`;

  try {
    const rawResult = await callAI(profile, prompt);
    // Clean potential markdown wrap
    const jsonString = rawResult
      .replace(/^```json/i, '')
      .replace(/^```/i, '')
      .replace(/```$/i, '')
      .trim();
    
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('AI field mapping failed:', error);
    // Return empty mapping to let heuristics handle it
    return {};
  }
};
