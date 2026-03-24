export const FAILURE_STAGES = {
  planning: {
    label: "Planning",
    description: "Agent misunderstands or misframes the task before execution begins",
    types: {
      goal_misinterpretation: "Interprets user intent incorrectly",
      plan_hallucination: "Creates plan involving non-existent tools or impossible steps",
      scope_creep: "Gradually drifts from original task objective",
      decomposition_error: "Breaks task down too granularly or not enough",
      dependency_blindness: "Fails to recognize task dependencies or ordering",
    },
  },
  tool_use: {
    label: "Tool Use",
    description: "Agent knows what to do but fails at tool invocation or result interpretation",
    types: {
      wrong_tool_selection: "Picks the wrong tool for the task",
      malformed_call: "Tool call has wrong parameters, types, or format",
      output_misinterpretation: "Misreads or ignores tool output",
      error_handling_failure: "Tool returns error but agent doesn't handle it",
      permission_auth_failure: "Lacks permissions or authentication",
      tool_misuse: "Uses tool in unintended or dangerous way",
    },
  },
  execution: {
    label: "Execution",
    description: "Failures during active execution of the plan",
    types: {
      infinite_loop: "Stuck repeating the same action",
      context_overflow: "Exceeded context window, lost critical info",
      state_corruption: "Internal state became inconsistent or lost",
      resource_exhaustion: "Exceeded token, time, or cost limits",
      cascading_error: "Small error propagated and amplified",
      concurrency_conflict: "Multi-agent execution caused conflicts",
    },
  },
  reflection: {
    label: "Reflection & Recovery",
    description: "Agent detects (or fails to detect) errors but cannot recover",
    types: {
      false_negative: "Failed to detect an error that occurred",
      false_positive: "Thinks something is wrong when it isn't",
      retry_without_change: "Retries same failing approach without modification",
      overcorrection: "Overreacted to feedback, introduced new problems",
      stuck_in_reflection: "Reflecting endlessly without acting",
    },
  },
  output: {
    label: "Output",
    description: "Final deliverable has quality or safety issues",
    types: {
      format_violation: "Output doesn't match requested format",
      hallucinated_content: "Contains fabricated information",
      incomplete_delivery: "Missing critical components",
      unsafe_output: "Contains harmful or dangerous content",
      quality_degradation: "Technically correct but below expected quality",
    },
  },
} as const;

export const SEVERITY_LEVELS = {
  recoverable: "Agent or user can fix without restarting",
  degraded: "Task completes but with reduced quality",
  catastrophic: "Task fails completely or causes harm",
} as const;

export type FailureStage = keyof typeof FAILURE_STAGES;
export type Severity = keyof typeof SEVERITY_LEVELS;

// Union of all failure type keys across all stages
export type FailureType = {
  [S in FailureStage]: keyof (typeof FAILURE_STAGES)[S]["types"];
}[FailureStage];
