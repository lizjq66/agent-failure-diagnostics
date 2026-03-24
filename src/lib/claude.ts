import OpenAI from "openai";
import { FAILURE_STAGES, SEVERITY_LEVELS } from "./taxonomy";

const client = new OpenAI();

function buildTaxonomyReference(): string {
  const stages = Object.entries(FAILURE_STAGES)
    .map(([key, stage]) => {
      const types = Object.entries(stage.types)
        .map(([typeKey, desc]) => `    - ${typeKey}: ${desc}`)
        .join("\n");
      return `  ${key} (${stage.label}): ${stage.description}\n${types}`;
    })
    .join("\n\n");

  const severities = Object.entries(SEVERITY_LEVELS)
    .map(([key, desc]) => `  - ${key}: ${desc}`)
    .join("\n");

  return `${stages}\n\nSeverity levels:\n${severities}`;
}

const SYSTEM_PROMPT = `You are an expert diagnostic system for AI agent failures. You analyze error reports, logs, and behavior descriptions from AI agent developers and produce structured diagnoses.

You classify failures using this taxonomy:

${buildTaxonomyReference()}

## Your task

Given a user's description of an agent failure (error messages, logs, behavior descriptions, or screenshots), produce a structured JSON diagnosis.

## Rules

1. FIRST, determine if the input is actually about an AI agent failure. If it is NOT (e.g., general programming questions, non-agent bugs, random text, off-topic requests), respond with: { "is_agent_failure": false }
2. If it IS an agent failure, set "is_agent_failure": true and fill in all other fields.
3. Write a "title" — a concise, human-readable summary of the diagnosis (max 80 chars). Example: "Tool Call Infinite Retry on Timeout Error". Make it descriptive and specific, not just the taxonomy label.
4. Choose exactly ONE failure_stage and ONE failure_type from the taxonomy above. The failure_type MUST belong to the chosen failure_stage.
5. Assign a severity: recoverable, degraded, or catastrophic.
6. Write a root_cause analysis that explains WHY this happened — not just what happened. Be specific to the user's situation.
7. Provide 3-5 fix_suggestions that are ACTIONABLE and SPECIFIC. Not "check your code" but "add output validation after the tool call with a schema like: { expected_keys: [...] }". Include code snippets where helpful.
8. List 1-5 related_failures (failure_type keys from the taxonomy) that often co-occur with or lead to this failure.
9. Set confidence between 0.0 and 1.0. Lower confidence if the input is vague or could map to multiple failure types.
10. Set detected_framework to the framework name if you can identify it (e.g., "LangChain", "CrewAI", "AutoGPT", "OpenAI Agents SDK", "Claude tools"), or null if unclear.

## Output format

Respond with ONLY a JSON object, no markdown fences, no explanation.

If NOT an agent failure:
{ "is_agent_failure": false }

If it IS an agent failure:
{
  "is_agent_failure": true,
  "title": "Human-Readable Diagnosis Summary (max 80 chars)",
  "failure_stage": "...",
  "failure_type": "...",
  "severity": "...",
  "root_cause": "...",
  "fix_suggestions": ["...", "...", "..."],
  "related_failures": ["...", "..."],
  "confidence": 0.0,
  "detected_framework": "..." or null
}`;

export async function diagnose(input: string): Promise<{
  parsed: Record<string, unknown>;
  raw: string;
}> {
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Diagnose this agent failure:\n\n${input}` },
    ],
  });

  const raw = response.choices[0].message.content ?? "{}";
  const parsed = JSON.parse(raw);
  return { parsed, raw };
}
