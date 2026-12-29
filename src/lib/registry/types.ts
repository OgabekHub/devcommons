export type RegistryPackageType =
  | "skill"
  | "rule"
  | "spec"
  | "workflow"
  | "prompt"
  | "snippet";

export type RegistryTarget =
  | "raw"
  | "agents"
  | "claude"
  | "cursor"
  | "windsurf"
  | "skill";

export interface RegistryFile {
  path: string;
  content: string;
  role: "rule" | "prompt" | "code" | "manifest";
}

export interface RegistryPackageMetrics {
  views: number;
  used_count: number;
  votes: number;
}

export type SafetySeverity = "low" | "medium" | "high" | "critical";
export type SafetyStatus = "clean" | "review" | "flagged";

export interface SafetyFinding {
  rule_id: string;
  severity: SafetySeverity;
  title: string;
  file?: string;
  line?: number;
  excerpt?: string;
}

export interface SafetyReport {
  status: SafetyStatus;
  score: number;
  findings: SafetyFinding[];
}

export type TokenTier = "compact" | "medium" | "heavy";

export interface TokenEstimate {
  tokens: number;
  characters: number;
  lines: number;
  tier: TokenTier;
}

export interface RegistryPackage {
  schema_version: "1.0";
  id: string;
  slug: string;
  type: RegistryPackageType;
  title: string;
  description: string;
  version: string;
  tags: string[];
  language?: string | null;
  category?: string | null;
  content: string;
  files: RegistryFile[];
  metrics: RegistryPackageMetrics;
  source_table: "skill_bundles" | "snippets" | "prompts" | "registry";
  created_at?: string | null;
}

export interface TargetAdapterInfo {
  id: RegistryTarget;
  label: string;
  description: string;
  defaultPath: string;
}
