// src/lib/data.remote.ts
import { error, redirect } from '@sveltejs/kit';
import { command, form, query } from '$app/server';
import { z } from 'zod';
import {
	CreateChatSchema,
	IdSchema,
	SaveMessagesSchema,
	UpdateChatMetaSchema,
	UpsertAgentSchema,
	UpsertProjectSchema,
	UpsertPromptSchema,
	UpsertSkillSchema,
	UpsertToolSchema
} from '#lib/server/schemas.ts';
import { repo } from '#lib/server/database.ts';

// ============================================================================
// 1. SIDEBAR & GLOBAL WORKSPACE QUERIES
// ============================================================================
export const getSidebarData = query(async () => {
	return {
		projects: repo.listProjects(false),
		chats: repo.listChats(),
		agents: repo.listAgents()
	};
});

// ============================================================================
// 2. PROJECTS (/project & /project/[id])
// ============================================================================
export const listProjects = query(async () => repo.listProjects(false));

export const getProject = query(IdSchema, async (id) => {
	const project = repo.getProject(id);
	if (!project) error(404, 'ไม่พบโปรเจกต์ที่ระบุ');
	return {
		project,
		chats: repo.listChats(id)
	};
});

export const createProjectForm = form(
	z.object({
		name: z.string().trim().min(1, 'กรุณาตั้งชื่อโปรเจกต์'),
		description: z.string().trim().default(''),
		customInstructions: z.string().default('')
	}),
	async (data) => {
		const created = repo.upsertProject({ ...data, isArchived: false });
		void listProjects().refresh();
		void getSidebarData().refresh();
		redirect(303, `/project/${created.id}`);
	}
);

export const saveProject = command(UpsertProjectSchema, async (input) => {
	const saved = repo.upsertProject(input);
	void listProjects().refresh();
	void getSidebarData().refresh();
	if (input.id) void getProject(input.id).refresh();
	return saved;
});

export const removeProject = command(IdSchema, async (id) => {
	repo.deleteProject(id);
	void listProjects().refresh();
	void getSidebarData().refresh();
	return { deletedId: id };
});

// ============================================================================
// 3. PROMPTS (/prompt & /prompt/[id])
// ============================================================================
export const listPrompts = query(async () => repo.listPrompts());

export const getPrompt = query(IdSchema, async (id) => {
	const prompt = repo.getPrompt(id);
	if (!prompt) error(404, 'ไม่พบ Prompt ที่ระบุ');
	return prompt;
});

export const savePrompt = command(UpsertPromptSchema, async (input) => {
	const saved = repo.upsertPrompt(input);
	void listPrompts().refresh();
	if (input.id) void getPrompt(input.id).refresh();
	return saved;
});

export const removePrompt = command(IdSchema, async (id) => {
	repo.deletePrompt(id);
	void listPrompts().refresh();
	return { deletedId: id };
});

// ============================================================================
// 4. TOOLS (/tools & /tools/[id])
// ============================================================================
export const listTools = query(async () => repo.listTools());

export const getTool = query(IdSchema, async (id) => {
	const toolItem = repo.getTool(id);
	if (!toolItem) error(404, 'ไม่พบ Tool ที่ระบุ');
	return toolItem;
});

export const saveTool = command(UpsertToolSchema, async (input) => {
	const saved = repo.upsertTool(input);
	void listTools().refresh();
	if (input.id) void getTool(input.id).refresh();
	return saved;
});

export const removeTool = command(IdSchema, async (id) => {
	repo.deleteTool(id);
	void listTools().refresh();
	return { deletedId: id };
});

// ============================================================================
// 5. SKILLS (/skill & /skill/[id])
// ============================================================================
export const listSkills = query(async () => repo.listSkills());

export const getSkill = query(IdSchema, async (id) => {
	const skill = repo.getSkill(id);
	if (!skill) error(404, 'ไม่พบ Skill ที่ระบุ');
	return {
		skill,
		availableTools: repo.listTools()
	};
});

export const saveSkill = command(UpsertSkillSchema, async (input) => {
	const id = repo.upsertSkill(input);
	void listSkills().refresh();
	void getSkill(id).refresh();
	return repo.getSkill(id)!;
});

export const removeSkill = command(IdSchema, async (id) => {
	repo.deleteSkill(id);
	void listSkills().refresh();
	return { deletedId: id };
});

// ============================================================================
// 6. AGENTS (/agent & /agent/[id]) + Batch Lookup
// ============================================================================
export const listAgents = query(async () => repo.listAgents());

export const getAgent = query(IdSchema, async (id) => {
	const agent = repo.getAgent(id);
	if (!agent) error(404, 'ไม่พบ Agent ที่ระบุ');
	return {
		agent,
		availablePrompts: repo.listPrompts(),
		availableSkills: repo.listSkills(),
		availableTools: repo.listTools()
	};
});

// ป้องกัน N+1 เวลาแต่ละแถวของแชทต้องการดึงข้อมูล Agent พร้อมกัน
export const getAgentSummary = query.batch(IdSchema, async (ids) => {
	const all = repo.listAgents();
	const lookup = new Map(all.filter((a) => ids.includes(a.id)).map((a) => [a.id, a]));
	return (id) => lookup.get(id) ?? null;
});

export const saveAgent = command(UpsertAgentSchema, async (input) => {
	const id = repo.upsertAgent(input);
	void listAgents().refresh();
	void getSidebarData().refresh();
	void getAgent(id).refresh();
	return repo.getAgent(id)!;
});

export const removeAgent = command(IdSchema, async (id) => {
	repo.deleteAgent(id);
	void listAgents().refresh();
	void getSidebarData().refresh();
	return { deletedId: id };
});

// ============================================================================
// 7. CHATS & MESSAGES (/chat & /chat/[id])
// ============================================================================
export const listChats = query(z.string().nullable().optional(), async (projectId) => {
	return repo.listChats(projectId ?? null);
});

export const getChatSession = query(IdSchema, async (chatId) => {
	const session = repo.getChatWithMessages(chatId);
	if (!session) error(404, 'ไม่พบห้องสนทนานี้');
	return session;
});

export const startNewChat = command(CreateChatSchema, async (input) => {
	const created = repo.createChat(input);
	void getSidebarData().refresh();
	void listChats(input.projectId).refresh();
	return created;
});

export const updateChat = command(UpdateChatMetaSchema, async (input) => {
	const updated = repo.updateChatMeta(input);
	if (!updated) error(404, 'ไม่พบห้องสนทนาที่ต้องการแก้ไข');
	void getSidebarData().refresh();
	void getChatSession(input.id).refresh();
	return updated;
});

export const persistMessages = command(SaveMessagesSchema, async ({ chatId, messages }) => {
	repo.saveMessages(chatId, messages);
	void getSidebarData().refresh();
	void getChatSession(chatId).refresh();
	return { ok: true };
});

export const removeChat = command(IdSchema, async (chatId) => {
	repo.deleteChat(chatId);
	void getSidebarData().refresh();
	return { deletedId: chatId };
});