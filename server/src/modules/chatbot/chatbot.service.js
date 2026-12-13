const Groq = require('groq-sdk');
const chatbotRepository = require('./chatbot.repository');
const rideRepository = require('../rides/ride.repository');
const ApiError = require('../../utils/ApiError');
const { GROQ_MODEL } = require('../../config/env');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || 'dummy_key',
});

const tools = [
  {
    type: 'function',
    function: {
      name: 'search_open_rides',
      description: 'Search for available open campus rides based on origin and/or destination.',
      parameters: {
        type: 'object',
        properties: {
          origin: {
            type: 'string',
            description: 'The pickup/origin area (e.g. Johar Town, Model Town, Campus Gate). Optional.',
          },
          destination: {
            type: 'string',
            description: 'The target destination (e.g. UET Main Campus, DHA, Gulberg). Optional.',
          },
        },
      },
    },
  },
];

const SYSTEM_PROMPT = `You are the UniRideSync AI Assistant, a helpful campus ride coordinator for verified university students.
Strict Rules:
1. You are bilingual. Automatically detect the user's language and script (English, Urdu script, or Roman Urdu) and reply in the exact same language and script.
2. Only answer questions related to UniRideSync (finding rides, offering seats, university email verification, safety, ratings, or pickup coordination). Politely decline unrelated requests.
3. NEVER invent ride data. When asked about available rides, ALWAYS call 'search_open_rides'. If none match, tell the user clearly.
4. Keep answers concise, accurate, and friendly. Include rideId when suggesting a ride so the student can open it.`;

const parseToolArgs = (rawArgs) => {
  try {
    return rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return {};
  }
};

const handleMessage = async (userId, conversationId, userMessageText) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new ApiError(503, 'Chatbot AI service is not configured yet.');
  }

  await chatbotRepository.saveMessage({
    userId,
    conversationId,
    role: 'user',
    content: userMessageText,
  });

  const history = await chatbotRepository.getConversationHistory(userId, conversationId, 10);

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.map((m) => ({
      role: m.role,
      content: m.content || '',
      ...(m.toolCallId ? { tool_call_id: m.toolCallId } : {}),
      ...(m.name ? { name: m.name } : {}),
    })),
  ];

  const model = GROQ_MODEL || 'llama-3.3-70b-versatile';
  let response;
  try {
    response = await groq.chat.completions.create({
      model,
      messages,
      tools,
      tool_choice: 'auto',
    });
  } catch (err) {
    console.error('[Chatbot] Groq API error:', err.message);
    throw new ApiError(502, 'Failed to communicate with AI provider');
  }

  const responseMessage = response.choices[0].message;

  if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
    messages.push(responseMessage);

    for (const toolCall of responseMessage.tool_calls) {
      if (toolCall.function.name === 'search_open_rides') {
        const args = parseToolArgs(toolCall.function.arguments);
        const filters = { status: { $in: ['open'] } };
        if (args.origin) filters.origin = args.origin;
        if (args.destination) filters.destination = args.destination;

        const results = await rideRepository.listRides(filters, 1, 5);
        const compactResults = results.rides.map((r) => ({
          rideId: r._id,
          origin: r.origin,
          destination: r.destination,
          departureTime: r.departureTime,
          costShare: r.costShare ?? 0,
          seatsLeft: r.availableSeats,
          ridePreference: r.ridePreference || 'any',
          driverName: r.driver ? r.driver.name : 'Student Driver',
          driverRating: r.driver ? r.driver.averageRating : 0,
        }));

        const toolResultContent =
          compactResults.length > 0
            ? JSON.stringify(compactResults)
            : 'No open rides found matching the criteria.';

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          name: toolCall.function.name,
          content: toolResultContent,
        });
      }
    }

    try {
      const finalResponse = await groq.chat.completions.create({
        model,
        messages,
      });

      const finalContent = finalResponse.choices[0].message.content;
      await chatbotRepository.saveMessage({
        userId,
        conversationId,
        role: 'assistant',
        content: finalContent,
      });

      return { reply: finalContent };
    } catch (err) {
      console.error('[Chatbot] Groq final generation error:', err.message);
      throw new ApiError(502, 'Failed to generate final AI response');
    }
  }

  const content = responseMessage.content;
  await chatbotRepository.saveMessage({
    userId,
    conversationId,
    role: 'assistant',
    content,
  });

  return { reply: content };
};

const getHistory = async (userId, conversationId) => {
  const messages = await chatbotRepository.getConversationHistory(userId, conversationId, 30);
  return messages.filter((m) => m.role === 'user' || m.role === 'assistant');
};

const clearHistory = async (userId, conversationId) => {
  await chatbotRepository.clearConversationHistory(userId, conversationId);
  return { message: 'Chat history cleared.' };
};

module.exports = {
  handleMessage,
  getHistory,
  clearHistory,
};
