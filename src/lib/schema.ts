import { z } from "zod";

export const diagnosisInputSchema = z.object({
  input: z
    .string()
    .min(10, "Please provide at least 10 characters describing the failure")
    .max(50000, "Input too long — please limit to 50,000 characters"),
});

// Claude returns this when the input isn't about an agent failure
export const notAgentFailureSchema = z.object({
  is_agent_failure: z.literal(false),
});

// Claude returns this for actual agent failure diagnoses
export const diagnosisOutputSchema = z.object({
  is_agent_failure: z.literal(true),
  title: z.string().max(80),
  failure_stage: z.enum([
    "planning",
    "tool_use",
    "execution",
    "reflection",
    "output",
  ]),
  failure_type: z.string(),
  severity: z.enum(["recoverable", "degraded", "catastrophic"]),
  root_cause: z.string(),
  fix_suggestions: z.array(z.string()).min(3).max(5),
  related_failures: z.array(z.string()).min(1).max(5),
  confidence: z.number().min(0).max(1),
  detected_framework: z.string().nullable(),
});

export const claudeResponseSchema = z.discriminatedUnion("is_agent_failure", [
  notAgentFailureSchema,
  diagnosisOutputSchema,
]);

export type DiagnosisInput = z.infer<typeof diagnosisInputSchema>;
export type DiagnosisOutput = z.infer<typeof diagnosisOutputSchema>;
