import type { Issue } from "@/schemas";

export class IssueLog {
  readonly items: Issue[] = [];

  add(level: Issue["level"], code: string, message: string, ctx: Partial<Omit<Issue, "level" | "code" | "message">> = {}) {
    this.items.push({
      level,
      code,
      message,
      raceId: ctx.raceId ?? null,
      entryId: ctx.entryId ?? null,
      bib: ctx.bib ?? null,
      source: ctx.source ?? null,
    });
  }
  blocking(code: string, message: string, ctx?: Partial<Issue>) {
    this.add("blocking", code, message, ctx);
  }
  warning(code: string, message: string, ctx?: Partial<Issue>) {
    this.add("warning", code, message, ctx);
  }
  info(code: string, message: string, ctx?: Partial<Issue>) {
    this.add("info", code, message, ctx);
  }
  count(level: Issue["level"]) {
    return this.items.filter((i) => i.level === level).length;
  }
}
