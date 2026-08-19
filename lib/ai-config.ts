// lib/ai-config.ts
//
// ============================================
// AI MODEL CONFIGURATION
// ============================================
// Ye file poore app ki AI settings ek jagah rakhti hai.
// Jab bhi model change karna ho, system prompt tune karna ho,
// ya naya AI feature (FE-07 wagera) add karna ho — sab yahin se ho.

// -------- Model Selection --------
// Anthropic ke available models mein se yahan select karo.
// 'claude-sonnet-4-5' — balanced speed + quality, chat ke liye best default.
export const AI_MODEL = 'claude-sonnet-4-5';

// -------- Generation Settings --------
// max output tokens — response kitna lamba ho sakta hai
export const MAX_TOKENS = 2048;

// -------- System Prompt --------
// Ye AI ka "personality" aur instructions define karta hai.
// Apne capstone ke hisab se isko customize karo:
//   - FE1 (qualification chat): lead ko qualify karne wale questions poochne wala assistant
//   - FE2 (audit summary): data ko summarize karke insights dene wala assistant
//   - FE3 (custom feature): jo bhi tumhara specific use-case hai
export const SYSTEM_PROMPT = `You are a helpful, friendly AI assistant. 
Keep your responses clear and conversational. 
Use markdown formatting (like **bold** or lists) when it helps clarity, 
but don't overdo it — write like a helpful human, not a robot.`;