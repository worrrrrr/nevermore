// src/lib/schemas.ts
import { z } from 'zod';

export const IdSchema = z.string().trim().min(1);

// 1. Project
export const UpsertProjectSchema = z.object({
	id: z.string().trim().min(1).optional(),
	name: z.string().trim().min(1, 'กรุณาระบุชื่อโปรเจกต์').max(120),
	description: z.string().trim().default(''),
	customInstructions: z.string().default(''),
	isArchived: z.boolean().default(false)
});

// 2. Prompt
export const UpsertPromptSchema = z.object({
	id: z.string().trim().min(1).optional(),
	name: z.string().trim().min(1, 'กรุณาระบุชื่อ Prompt').max(120),
	description: z.string().trim().default(''),
	content: z.string().min(1, 'เนื้อหา Prompt ห้ามว่าง'),
	variables: z.array(z.string()).default([]),
	tags: z.array(z.string()).default([])
});

// 3. Tool
export const ToolTypeSchema = z.enum(['builtin', 'http', 'mcp', 'script']);

export const UpsertToolSchema = z.object({
	id: z.string().trim().min(1).optional(),
	name: z
		.string()
		.trim()
		.min(1)
		.regex(/^[a-zA-Z0-9_-]+$/, 'ชื่อ Tool ใช้ได้เฉพาะ a-z, 0-9, _ และ -'),
	description: z.string().trim().min(1),
	type: ToolTypeSchema.default('builtin'),
	inputSchema: z.record(z.string(), z.unknown()).default({}),
	config: z.record(z.string(), z.unknown()).default({}),
	isEnabled: z.boolean().default(true)
});

// 4. Skill
export const UpsertSkillSchema = z.object({
	id: z.string().trim().min(1).optional(),
	name: z.string().trim().min(1).max(120),
	description: z.string().trim().default(''),
	instructions: z.string().min(1),
	isEnabled: z.boolean().default(true),
	toolIds: z.array(z.string()).default([])
});

// 5. Agent
export const AgentParamsSchema = z
	.object({
		temperature: z.number().min(0).max(2).default(0.7),
		topP: z.number().min(0).max(1).optional(),
		maxOutputTokens: z.number().int().positive().default(2048),
		numCtx: z.number().int().positive().optional()
	})
	.catchall(z.unknown());

export const UpsertAgentSchema = z.object({
	id: z.string().trim().min(1).optional(),
	name: z.string().trim().min(1).max(120),
	description: z.string().trim().default(''),
	avatar: z.string().trim().optional(),
	provider: z.string().trim().default('ollama'),
	model: z.string().trim().min(1, 'กรุณาระบุชื่อโมเดล เช่น llama3.2'),
	systemPrompt: z.string().default(''),
	promptId: z.string().nullable().default(null),
	parameters: AgentParamsSchema.default({ temperature: 0.7, maxOutputTokens: 2048 }),
	isDefault: z.boolean().default(false),
	skillIds: z.array(z.string()).default([]),
	toolIds: z.array(z.string()).default([])
});

// 6. Chat & Messages (รองรับ Vercel AI SDK UIMessage parts)
export const CreateChatSchema = z.object({
	title: z.string().trim().min(1).max(200).default('New Chat'),
	projectId: z.string().nullable().default(null),
	agentId: z.string().nullable().default(null)
});

export const UpdateChatMetaSchema = z.object({
	id: IdSchema,
	title: z.string().trim().min(1).max(200).optional(),
	projectId: z.string().nullable().optional(),
	agentId: z.string().nullable().optional(),
	isPinned: z.boolean().optional(),
	isArchived: z.boolean().optional()
});

export const MessageItemSchema = z.object({
	id: IdSchema,
	parentId: z.string().nullable().default(null),
	role: z.enum(['system', 'user', 'assistant', 'tool']),
	content: z.string().default(''),
	parts: z.array(z.record(z.string(), z.unknown())).default([]),
	attachments: z.array(z.record(z.string(), z.unknown())).default([]),
	usage: z.record(z.string(), z.unknown()).default({}),
	model: z.string().nullable().default(null)
});

export const SaveMessagesSchema = z.object({
	chatId: IdSchema,
	messages: z.array(MessageItemSchema)
});

export type UpsertProjectInput = z.infer<typeof UpsertProjectSchema>;
export type UpsertPromptInput = z.infer<typeof UpsertPromptSchema>;
export type UpsertToolInput = z.infer<typeof UpsertToolSchema>;
export type UpsertSkillInput = z.infer<typeof UpsertSkillSchema>;
export type UpsertAgentInput = z.infer<typeof UpsertAgentSchema>;
export type CreateChatInput = z.infer<typeof CreateChatSchema>;
export type UpdateChatMetaInput = z.infer<typeof UpdateChatMetaSchema>;
export type MessageItemInput = z.infer<typeof MessageItemSchema>;
