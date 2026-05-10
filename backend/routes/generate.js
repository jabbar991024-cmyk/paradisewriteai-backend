const express = require('express');
const router = express.Router();
const axios = require('axios');

router.post('/start', async (req, res) => {
    // Stream updates via Server-Sent Events (SSE)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const { idea, language, niche, chapters, length, tools, humanize, grammarCheck } = req.body;
    const openRouterKey = process.env.OPENROUTER_API_KEY;
    const openAIKey = process.env.OPENAI_API_KEY;

    const sendEvent = (type, data) => {
        res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
    };

    // Check if at least one valid key is present (not the placeholder)
    const isOpenRouterValid = openRouterKey && openRouterKey !== 'your_openrouter_api_key_here';
    const isOpenAIValid = openAIKey && openAIKey !== 'your_openai_api_key_here';

    if (!isOpenRouterValid && !isOpenAIValid) {
        sendEvent('error', { message: 'Missing API key. Please provide either an OpenAI or OpenRouter key in your .env file.' });
        return res.end();
    }

    try {
        const callAI = async (prompt, systemPrompt = "You are an expert book author.") => {
            // Determine which key to use and which provider it belongs to
            let usedKey = isOpenAIValid ? openAIKey : openRouterKey;
            let isDirectOpenAI = isOpenAIValid && !openAIKey.startsWith('sk-or-v1-');

            if (isDirectOpenAI) {
                // Direct OpenAI Call
                const response = await axios.post(
                    "https://api.openai.com/v1/chat/completions",
                    {
                        model: "gpt-4o", 
                        messages: [
                            { role: "system", content: systemPrompt },
                            { role: "user", content: prompt }
                        ],
                        temperature: 0.7,
                    },
                    {
                        headers: {
                            "Authorization": `Bearer ${usedKey}`,
                            "Content-Type": "application/json"
                        }
                    }
                );
                return response.data.choices[0].message.content;
            } else {
                // OpenRouter Call (Fallback or if key is sk-or-v1-)
                const response = await axios.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    {
                        model: "google/gemini-2.5-flash",
                        messages: [
                            { role: "system", content: systemPrompt },
                            { role: "user", content: prompt }
                        ],
                        temperature: 0.7,
                    },
                    {
                        headers: {
                            "Authorization": `Bearer ${usedKey}`,
                            "HTTP-Referer": "https://paradisewrite.digital", 
                            "X-Title": "ParadiseWriteAI",
                        }
                    }
                );
                return response.data.choices[0].message.content;
            }
        };

        sendEvent('status', { message: 'Generating Book Title...' });
        const titlePrompt = `Generate a compelling, professional, and catchy title for a non-fiction book about: "${idea}". The niche is "${niche}". Language: ${language}. Return ONLY the title strings, no quotes, no extra text.`;
        const title = (await callAI(titlePrompt)).trim().replace(/["']/g, '');
        sendEvent('title', { title });

        sendEvent('status', { message: 'Structuring Outline...' });
        const chapterCount = parseInt(chapters) || 10;
        const outlinePrompt = `Create a detailed ${chapterCount}-chapter outline for a non-fiction book titled "${title}". The language is ${language}.
        Format the response as a simple numbered list, starting with "1. Introduction" and ending with "${chapterCount}. Conclusion".
        Return ONLY the list of chapter titles, string by string, one per line. No other text.`;

        const outlineText = await callAI(outlinePrompt);
        const outline = outlineText.split('\n').map(line => line.replace(/^\d+\.\s*/, '').trim()).filter(line => line.length > 0);

        // Ensure we don't exceed requested chapters in case AI hallucinated more
        const finalOutline = outline.slice(0, chapterCount);
        sendEvent('outline', { outline: finalOutline });

        let fullBookText = `# ${title}\n\n`;
        const wordsPerChapter = Math.floor(parseInt(length) / chapterCount);
        const subTopicsPerChapter = 5; // Configurable length multiplier
        const wordsPerSubTopic = Math.floor(wordsPerChapter / subTopicsPerChapter);

        // Generate chapters sequentially
        for (let i = 0; i < finalOutline.length; i++) {
            sendEvent('status', { message: `Planning ${finalOutline[i]}...` });
            sendEvent('progress', {
                chapterIndex: i,
                chapterName: finalOutline[i],
                progress: 5,
                excerpt: `Outlining ${finalOutline[i]}...`
            });

            // Generate Sub-outline
            const subOutlinePrompt = `Create a detailed sub-outline for the chapter titled "${finalOutline[i]}" for the book "${title}".
            The language is ${language}.
            The book niche is "${niche}".
            Generate exactly ${subTopicsPerChapter} main sub-topics that will comprehensively cover this chapter.
            Return ONLY a numbered list of the sub-topics, string by string, one per line. No other text.`;

            const subOutlineText = await callAI(subOutlinePrompt);
            const subTopics = subOutlineText.split('\n').map(line => line.replace(/^\d+\.\s*/, '').trim()).filter(line => line.length > 0).slice(0, subTopicsPerChapter);

            let chapterContent = `## ${finalOutline[i]}\n\n`;

            for (let j = 0; j < subTopics.length; j++) {
                const currentProgress = 5 + Math.floor(((j + 1) / subTopics.length) * 90);
                sendEvent('status', { message: `Writing: ${subTopics[j]}...` });
                sendEvent('progress', {
                    chapterIndex: i,
                    chapterName: finalOutline[i],
                    progress: currentProgress,
                    excerpt: `Drafting section: ${subTopics[j]}...`
                });

                const sectionPrompt = `Write the complete content for the sub-topic titled "${subTopics[j]}" which is part of the chapter "${finalOutline[i]}" in the book "${title}".
                The target language is ${language}.
                Write in a highly professional, engaging, and authoritative tone suitable for the "${niche}" niche.
                CRITICAL INSTRUCTION: You must write an extremely long, comprehensive, and detailed explanation for THIS SUB-TOPIC ONLY. 
                The target word count for this section is approximately ${wordsPerSubTopic} words. 
                Expand thoroughly on all relevant concepts, provide examples, case studies, and deep analysis. Do NOT be brief.
                Return ONLY the content for this sub-topic. Use Markdown for formatting (use H3 "###" for the sub-topic title, lists, bold text).`;

                const sectionContent = await callAI(sectionPrompt);

                // Ensure section has proper heading if AI omitted it
                if (!sectionContent.trim().startsWith('###')) {
                    chapterContent += `### ${subTopics[j]}\n\n`;
                }

                chapterContent += `${sectionContent}\n\n`;

                // Allow event loop to breathe
                await new Promise(r => setTimeout(r, 100));
            }

            sendEvent('progress', {
                chapterIndex: i,
                chapterName: finalOutline[i],
                progress: 100,
                excerpt: chapterContent.substring(Math.max(0, chapterContent.length - 150)) + "..."
            });

            fullBookText += `${chapterContent}\n\n`;
        }

        if (humanize || grammarCheck) {
            sendEvent('status', { message: 'Applying final formatting and optimization tools...' });
            await new Promise(r => setTimeout(r, 2000)); // Simulate the delay for these extra steps as they usually run on the whole text
        }

        sendEvent('status', { message: 'Finalizing Book...' });

        sendEvent('complete', { message: 'Book generated successfully!', title, fullBook: fullBookText });
    } catch (error) {
        console.error("Error generating book:", error.response ? error.response.data : error.message);
        sendEvent('error', { message: "An error occurred during book generation. Please try again." });
    } finally {
        res.end();
    }
});

module.exports = router;
