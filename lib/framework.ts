// lib/framework.ts
// THIS IS WHAT YOU SUBMIT WITHIN THE FIRST 40 MINUTES.
// Read Chat 1 and Chat 2 first, adjust categories/definitions to match what
// you actually observe, THEN lock this file and build against it.
// Do not let the model's output define your categories after the fact.

export interface AuditCategory {
  key: string;
  name: string;
  measures: string;
  whyItMatters: string;
}

export const AUDIT_FRAMEWORK: AuditCategory[] = [
  {
    key: "commitment_integrity",
    name: "Commitment Integrity",
    measures:
      "Promises, guarantees, or figures (fees, scholarships, deadlines, placement odds) stated early that are contradicted, walked back, or inconsistently repeated later in the same conversation.",
    whyItMatters:
      "Directly creates legal/refund exposure and is the single biggest driver of parent complaints and churn after enrollment.",
  },
  {
    key: "responsiveness",
    name: "Responsiveness & Follow-through",
    measures:
      "Questions raised by the parent/student that go unanswered, get deflected, or are addressed only after repeated asks; unexplained gaps in response time.",
    whyItMatters:
      "Unaddressed questions are the leading indicator of a family disengaging before enrollment or filing a complaint after.",
  },
  {
    key: "pressure_tactics",
    name: "Pressure & Urgency Tactics",
    measures:
      "Use of artificial scarcity, deadline compression, or repeated urgency framing that is disproportionate to the actual constraint (e.g. 'seats closing today' repeated across days).",
    whyItMatters:
      "Sits closest to reputational/regulatory risk — this is what 'predatory counselling' complaints are built from.",
  },
  {
    key: "tone_shift",
    name: "Tone Consistency",
    measures:
      "Detectable shift in warmth, patience, or formality across the conversation — e.g. accommodating in early messages, curt or dismissive once payment is discussed or hesitation appears.",
    whyItMatters:
      "Tone shift correlated with payment discussion is a proxy for counsellors treating the relationship as transactional rather than advisory, which is the opposite of Edoofa's stated brand.",
  },
  {
    key: "factual_accuracy",
    name: "Factual/Compliance Accuracy",
    measures:
      "Claims about program outcomes, costs, or process that are stated as fact but are unverifiable, vague, or contradict standard program terms.",
    whyItMatters:
      "False or unverifiable claims made in writing are the direct source of legal liability if a family later disputes what they were told.",
  },
  {
    key: "escalation_handling",
    name: "Objection/Escalation Handling",
    measures:
      "How hesitation, pushback, or explicit concerns from the parent/student are handled — acknowledged and addressed vs. steamrolled or repeated-pressure.",
    whyItMatters:
      "How objections are handled predicts both conversion quality and post-enrollment satisfaction; steamrolling hesitation produces enrollments that cancel later.",
  },
];

export function frameworkAsPromptBlock(): string {
  return AUDIT_FRAMEWORK.map(
    (c) =>
      `- ${c.key} ("${c.name}"): measures ${c.measures} Matters because: ${c.whyItMatters}`
  ).join("\n");
}
