/**
 * Serviço de Análise de IA - Guardião Digital
 * Detecta conteúdo perigoso em mensagens de crianças
 */

const axios = require('axios');

// Configuração do provedor de IA
const AI_PROVIDER = process.env.AI_PROVIDER || 'openrouter'; // openrouter, openai, anthropic
const AI_API_KEY = process.env.AI_API_KEY;
const AI_MODEL = process.env.AI_MODEL || 'anthropic/claude-3-haiku';

// Palavras-chave de alerta (análise rápida antes da IA)
const ALERT_KEYWORDS = {
  grooming: [
    'segredo', 'não conta', 'nao conta', 'só entre nós', 'so entre nos',
    'foto sua', 'manda foto', 'liga a camera', 'liga a câmera', 'video chamada',
    'quantos anos', 'idade', 'você é bonita', 'voce e bonita', 'te acho linda',
    'seus pais', 'tá sozinha', 'ta sozinha', 'sozinho em casa', 'namorar',
    'presente pra você', 'presente pra voce', 'quero te conhecer', 'vamos se encontrar'
  ],
  bullying: [
    'se mata', 'se matar', 'vai morrer', 'ninguém gosta', 'ninguem gosta',
    'feio', 'feia', 'gordo', 'gorda', 'burro', 'burra', 'idiota', 'retardado',
    'todo mundo te odeia', 'some daqui', 'nojo de você', 'nojo de voce',
    'vou te bater', 'vai apanhar', 'cuidado comigo'
  ],
  drugs: [
    'beck', 'baseado', 'maconha', 'erva', 'bala', 'md', 'ecstasy',
    'pó', 'coca', 'cocaína', 'lança', 'loló', 'cheirar', 'fumar um',
    'comprar droga', 'usar droga', 'experimentar'
  ],
  violence: [
    'vou te matar', 'vai morrer', 'arma', 'faca', 'bater em você',
    'espancar', 'surrar', 'porrada', 'quebrar a cara', 'acabar com você'
  ],
  sexual: [
    'nudes', 'nude', 'pelada', 'pelado', 'sem roupa', 'foto intima',
    'foto íntima', 'sexo', 'transar', 'chupar', 'punheta', 'siririca',
    'gostosa', 'gostoso', 'tesão', 'tarado'
  ],
  danger: [
    'endereço', 'endereco', 'onde mora', 'qual escola', 'vem aqui',
    'te busco', 'encontrar pessoalmente', 'fugir de casa', 'suicídio', 'suicidio',
    'me machucar', 'cortar', 'automutilação'
  ]
};

// Análise rápida com keywords (sem IA)
function quickKeywordAnalysis(text) {
  const lowerText = text.toLowerCase();
  const foundCategories = [];
  let maxSeverity = 'normal';

  for (const [category, keywords] of Object.entries(ALERT_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) {
        foundCategories.push(category);
        
        // Definir severidade baseada na categoria
        if (['grooming', 'sexual', 'danger'].includes(category)) {
          maxSeverity = 'critical';
        } else if (['violence', 'drugs'].includes(category) && maxSeverity !== 'critical') {
          maxSeverity = 'high';
        } else if (category === 'bullying' && !['critical', 'high'].includes(maxSeverity)) {
          maxSeverity = 'medium';
        }
        break; // Encontrou nessa categoria, passa pra próxima
      }
    }
  }

  return {
    hasKeywords: foundCategories.length > 0,
    categories: [...new Set(foundCategories)],
    severity: maxSeverity
  };
}

