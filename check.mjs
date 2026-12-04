// Checks catalog.json the way geek reads it: every pinned commit and path exists, each path holds skills, and no
// two skills share a name (any two categories can end up in the same project). Run: node check.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';

const problems = [];
const catalog = JSON.parse(readFileSync('catalog.json', 'utf8'));
const temps = [];

function git(cwd, ...args) {
	return execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}

// Only the catalog's folders at the pinned commit, as geek fetches them: some sources are a gigabyte.
function checkout(source) {
	const dir = mkdtempSync(join(tmpdir(), 'team-skills-check-'));
	temps.push(dir);
	const patterns = source.paths.map((path) => (posix.normalize(path) === '.' ? '/*' : `/${posix.normalize(path)}/`));
	git(dir, 'init', '-q');
	git(dir, 'remote', 'add', 'origin', source.repo);
	git(dir, 'fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', source.commit);
	git(dir, 'sparse-checkout', 'set', '--no-cone', ...patterns);
	git(dir, '-c', 'advice.detachedHead=false', 'checkout', '-q', 'FETCH_HEAD');
	return dir;
}

function nameOf(dir) {
	const text = readFileSync(join(dir, 'SKILL.md'), 'utf8');
	const front = text.startsWith('---') ? text.split('---')[1] : '';
	const match = /^name:\s*["']?([^"'\r\n]+?)["']?\s*$/m.exec(front ?? '');
	return match ? match[1] : dir.split(/[\\/]/).pop();
}

function skillsIn(dir) {
	if (existsSync(join(dir, 'SKILL.md'))) {
		return [dir];
	}
	if (!existsSync(dir)) {
		return [];
	}
	return readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'SKILL.md')))
		.map((entry) => join(dir, entry.name));
}

const ids = new Set();
const names = new Map();
for (const category of catalog.categories) {
	if (ids.has(category.id)) {
		problems.push(`Two categories are called ${category.id}.`);
	}
	ids.add(category.id);
	for (const source of category.sources) {
		const from = source.repo ?? 'team-skills';
		let root = '.';
		if (source.repo) {
			if (!/^[0-9a-f]{40}$/.test(source.commit ?? '')) {
				problems.push(`${category.id}: ${from} must pin a full commit hash, not "${source.commit}".`);
				continue;
			}
			try {
				root = checkout(source);
			} catch (error) {
				problems.push(`${category.id}: couldn't fetch ${source.commit} from ${from}:\n${error.stderr ?? error}`);
				continue;
			}
		}
		for (const path of source.paths) {
			const skills = skillsIn(join(root, path));
			if (skills.length === 0) {
				problems.push(`${category.id}: ${from} has no skills at ${path}.`);
			}
			for (const skill of skills) {
				const name = nameOf(skill);
				const where = `${category.id} (${from} ${path})`;
				if (names.has(name)) {
					problems.push(`Two skills are called ${name}: in ${names.get(name)} and ${where}.`);
				}
				names.set(name, where);
			}
		}
	}
}

for (const dir of temps) {
	rmSync(dir, { recursive: true, force: true });
}
if (problems.length > 0) {
	console.error(problems.join('\n'));
	process.exit(1);
}
console.log(`${names.size} skills in ${ids.size} categories, all found.`);
