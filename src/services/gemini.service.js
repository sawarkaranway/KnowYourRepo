/**
 * Service to call Google Gemini API directly using native fetch.
 */

async function callGemini(contents, systemInstructionText, apiKey) {
  if (!apiKey) {
    throw new Error('Gemini API key is not provided.')
  }

  const model = 'gemini-2.5-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

  const requestBody = {
    contents,
    generationConfig: {
      temperature: 0.3,
      topP: 0.95
    }
  }

  if (systemInstructionText) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstructionText }]
    }
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      const errorMessage = errorData.error?.message || `HTTP error! Status: ${res.status}`
      throw new Error(errorMessage)
    }

    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!text) {
      throw new Error('Received an empty response from Gemini API.')
    }

    return text
  } catch (err) {
    throw new Error(`Gemini API error: ${err.message}`)
  }
}

module.exports = {
  callGemini
}
