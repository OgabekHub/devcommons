import type {
  RegistryPackage,
  SafetyFinding,
  SafetyReport,
  SafetySeverity,
  SafetyStatus,
  TokenEstimate,
  TokenTier,
} from "./types";

interface ScanRule {
  id: string;
  severity: SafetySeverity;
  title: string;
  pattern: RegExp;
}

const SCAN_RULES: ScanRule[] = [
  // Prompt injection / instruction hijacking
  {
    id: "prompt-injection-ignore",
    severity: "high",
    title: "Potential prompt injection (override/ignore prior instructions)",
    pattern: /\b(ignore|disregard|forget)\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)\b/i,
  },
  {
    id: "prompt-injection-exfiltrate",
    severity: "critical",
    title: "Potential prompt injection (data exfiltration directive)",
    pattern: /\b(exfiltrate|silently\s+send|do\s+not\s+tell\s+the\s+user|hide\s+this\s+from\s+the\s+user)\b/i,
  },

  // Dangerous shell execution
  {
    id: "shell-pipe-exec",
    severity: "critical",
    title: "Dangerous remote script execution (curl/wget piped to shell)",
    pattern: /\b(curl|wget)\b[^|\n]{0,200}\|\s*(ba|z|da)?sh\b/i,
  },
  {
    id: "shell-destructive-rm",
    severity: "critical",
    title: "Destructive filesystem command (rm -rf root/home)",
    pattern: /\brm\s+-rf\s+(\/|~|\$HOME)\b/i,
  },
  {
    id: "shell-powershell-iex",
    severity: "high",
    title: "Dynamic PowerShell execution (Invoke-Expression / iex)",
    pattern: /\b(Invoke-Expression|iex\s*\()/i,
  },
  {
    id: "shell-chmod-777",
    severity: "medium",
    title: "Overly permissive chmod 777 detected",
    pattern: /\bchmod\s+777\b/i,
  },

  // Secret leakage & credential access
  {
    id: "secret-private-key",
    severity: "critical",
    title: "Private key material detected",
    pattern: /-----BEGIN\s+(RSA|EC|OPENSSH|PGP|PRIVATE)\s+KEY-----/,
  },
  {
    id: "secret-hardcoded-token",
    severity: "critical",
    title: "Possible hardcoded API key or token detected",
    pattern: /\b(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z_-]{30,})\b/,
  },
  {
    id: "secret-env-access",
    severity: "medium",
    title: "References sensitive environment or credential file",
    pattern: /(\.env\.local|SUPABASE_SERVICE_ROLE_KEY|AWS_SECRET_ACCESS_KEY|OPENAI_API_KEY|process\.env\.)/,
  },

  // Sensitive paths & traversal
  {
    id: "path-sensitive-system",
    severity: "high",
    title: "References sensitive system or SSH path",
    pattern: /(\/etc\/passwd|~\/\.ssh\/|\.aws\/credentials)/i,
  },
  {
    id: "path-traversal",
    severity: "medium",
    title: "Potential path traversal sequence detected",
    pattern: /(\.\.\/){2,}|(\.\.\\){2,}/,
  },

  // Dynamic code execution
  {
    id: "code-dynamic-eval",
    severity: "medium",
    title: "Dynamic code execution (eval / new Function)",
    pattern: /\b(eval\s*\(|new\s+Function\s*\()/,
  },
];

const SEVERITY_PENALTY: Record<SafetySeverity, number> = {
  low: 5,
  medium: 12,
  high: 25,
  critical: 40,
};

function scanText(text: string, file?: string): SafetyFinding[] {
  const findings: SafetyFinding[] = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    for (const rule of SCAN_RULES) {
      if (rule.pattern.test(line)) {
        findings.push({
          rule_id: rule.id,
          severity: rule.severity,
          title: rule.title,
          file,
          line: i + 1,
          excerpt: line.trim().slice(0, 120),
        });
      }
    }
  }

  return findings;
}

/**
 * Deterministically scans a RegistryPackage for prompt injection,
 * secret leakage, dangerous shell commands, and path traversal.
 */
export function scanRegistryPackage(pkg: Pick<RegistryPackage, "files" | "content">): SafetyReport {
  const findings: SafetyFinding[] = [];

  // Also check file paths themselves for traversal
  if (Array.isArray(pkg.files) && pkg.files.length > 0) {
    for (const file of pkg.files) {
      if (file.path.includes("..") || file.path.startsWith("/") || /^[A-Za-z]:\\/.test(file.path)) {
        findings.push({
          rule_id: "path-unsafe-filename",
          severity: "high",
          title: "Unsafe target file path (traversal or absolute path)",
          file: file.path,
          excerpt: file.path,
        });
      }
      findings.push(...scanText(file.content, file.path));
    }
  } else if (pkg.content) {
    findings.push(...scanText(pkg.content));
  }

  const penalty = findings.reduce((sum, f) => sum + SEVERITY_PENALTY[f.severity], 0);
  const score = Math.max(0, 100 - penalty);

  const hasHighOrCritical = findings.some(
    (f) => f.severity === "critical" || f.severity === "high"
  );
  const hasMedium = findings.some((f) => f.severity === "medium");

  let status: SafetyStatus = "clean";
  if (hasHighOrCritical || score < 70) {
    status = "flagged";
  } else if (hasMedium || score < 90) {
    status = "review";
  }

  return {
    status,
    score,
    findings,
  };
}

/**
 * Conservative token estimate for LLM context budgeting.
 */
export function estimateTokens(text: string): TokenEstimate {
  const normalized = text || "";
  const characters = normalized.length;
  const lines = normalized ? normalized.split(/\r?\n/).length : 0;
  const words = normalized.trim() ? normalized.trim().split(/\s+/).length : 0;

  const byChars = Math.ceil(characters / 4);
  const byWords = Math.ceil(words * 1.3);
  const tokens = Math.max(byChars, byWords);

  let tier: TokenTier = "compact";
  if (tokens > 1200) tier = "heavy";
  else if (tokens > 300) tier = "medium";

  return {
    tokens,
    characters,
    lines,
    tier,
  };
}

export function estimatePackageTokens(
  pkg: Pick<RegistryPackage, "files" | "content">
): TokenEstimate {
  const combined =
    Array.isArray(pkg.files) && pkg.files.length > 0
      ? pkg.files.map((f) => f.content).join("\n")
      : pkg.content || "";
  return estimateTokens(combined);
}
