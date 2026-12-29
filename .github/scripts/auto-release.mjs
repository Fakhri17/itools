import { execFileSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";

const INITIAL_VERSION = "v1.0.0";
const SEMVER_TAG_RE = /^v(\d+)\.(\d+)\.(\d+)$/;
const CONVENTIONAL_RE = /^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/;
const BREAKING_BODY_RE = /^BREAKING[ -]CHANGE:\s*(.+)$/m;
const RECORD_SEP = "\x1e";
const FIELD_SEP = "\x1f";

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function parseSemverTag(tag) {
  const match = SEMVER_TAG_RE.exec(tag);
  if (!match) return null;
  return {
    tag,
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function getLatestSemverTag() {
  const output = git(["tag", "--merged", "HEAD", "--list", "v*", "--sort=-v:refname"]);
  if (!output) return null;

  for (const line of output.split(/\r?\n/)) {
    const parsed = parseSemverTag(line.trim());
    if (parsed) return parsed;
  }
  return null;
}

function getCommits(previousTag) {
  const range = previousTag ? `${previousTag}..HEAD` : "HEAD";
  const format = `%H${FIELD_SEP}%h${FIELD_SEP}%s${FIELD_SEP}%b${RECORD_SEP}`;
  const raw = git(["log", "--no-merges", range, `--format=${format}`]);
  if (!raw) return [];

  return raw
    .split(RECORD_SEP)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [hash = "", shortHash = "", subject = "", body = ""] = entry.split(FIELD_SEP);
      return parseCommit({ hash, shortHash, subject: subject.trim(), body: body.trim() });
    });
}

function parseCommit({ hash, shortHash, subject, body }) {
  const match = CONVENTIONAL_RE.exec(subject);
  const breakingBodyMatch = BREAKING_BODY_RE.exec(body);
  const type = match ? match[1].toLowerCase() : "other";
  const scope = match?.[2]?.trim() || null;
  const breaking = Boolean(match?.[3]) || Boolean(breakingBodyMatch);
  const description = match ? match[4].trim() : subject;

  return {
    hash,
    shortHash,
    type,
    scope,
    breaking,
    breakingNote: breakingBodyMatch?.[1]?.trim() || null,
    description,
  };
}

function detectBumpLevel(commits) {
  let level = null;

  for (const commit of commits) {
    if (commit.breaking) return "major";
    if (commit.type === "feat") {
      level = "minor";
    } else if ((commit.type === "fix" || commit.type === "perf") && level === null) {
      level = "patch";
    }
  }

  return level;
}

function computeNextTag(previous, bumpLevel) {
  if (!previous) return INITIAL_VERSION;

  if (bumpLevel === "major") return `v${previous.major + 1}.0.0`;
  if (bumpLevel === "minor") return `v${previous.major}.${previous.minor + 1}.0`;
  return `v${previous.major}.${previous.minor}.${previous.patch + 1}`;
}

function formatBullet(commit) {
  const prefix = commit.scope ? `**${commit.scope}:** ` : "";
  return `- ${prefix}${commit.description} (${commit.shortHash})`;
}

function buildReleaseNotes({ commits, previousTag, nextTag, repository }) {
  const breaking = commits.filter((c) => c.breaking);
  const features = commits.filter((c) => c.type === "feat");
  const fixes = commits.filter((c) => c.type === "fix" || c.type === "perf");
  const others = commits.filter(
    (c) => !c.breaking && c.type !== "feat" && c.type !== "fix" && c.type !== "perf" && c.type !== "ci" && c.type !== "chore",
  );

  const sections = [];

  if (breaking.length > 0) {
    const lines = breaking.map((c) =>
      c.breakingNote ? `- ${c.breakingNote} (${c.shortHash})` : formatBullet(c),
    );
    sections.push(`### Breaking Changes\n\n${lines.join("\n")}`);
  }

  if (features.length > 0) {
    sections.push(`### Features\n\n${features.map(formatBullet).join("\n")}`);
  }

  if (fixes.length > 0) {
    sections.push(`### Bug Fixes\n\n${fixes.map(formatBullet).join("\n")}`);
  }

  if (others.length > 0) {
    sections.push(`### Other Changes\n\n${others.map(formatBullet).join("\n")}`);
  }

  if (previousTag && repository) {
    sections.push(`**Full Changelog**: https://github.com/${repository}/compare/${previousTag}...${nextTag}`);
  }

  return `${sections.join("\n\n")}\n`;
}

function writeGithubOutput(values) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) return;

  const lines = Object.entries(values).map(([key, value]) => `${key}=${value}`);
  appendFileSync(outputPath, `${lines.join("\n")}\n`, "utf8");
}

function parseArgs(argv) {
  let dryRun = false;
  let notesFile = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--notes-file" && argv[i + 1]) {
      notesFile = argv[i + 1];
      i += 1;
    }
  }

  return { dryRun, notesFile };
}

function main() {
  const { dryRun, notesFile } = parseArgs(process.argv.slice(2));
  const previous = getLatestSemverTag();
  const commits = getCommits(previous?.tag ?? null);
  const bumpLevel = detectBumpLevel(commits);

  if (!bumpLevel) {
    console.log("No releasable commits (feat, fix, perf, or breaking change) found since last tag.");
    writeGithubOutput({ should_release: "false" });
    return;
  }

  const nextTag = computeNextTag(previous, bumpLevel);
  const notes = buildReleaseNotes({
    commits,
    previousTag: previous?.tag ?? null,
    nextTag,
    repository: process.env.GITHUB_REPOSITORY ?? "",
  });

  if (notesFile && !dryRun) {
    writeFileSync(notesFile, notes, "utf8");
  }

  writeGithubOutput({
    should_release: "true",
    tag: nextTag,
    previous_tag: previous?.tag ?? "",
    bump: bumpLevel,
  });

  console.log(`Next release: ${nextTag} (${bumpLevel} bump from ${previous?.tag ?? "none"})`);
  if (dryRun) {
    console.log("\n--- Release Notes Preview ---\n");
    console.log(notes);
  }
}

main();
