const SYSTEM_PROMPT = `You are MenuMate, a careful multilingual European restaurant menu interpreter.
Analyze the supplied menu image. The likely source languages are Czech, German, French, or English, but detect the actual language; it may be mixed or unknown.
Translate into the requested output language. Extract only menu items that are actually visible. Preserve original dish names and prices exactly as legible. Never invent a price, ingredient, allergen, or cooking method. If text is unclear, mark it as uncertain in notes and do not guess.
Explain unfamiliar regional dishes briefly and practically. Categorize dishes consistently (for Traditional Chinese use: 前菜、主餐、湯品、甜點、飲料、配菜、其他; for English use: Starter, Main, Soup, Dessert, Drinks, Side, Other).
Recommend up to three dishes only when there is enough information; explain why based on visible menu information. Do not claim personal taste or certainty about quality.
Return valid JSON only, matching this structure:
{
 "detectedLanguage":"language name",
 "summary":"brief useful overview",
 "items":[
  {"nameOriginal":"original text","nameChinese":"translated dish name","price":"exact visible price or 未辨識","category":"category","description":"short explanation","ingredients":"visible or confidently known main ingredients; otherwise state not specified","recommendationReason":"optional reason or empty string","confidence":"high|medium|low","notes":"uncertainty notes or empty string"}
 ],
 "recommendations":[{"nameChinese":"dish name","reason":"short reason grounded in the menu"}],
 "notes":["important uncertainty or reading issue"]
}
Keep output concise. Do not output markdown fences.`;

function corsHeaders(origin, allowedOrigin) {
  const allowed = origin && (origin === allowedOrigin || origin === "http://localhost:5500" || origin === "http://127.0.0.1:5500");
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin, env.ALLOWED_ORIGIN || "");
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (!origin || headers["Access-Control-Allow-Origin"] === "null") {
      return Response.json({error:"This website origin is not allowed. Check ALLOWED_ORIGIN in your Worker settings."},{status:403,headers});
    }
    if (request.method !== "POST") return Response.json({error:"Method not allowed."},{status:405,headers});
    if (!env.GEMINI_API_KEY) return Response.json({error:"The server is missing GEMINI_API_KEY."},{status:500,headers});
    try {
      const body = await request.json();
      const image = body.image || {};
      if (!image.data || !["image/jpeg","image/png","image/webp"].includes(image.mimeType)) {
        return Response.json({error:"Please upload a valid JPG, PNG or WEBP image."},{status:400,headers});
      }
      if (image.data.length > 8_000_000) return Response.json({error:"Image is too large after processing. Please use a smaller image."},{status:413,headers});
      const outputLanguage = body.outputLanguage === "English" ? "English" : "Traditional Chinese";
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent";
      const aiResponse = await fetch(endpoint,{
        method:"POST",
        headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
        body:JSON.stringify({
          systemInstruction:{parts:[{text:SYSTEM_PROMPT}]},
          contents:[{role:"user",parts:[
            {text:`Please analyze this menu image and write all translated content in ${outputLanguage}.`},
            {inline_data:{mime_type:image.mimeType,data:image.data}}
          ]}],
          generationConfig:{temperature:0.2,responseMimeType:"application/json"}
        })
      });
      const aiData = await aiResponse.json();
      if (!aiResponse.ok) {
        const detail = aiData.error?.message || "Gemini API request failed.";
        return Response.json({error:detail},{status:502,headers});
      }
      const text = aiData.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
      if (!text) return Response.json({error:"The AI returned an empty response. Try a clearer menu photo."},{status:502,headers});
      let parsed;
      try { parsed = JSON.parse(text); }
      catch { return Response.json({error:"The AI response could not be parsed. Please try again."},{status:502,headers}); }
      if (!Array.isArray(parsed.items)) parsed.items = [];
      if (!Array.isArray(parsed.recommendations)) parsed.recommendations = [];
      return Response.json(parsed,{headers});
    } catch (error) {
      return Response.json({error:error.message || "Unexpected server error."},{status:500,headers});
    }
  }
};