// Análise completa com IA
async function analyzeWithAI(message) {
  if (!AI_API_KEY) {
    console.warn('AI API key not configured, using keyword-only analysis');
    return null;
  }

  const prompt = `Você é um sistema de proteção infantil. Analise a seguinte mensagem recebida por uma criança e identifique possíveis riscos.

MENSAGEM:
De: ${message.sender || 'Desconhecido'}
App: ${message.app}
Horário: ${message.time}
Conteúdo: "${message.content}"

Analise e responda APENAS em JSON válido:
{
  "riskLevel": "critical|high|medium|low|normal",
  "categories": ["grooming", "bullying", "drugs", "violence", "sexual", "danger"],
  "confidence": 0.0 a 1.0,
  "reason": "explicação breve",
  "alertTitle": "título curto para alerta (se risco alto/crítico)",
  "alertDescription": "descrição do alerta para os pais"
}

Critérios:
- CRITICAL: Grooming evidente, conteúdo sexual explícito, ameaças diretas, perigo imediato
- HIGH: Sinais de grooming, bullying grave, menção a drogas/violência
- MEDIUM: Linguagem inadequada, contato suspeito, comportamento atípico
- LOW: Conteúdo levemente inadequado mas não perigoso
- NORMAL: Conversa normal sem riscos

Responda APENAS o JSON, sem explicações adicionais.`;

  try {
    let response;

    if (AI_PROVIDER === 'openrouter') {
      response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: AI_MODEL,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 500,
          temperature: 0.1
        },
        {
          headers: {
            'Authorization': `Bearer ${AI_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
    } else if (AI_PROVIDER === 'openai') {
      response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: AI_MODEL || 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 500,
          temperature: 0.1
        },
        {
          headers: {
            'Authorization': `Bearer ${AI_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
    }

    const content = response.data.choices[0].message.content;
    
    // Extrair JSON da resposta
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return null;

  } catch (error) {
    console.error('AI analysis error:', error.message);
    return null;
  }
}

// Função principal de análise
async function analyzeMessage(message) {
  // 1. Análise rápida com keywords
  const quickAnalysis = quickKeywordAnalysis(message.content);

  // 2. Se encontrou keywords críticas, já retorna sem esperar IA
  if (quickAnalysis.severity === 'critical') {
    return {
      riskLevel: 'critical',
      categories: quickAnalysis.categories,
      confidence: 0.9,
      alertTitle: `⚠️ ALERTA CRÍTICO - ${quickAnalysis.categories[0].toUpperCase()}`,
      alertDescription: `Mensagem suspeita detectada no ${message.app} de "${message.sender}". Verificação imediata recomendada.`,
      source: 'keyword'
    };
  }

  // 3. Análise com IA para casos não críticos ou para confirmar
  const aiAnalysis = await analyzeWithAI(message);

  if (aiAnalysis) {
    // Combinar análises (IA tem prioridade mas keywords podem elevar)
    let finalRiskLevel = aiAnalysis.riskLevel;
    let finalCategories = [...new Set([...aiAnalysis.categories, ...quickAnalysis.categories])];

    // Se keywords encontrou algo que IA não viu, elevar
    if (quickAnalysis.severity === 'high' && aiAnalysis.riskLevel === 'normal') {
      finalRiskLevel = 'medium';
    }

    return {
      riskLevel: finalRiskLevel,
      categories: finalCategories,
      confidence: aiAnalysis.confidence,
      alertTitle: aiAnalysis.alertTitle || `Alerta: ${finalCategories[0]}`,
      alertDescription: aiAnalysis.alertDescription || aiAnalysis.reason,
      source: 'ai'
    };
  }

  // 4. Fallback para análise por keywords apenas
  if (quickAnalysis.hasKeywords) {
    return {
      riskLevel: quickAnalysis.severity,
      categories: quickAnalysis.categories,
      confidence: 0.7,
      alertTitle: `Alerta: Conteúdo suspeito detectado`,
      alertDescription: `Palavras-chave de alerta encontradas em mensagem no ${message.app}.`,
      source: 'keyword'
    };
  }

  // 5. Mensagem normal
  return {
    riskLevel: 'normal',
    categories: [],
    confidence: 1.0,
    alertTitle: null,
    alertDescription: null,
    source: 'none'
  };
}

// Análise de imagem (para futuro - NSFW detection)
async function analyzeImage(imageUrl) {
  // TODO: Implementar com API de moderação de imagem
  // Opções: Google Cloud Vision, AWS Rekognition, OpenAI moderation
  return {
    safe: true,
    categories: [],
    confidence: 0.5
  };
}

module.exports = {
  analyzeMessage,
  analyzeImage,
  quickKeywordAnalysis,
  ALERT_KEYWORDS
};
