import { readFileSync, writeFileSync } from "node:fs";

const ENDPOINT = "https://sarthak-portfolio-website-nine.vercel.app/api/cp-stats";
const README_PATH = "README.md";

const SUMMARY_START = "<!-- CP-SUMMARY:START -->";
const SUMMARY_END = "<!-- CP-SUMMARY:END -->";
const TABLE_START = "<!-- CP-TABLE:START -->";
const TABLE_END = "<!-- CP-TABLE:END -->";

function replaceSection(content, startMarker, endMarker, replacement) {
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing or invalid markers: ${startMarker} / ${endMarker}`);
  }
  const before = content.slice(0, startIdx + startMarker.length);
  const after = content.slice(endIdx);
  return `${before}\n${replacement}\n${after}`;
}

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function buildSummaryBlock(totalSolved, totalContests) {
  return `<p>
  <img src="https://img.shields.io/badge/TOTAL_SOLVED-${totalSolved}-0284c7?style=flat-square&labelColor=0f172a" alt="Total Solved: ${totalSolved}" />
  <img src="https://img.shields.io/badge/CONTESTS_ATTENDED-${totalContests}-0284c7?style=flat-square&labelColor=0f172a" alt="Contests: ${totalContests}" />
</p>`;
}

function buildTableBlock(platforms) {
  const lc = platforms.leetcode;
  const cf = platforms.codeforces;
  const cc = platforms.codechef;
  const gfg = platforms.gfg;

  const lcRating = lc?.contestRating != null ? `\`${lc.contestRating}\`` : "—";
  const lcSolved = lc?.totalSolved != null ? `**${lc.totalSolved}**` : "—";
  const lcContests = lc?.contestsAttended != null ? `${lc.contestsAttended}` : "—";
  const lcLink = lc?.profileUrl && lc?.username ? `[${lc.username} ↗](${lc.profileUrl})` : "—";

  const cfRating =
    cf?.currentRank && cf?.currentRating != null
      ? `\`${capitalize(cf.currentRank)} · ${cf.currentRating}\`${cf.maxRating != null ? ` *(max ${cf.maxRating})*` : ""}`
      : cf?.currentRating != null
        ? `\`${cf.currentRating}\``
        : "—";
  const cfSolved = cf?.totalSolved != null ? `**${cf.totalSolved}**` : "—";
  const cfContests = cf?.contestsAttended != null ? `${cf.contestsAttended}` : "—";
  const cfLink = cf?.profileUrl && cf?.username ? `[${cf.username} ↗](${cf.profileUrl})` : "—";

  const ccRating =
    cc?.stars && cc?.currentRating != null
      ? `\`${cc.stars} · ${cc.currentRating}\`${cc.highestRating != null ? ` *(max ${cc.highestRating})*` : ""}`
      : cc?.currentRating != null
        ? `\`${cc.currentRating}\``
        : "—";
  const ccSolved = cc?.totalSolved != null ? `**${cc.totalSolved}**` : "—";
  const ccContests = cc?.contestsAttended != null ? `${cc.contestsAttended}` : "—";
  const ccLink = cc?.profileUrl && cc?.username ? `[${cc.username} ↗](${cc.profileUrl})` : "—";

  const gfgSolved = gfg?.totalSolved != null ? `**${gfg.totalSolved}**` : "—";
  const gfgLink = gfg?.profileUrl && gfg?.username ? `[${gfg.username} ↗](${gfg.profileUrl})` : "—";

  return `| Platform | Rating / Rank | Solved | Contests | Profile |
|:--|:--:|:--:|:--:|:--:|
| **LeetCode** | ${lcRating} | ${lcSolved} | ${lcContests} | ${lcLink} |
| **Codeforces** | ${cfRating} | ${cfSolved} | ${cfContests} | ${cfLink} |
| **CodeChef** | ${ccRating} | ${ccSolved} | ${ccContests} | ${ccLink} |
| **GeeksforGeeks** | — | ${gfgSolved} | — | ${gfgLink} |`;
}

async function main() {
  const res = await fetch(ENDPOINT, {
    headers: { "User-Agent": "Sarthak-SethiNsd-README-Updater" },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch ${ENDPOINT}: HTTP ${res.status}`);
  }

  const data = await res.json();
  const platforms = data?.platforms;
  const summary = data?.summary;

  if (!platforms || !summary) {
    throw new Error("Invalid payload structure: missing platforms or summary");
  }

  const required = ["leetcode", "codeforces", "codechef", "gfg"];
  const missing = required.filter((key) => !platforms[key] || typeof platforms[key].totalSolved !== "number");
  if (missing.length > 0) {
    console.log(`Skipping update — incomplete data for: ${missing.join(", ")}`);
    return;
  }

  const totalSolved = Number(summary.totalSolved);
  const totalContests = Number(summary.totalContests);
  if (!Number.isFinite(totalSolved) || !Number.isFinite(totalContests)) {
    throw new Error("Invalid summary totals");
  }

  const original = readFileSync(README_PATH, "utf8");
  let updated = replaceSection(original, SUMMARY_START, SUMMARY_END, buildSummaryBlock(totalSolved, totalContests));
  updated = replaceSection(updated, TABLE_START, TABLE_END, buildTableBlock(platforms));

  if (updated === original) {
    console.log("No changes detected in CP stats.");
    return;
  }

  writeFileSync(README_PATH, updated, "utf8");
  console.log(`Updated ${README_PATH} (totalSolved=${totalSolved}, totalContests=${totalContests}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
