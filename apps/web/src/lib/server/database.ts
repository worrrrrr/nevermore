// src/lib/server/database.ts
import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type {
	CreateChatInput,
	MessageItemInput,
	UpdateChatMetaInput,
	UpsertAgentInput,
	UpsertProjectInput,
	UpsertPromptInput,
	UpsertSkillInput,
	UpsertToolInput
} from '#lib/server/schemas.ts';

const DB_PATH = resolve(process.cwd(), process.env.DATABASE_PATH ?? 'data/nevermore.sqlite');

const globalForDb = globalThis as unknown as { __nevermoreDb?: Database };

function initDatabase(): Database {
	mkdirSync(dirname(DB_PATH), { recursive: true });
	const sqlite = new Database(DB_PATH, { create: true, strict: true });

	sqlite.exec(`
		PRAGMA journal_mode = WAL;
		PRAGMA synchronous = NORMAL;
		PRAGMA foreign_keys = ON;
		PRAGMA busy_timeout = 5000;

		CREATE TABLE IF NOT EXISTS projects (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			custom_instructions TEXT NOT NULL DEFAULT '',
			is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE TABLE IF NOT EXISTS prompts (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			content TEXT NOT NULL,
			variables_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(variables_json)),
			tags_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tags_json)),
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE TABLE IF NOT EXISTS tools (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL UNIQUE,
			description TEXT NOT NULL,
			type TEXT NOT NULL DEFAULT 'builtin' CHECK (type IN ('builtin', 'http', 'mcp', 'script')),
			input_schema_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(input_schema_json)),
			config_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(config_json)),
			is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE TABLE IF NOT EXISTS skills (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL UNIQUE,
			description TEXT NOT NULL DEFAULT '',
			instructions TEXT NOT NULL,
			is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE TABLE IF NOT EXISTS skill_tools (
			skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
			tool_id TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
			PRIMARY KEY (skill_id, tool_id)
		) STRICT;

		CREATE TABLE IF NOT EXISTS agents (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			avatar TEXT,
			provider TEXT NOT NULL DEFAULT 'ollama',
			model TEXT NOT NULL,
			system_prompt TEXT NOT NULL DEFAULT '',
			prompt_id TEXT REFERENCES prompts(id) ON DELETE SET NULL,
			parameters_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(parameters_json)),
			is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE TABLE IF NOT EXISTS agent_skills (
			agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
			skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
			PRIMARY KEY (agent_id, skill_id)
		) STRICT;

		CREATE TABLE IF NOT EXISTS agent_tools (
			agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
			tool_id TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
			PRIMARY KEY (agent_id, tool_id)
		) STRICT;

		CREATE TABLE IF NOT EXISTS chats (
			id TEXT PRIMARY KEY,
			project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
			agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
			title TEXT NOT NULL DEFAULT 'New Chat',
			is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
			is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE TABLE IF NOT EXISTS messages (
			id TEXT PRIMARY KEY,
			chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
			parent_id TEXT REFERENCES messages(id) ON DELETE SET NULL,
			role TEXT NOT NULL CHECK (role IN ('system', 'user', 'assistant', 'tool')),
			content TEXT NOT NULL DEFAULT '',
			parts_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(parts_json)),
			attachments_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(attachments_json)),
			usage_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(usage_json)),
			model TEXT,
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
		) STRICT;

		CREATE INDEX IF NOT EXISTS idx_chats_sidebar ON chats(is_archived, is_pinned DESC, updated_at DESC);
		CREATE INDEX IF NOT EXISTS idx_chats_project ON chats(project_id, updated_at DESC);
		CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, created_at ASC);

		CREATE TRIGGER IF NOT EXISTS trg_messages_touch_chat AFTER INSERT ON messages
		FOR EACH ROW BEGIN
			UPDATE chats SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.chat_id;
		END;
	`);

	return sqlite;
}

export const db = globalForDb.__nevermoreDb ?? (globalForDb.__nevermoreDb = initDatabase());

const nowIso = () => new Date().toISOString();
const parseJson = <T>(raw: string, fallback: T): T => {
	try {
		return JSON.parse(raw) as T;
	} catch {
		return fallback;
	}
};

// --- Mappers ---
function mapProject(row: Record<string, unknown>) {
	return {
		id: String(row.id),
		name: String(row.name),
		description: String(row.description ?? ''),
		customInstructions: String(row.custom_instructions ?? ''),
		isArchived: Boolean(row.is_archived),
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at)
	};
}

function mapPrompt(row: Record<string, unknown>) {
	return {
		id: String(row.id),
		name: String(row.name),
		description: String(row.description ?? ''),
		content: String(row.content),
		variables: parseJson<string[]>(String(row.variables_json), []),
		tags: parseJson<string[]>(String(row.tags_json), []),
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at)
	};
}

