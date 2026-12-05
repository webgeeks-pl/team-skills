# team-skills

Agent skills for projects made with [fire-starter](https://github.com/webgeeks-pl/fire-starter): our own, and a
catalog of third-party ones pinned to reviewed commits.

Projects don't commit skills. Their `geek.json` names the categories they use and the commit of this repository they
were tested with; `just install` (or `./geek skills sync`) copies those skills into `.claude/skills/` and
`.agents/skills/`, where Claude Code, Codex, Gemini CLI, GitHub Copilot and OpenCode find them. Each folder gets a
`.gitignore` that lists what geek put there, so a project's own skills can still sit next to them and be committed.

## Layout

- `catalog.json`: the categories the starter offers, and where each one's skills come from.
- `skills/<category>/<skill>/SKILL.md`: our own skills. They may use placeholders like `<%= apiDir %>`, which geek
  fills from the project's `geek.json` (`skills.vars`). Third-party skills are copied as they are.

## The catalog

```jsonc
{
	"id": "motion",                 // what geek.json lists
	"label": "Animation…",          // what the starter shows
	"required": true,               // optional: always installed (common only)
	"for": ["frontend"],            // optional: ticked by default for these projects
	"sources": [
		{ "paths": ["skills/common"] }, // from this repository
		{
			"repo": "https://github.com/greensock/gsap-skills.git",
			"commit": "aed9cfd…",       // a full commit hash, never a branch
			"paths": ["skills"]
		}
	]
}
```

A path is either a skill (a folder with a `SKILL.md`) or a folder of skills. `"."` is a repository whose root is the
skill. Skills are named by the `name` in their `SKILL.md`, and two skills with the same name in one project are an
error.

`for` matches: `angular`, `react`, `next`, `astro`, `frontend` (any of them), `aspnet`, `database`, `e2e`,
`wordpress`, `woocommerce`.

## Adding or updating a third-party skill

A skill is instructions an agent follows, and some come with scripts it runs. Before pinning a commit, read what
changed: the `SKILL.md`, its reference files and anything under `scripts/`. Then put the full commit hash in the
catalog. Nothing reaches a project until someone runs `just skills-update` there, which moves the project to the
newest commit of this repository.

`node check.mjs` checks that every pin and path exists and that no two skills share a name. CI runs it on every push,
and weekly too, since a source can delete the commit it's pinned to.
