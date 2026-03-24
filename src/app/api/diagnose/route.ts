import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { diagnosisInputSchema, claudeResponseSchema } from "@/lib/schema";
import { diagnose } from "@/lib/claude";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

function hashInput(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const ip = getClientIp(request);
    const { allowed, remaining, resetAt } = await checkRateLimit(ip);

    if (!allowed) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded. Maximum 5 diagnoses per minute.",
          resetAt: resetAt.toISOString(),
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.ceil((resetAt.getTime() - Date.now()) / 1000)
            ),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    // Parse and validate input
    const body = await request.json();
    const validation = diagnosisInputSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { input } = validation.data;

    // Call Claude for diagnosis
    const { parsed, raw } = await diagnose(input);

    // Validate Claude's response against our schema
    const outputValidation = claudeResponseSchema.safeParse(parsed);

    if (!outputValidation.success) {
      console.error("Claude response validation failed:", outputValidation.error);
      return NextResponse.json(
        { error: "Diagnosis produced an invalid response. Please try again." },
        { status: 502 }
      );
    }

    const result = outputValidation.data;

    // Handle non-agent-failure input
    if (!result.is_agent_failure) {
      return NextResponse.json(
        {
          is_agent_failure: false,
          message:
            "This doesn't appear to be an AI agent failure. This tool diagnoses issues with AI agents built using frameworks like LangChain, CrewAI, AutoGPT, or the OpenAI/Claude SDKs. Try pasting an error log, stack trace, or description of unexpected agent behavior.",
        },
        {
          headers: {
            "X-RateLimit-Remaining": String(remaining),
          },
        }
      );
    }

    // Store diagnosis (anonymized — hash the input, don't store it)
    await prisma.diagnosis.create({
      data: {
        inputHash: hashInput(input),
        inputLength: input.length,
        detectedFramework: result.detected_framework,
        failureStage: result.failure_stage,
        failureType: result.failure_type,
        severity: result.severity,
        rootCause: result.root_cause,
        fixSuggestions: JSON.stringify(result.fix_suggestions),
        relatedFailures: JSON.stringify(result.related_failures),
        confidence: result.confidence,
        rawResponse: raw,
      },
    });

    return NextResponse.json(
      { diagnosis: result },
      {
        headers: {
          "X-RateLimit-Remaining": String(remaining),
        },
      }
    );
  } catch (error) {
    console.error("Diagnosis error:", error);

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