function mapTool(row: Record<string, unknown>) {
	return {
		id: String(row.id),
		name: String(row.name),
		description: String(row.description),
		type: String(row.type) as 'builtin' | 'http' | 'mcp' | 'script',
		inputSchema: parseJson<Record<string, unknown>>(String(row.input_schema_json), {}),
		config: parseJson<Record<string, unknown>>(String(row.config_json), {}),
		isEnabled: Boolean(row.is_enabled),
		createdAt: String(row.created_at),
		updatedAt: String(row.updated_at)
	};
}

// --- Repository API ---
export const repo = {
	// Projects
	listProjects(includeArchived = false) {
		const rows = db
			.query(
				`SELECT * FROM projects WHERE (? = 1 OR is_archived = 0) ORDER BY updated_at DESC`
			)
			.all(includeArchived ? 1 : 0) as Record<string, unknown>[];
		return rows.map(mapProject);
	},
	getProject(id: string) {
		const row = db.query(`SELECT * FROM projects WHERE id = ?`).get(id) as
			| Record<string, unknown>
			| null;
		return row ? mapProject(row) : null;
	},
	upsertProject(input: UpsertProjectInput) {
		const id = input.id ?? crypto.randomUUID();
		const now = nowIso();
		db.query(
			`INSERT INTO projects (id, name, description, custom_instructions, is_archived, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				name = excluded.name,
				description = excluded.description,
				custom_instructions = excluded.custom_instructions,
				is_archived = excluded.is_archived,
				updated_at = excluded.updated_at`
		).run(id, input.name, input.description, input.customInstructions, input.isArchived ? 1 : 0, now);
		return this.getProject(id)!;
	},
	deleteProject(id: string) {
		return db.query(`DELETE FROM projects WHERE id = ?`).run(id).changes > 0;
	},

	// Prompts
	listPrompts() {
		const rows = db.query(`SELECT * FROM prompts ORDER BY updated_at DESC`).all() as Record<
			string,
			unknown
		>[];
		return rows.map(mapPrompt);
	},
	getPrompt(id: string) {
		const row = db.query(`SELECT * FROM prompts WHERE id = ?`).get(id) as
			| Record<string, unknown>
			| null;
		return row ? mapPrompt(row) : null;
	},
	upsertPrompt(input: UpsertPromptInput) {
		const id = input.id ?? crypto.randomUUID();
		const now = nowIso();
		db.query(
			`INSERT INTO prompts (id, name, description, content, variables_json, tags_json, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				name = excluded.name,
				description = excluded.description,
				content = excluded.content,
				variables_json = excluded.variables_json,
				tags_json = excluded.tags_json,
				updated_at = excluded.updated_at`
		).run(
			id,
			input.name,
			input.description,
			input.content,
			JSON.stringify(input.variables),
			JSON.stringify(input.tags),
			now
		);
		return this.getPrompt(id)!;
	},
	deletePrompt(id: string) {
		return db.query(`DELETE FROM prompts WHERE id = ?`).run(id).changes > 0;
	},

	// Tools
	listTools() {
		const rows = db.query(`SELECT * FROM tools ORDER BY name ASC`).all() as Record<
			string,
			unknown
		>[];
		return rows.map(mapTool);
	},
	getTool(id: string) {
		const row = db.query(`SELECT * FROM tools WHERE id = ?`).get(id) as
			| Record<string, unknown>
			| null;
		return row ? mapTool(row) : null;
	},
	upsertTool(input: UpsertToolInput) {
		const id = input.id ?? crypto.randomUUID();
		const now = nowIso();
		db.query(
			`INSERT INTO tools (id, name, description, type, input_schema_json, config_json, is_enabled, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				name = excluded.name,
				description = excluded.description,
				type = excluded.type,
				input_schema_json = excluded.input_schema_json,
				config_json = excluded.config_json,
				is_enabled = excluded.is_enabled,
				updated_at = excluded.updated_at`
		).run(
			id,
			input.name,
			input.description,
			input.type,
			JSON.stringify(input.inputSchema),
			JSON.stringify(input.config),
			input.isEnabled ? 1 : 0,
			now
		);
		return this.getTool(id)!;
	},
	deleteTool(id: string) {
		return db.query(`DELETE FROM tools WHERE id = ?`).run(id).changes > 0;
	},

	// Skills
	listSkills() {
		const rows = db.query(`SELECT * FROM skills ORDER BY updated_at DESC`).all() as Record<
			string,
			unknown
		>[];
		return rows.map((r) => {
			const id = String(r.id);
			const toolRows = db
				.query(`SELECT tool_id FROM skill_tools WHERE skill_id = ?`)
				.all(id) as { tool_id: string }[];
			return {
				id,
				name: String(r.name),
				description: String(r.description ?? ''),
				instructions: String(r.instructions),
				isEnabled: Boolean(r.is_enabled),
				toolIds: toolRows.map((t) => t.tool_id),
				createdAt: String(r.created_at),
				updatedAt: String(r.updated_at)
			};
		});
	},
	getSkill(id: string) {
		const row = db.query(`SELECT * FROM skills WHERE id = ?`).get(id) as
			| Record<string, unknown>
			| null;
		if (!row) return null;
		const toolRows = db
			.query(`SELECT tool_id FROM skill_tools WHERE skill_id = ?`)
			.all(id) as { tool_id: string }[];
		return {
			id: String(row.id),
			name: String(row.name),
			description: String(row.description ?? ''),
			instructions: String(row.instructions),
			isEnabled: Boolean(row.is_enabled),
			toolIds: toolRows.map((t) => t.tool_id),
			createdAt: String(row.created_at),
			updatedAt: String(row.updated_at)
		};
	},
	upsertSkill: db.transaction((input: UpsertSkillInput) => {
		const id = input.id ?? crypto.randomUUID();
		const now = nowIso();
		db.query(
			`INSERT INTO skills (id, name, description, instructions, is_enabled, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				name = excluded.name,
				description = excluded.description,
				instructions = excluded.instructions,
				is_enabled = excluded.is_enabled,
				updated_at = excluded.updated_at`
		).run(id, input.name, input.description, input.instructions, input.isEnabled ? 1 : 0, now);

		db.query(`DELETE FROM skill_tools WHERE skill_id = ?`).run(id);
		const insertTool = db.query(`INSERT INTO skill_tools (skill_id, tool_id) VALUES (?, ?)`);
		for (const toolId of input.toolIds) {
			insertTool.run(id, toolId);
		}
		return id;
	}),
	deleteSkill(id: string) {
		return db.query(`DELETE FROM skills WHERE id = ?`).run(id).changes > 0;
	},

	// Agents
	listAgents() {
		const rows = db
			.query(`SELECT * FROM agents ORDER BY is_default DESC, updated_at DESC`)
			.all() as Record<string, unknown>[];
		return rows.map((r) => this.getAgent(String(r.id))!);
	},
	getAgent(id: string) {
		const row = db.query(`SELECT * FROM agents WHERE id = ?`).get(id) as
			| Record<string, unknown>
			| null;
		if (!row) return null;
		const skillRows = db
			.query(`SELECT skill_id FROM agent_skills WHERE agent_id = ?`)
			.all(id) as { skill_id: string }[];
		const toolRows = db
			.query(`SELECT tool_id FROM agent_tools WHERE agent_id = ?`)
			.all(id) as { tool_id: string }[];

		return {
			id: String(row.id),
			name: String(row.name),
			description: String(row.description ?? ''),
			avatar: row.avatar ? String(row.avatar) : null,
			provider: String(row.provider),
			model: String(row.model),
			systemPrompt: String(row.system_prompt ?? ''),
			promptId: row.prompt_id ? String(row.prompt_id) : null,
			parameters: parseJson<Record<string, unknown>>(String(row.parameters_json), {}),
			isDefault: Boolean(row.is_default),
			skillIds: skillRows.map((s) => s.skill_id),
			toolIds: toolRows.map((t) => t.tool_id),
			createdAt: String(row.created_at),
			updatedAt: String(row.updated_at)
		};
	},
	upsertAgent: db.transaction((input: UpsertAgentInput) => {
		const id = input.id ?? crypto.randomUUID();
		const now = nowIso();
		if (input.isDefault) {
			db.query(`UPDATE agents SET is_default = 0 WHERE is_default = 1`).run();
		}
		db.query(
			`INSERT INTO agents (id, name, description, avatar, provider, model, system_prompt, prompt_id, parameters_json, is_default, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				name = excluded.name,
				description = excluded.description,
				avatar = excluded.avatar,
				provider = excluded.provider,
				model = excluded.model,
				system_prompt = excluded.system_prompt,
				prompt_id = excluded.prompt_id,
				parameters_json = excluded.parameters_json,
				is_default = excluded.is_default,
				updated_at = excluded.updated_at`
		).run(
			id,
			input.name,
			input.description,
			input.avatar ?? null,
			input.provider,
			input.model,
			input.systemPrompt,
			input.promptId,
			JSON.stringify(input.parameters),
			input.isDefault ? 1 : 0,
			now
		);

		db.query(`DELETE FROM agent_skills WHERE agent_id = ?`).run(id);
		const insertSkill = db.query(`INSERT INTO agent_skills (agent_id, skill_id) VALUES (?, ?)`);
		for (const skillId of input.skillIds) insertSkill.run(id, skillId);

		db.query(`DELETE FROM agent_tools WHERE agent_id = ?`).run(id);
		const insertTool = db.query(`INSERT INTO agent_tools (agent_id, tool_id) VALUES (?, ?)`);
		for (const toolId of input.toolIds) insertTool.run(id, toolId);

		return id;
	}),
	deleteAgent(id: string) {
		return db.query(`DELETE FROM agents WHERE id = ?`).run(id).changes > 0;
	},

	// Chats & Messages
	listChats(projectId?: string | null) {
		const rows = (
			projectId
				? db
						.query(
							`SELECT * FROM chats WHERE is_archived = 0 AND project_id = ? ORDER BY is_pinned DESC, updated_at DESC`
						)
						.all(projectId)
				: db
						.query(
							`SELECT * FROM chats WHERE is_archived = 0 ORDER BY is_pinned DESC, updated_at DESC`
						)
						.all()
		) as Record<string, unknown>[];

		return rows.map((r) => ({
			id: String(r.id),
			projectId: r.project_id ? String(r.project_id) : null,
			agentId: r.agent_id ? String(r.agent_id) : null,
			title: String(r.title),
			isPinned: Boolean(r.is_pinned),
			isArchived: Boolean(r.is_archived),
			createdAt: String(r.created_at),
			updatedAt: String(r.updated_at)
		}));
	},
	getChatWithMessages(chatId: string) {
		const chatRow = db.query(`SELECT * FROM chats WHERE id = ?`).get(chatId) as
			| Record<string, unknown>
			| null;
		if (!chatRow) return null;

		const messageRows = db
			.query(`SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC`)
			.all(chatId) as Record<string, unknown>[];

		return {
			chat: {
				id: String(chatRow.id),
				projectId: chatRow.project_id ? String(chatRow.project_id) : null,
				agentId: chatRow.agent_id ? String(chatRow.agent_id) : null,
				title: String(chatRow.title),
				isPinned: Boolean(chatRow.is_pinned),
				isArchived: Boolean(chatRow.is_archived),
				createdAt: String(chatRow.created_at),
				updatedAt: String(chatRow.updated_at)
			},
			messages: messageRows.map((m) => ({
				id: String(m.id),
				chatId: String(m.chat_id),
				parentId: m.parent_id ? String(m.parent_id) : null,
				role: String(m.role) as 'system' | 'user' | 'assistant' | 'tool',
				content: String(m.content ?? ''),
				parts: parseJson<Record<string, unknown>[]>(String(m.parts_json), []),
				attachments: parseJson<Record<string, unknown>[]>(String(m.attachments_json), []),
				usage: parseJson<Record<string, unknown>>(String(m.usage_json), {}),
				model: m.model ? String(m.model) : null,
				createdAt: String(m.created_at)
			}))
		};
	},
	createChat(input: CreateChatInput) {
		const id = crypto.randomUUID();
		db.query(`INSERT INTO chats (id, project_id, agent_id, title) VALUES (?, ?, ?, ?)`).run(
			id,
			input.projectId,
			input.agentId,
			input.title
		);
		return this.getChatWithMessages(id)!.chat;
	},
	updateChatMeta(input: UpdateChatMetaInput) {
		const existing = db.query(`SELECT * FROM chats WHERE id = ?`).get(input.id) as
			| Record<string, unknown>
			| null;
		if (!existing) return null;

		db.query(
			`UPDATE chats SET
				title = ?,
				project_id = ?,
				agent_id = ?,
				is_pinned = ?,
				is_archived = ?,
				updated_at = ?
			 WHERE id = ?`
		).run(
			input.title ?? String(existing.title),
			input.projectId !== undefined ? input.projectId : (existing.project_id as string | null),
			input.agentId !== undefined ? input.agentId : (existing.agent_id as string | null),
			input.isPinned !== undefined ? (input.isPinned ? 1 : 0) : Number(existing.is_pinned),
			input.isArchived !== undefined ? (input.isArchived ? 1 : 0) : Number(existing.is_archived),
			nowIso(),
			input.id
		);
		return this.getChatWithMessages(input.id)!.chat;
	},
	saveMessages: db.transaction((chatId: string, messages: MessageItemInput[]) => {
		const stmt = db.query(
			`INSERT INTO messages (id, chat_id, parent_id, role, content, parts_json, attachments_json, usage_json, model)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				content = excluded.content,
				parts_json = excluded.parts_json,
				attachments_json = excluded.attachments_json,
				usage_json = excluded.usage_json,
				model = excluded.model`
		);
		for (const msg of messages) {
			stmt.run(
				msg.id,
				chatId,
				msg.parentId,
				msg.role,
				msg.content,
				JSON.stringify(msg.parts),
				JSON.stringify(msg.attachments),
				JSON.stringify(msg.usage),
				msg.model
			);
		}
	}),
	deleteChat(id: string) {
		return db.query(`DELETE FROM chats WHERE id = ?`).run(id).changes > 0;
	}
};
