<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { Compass } from '@lucide/svelte';
	import ChatComposer from '#lib/components/ui/ChatComposer.svelte';
	import { getSidebarData, startNewChat, persistMessages } from '#lib/stores/data.remote.ts';

	let promptText = $state('');
	let selectedProjectId = $state<string | null>(null);
	let selectedAgentId = $state<string | null>(null);
	let selectedModel = $state('llama3.2');
	let isSubmitting = $state(false);

	// ดึงรายการ Project และ Agent มาใส่ในตัวเลือกเหนือกล่องพิมพ์ (ถ้า DB ยังไม่ต่อก็ใช้ค่าว่างได้ไม่พัง)
	let workspaceData = $state<{
		projects: { id: string; name: string }[];
		agents: { id: string; name: string; model: string }[];
	}>({ projects: [], agents: [] });

	$effect(() => {
		getSidebarData()
			.then((res) => {
				workspaceData = res;
			})
			.catch(() => {
				// กรณียังไม่ได้รัน database.ts ให้หน้าแรกแสดงผลโล่งๆ ได้ตามปกติ
			});
	});

	async function handleStartSession(text: string) {
		isSubmitting = true;
		try {
			const chat = await startNewChat({
				title: text.slice(0, 60),
				projectId: selectedProjectId,
				agentId: selectedAgentId
			});

			await persistMessages({
				chatId: chat.id,
				messages: [
					{
						id: crypto.randomUUID(),
						parentId: null,
						role: 'user',
						content: text,
						parts: [{ type: 'text', text }],
						attachments: [],
						usage: {},
						model: selectedModel
					}
				]
			});

			await goto(`/chat/${chat.id}`);
		} finally {
			isSubmitting = false;
		}
	}
</script>

<div class="flex min-h-full flex-1 flex-col">
	<!-- พื้นที่ว่างตรงกลาง (Whitespace 75% ของจอ ทำให้ดูโปร่งสบายตาเหมือน Dsh.PNG) -->
	<div class="flex flex-1 flex-col items-center justify-center px-4 pb-8 select-none">
		<div class="flex items-center gap-2.5">
			<span class="inline-flex size-8 items-center justify-center rounded-full bg-(--color-text-primary) text-(--color-surface-base)">
				<Compass class="size-4.5" />
			</span>
			<h1 class="text-xl font-semibold tracking-tight text-(--color-text-primary)">
				Into the Unknown
			</h1>
			<span class="rounded-full bg-(--color-accent-soft) px-2 py-0.5 text-[11px] font-medium text-(--color-accent)">
				Preview
			</span>
		</div>
	</div>

	<!-- กล่องพิมพ์ลอยตัวชิดขอบล่าง -->
	<div class="sticky bottom-0 bg-gradient-to-t from-(--color-surface-base) via-(--color-surface-base) to-transparent pt-2 pb-5">
		<ChatComposer
			bind:value={promptText}
			bind:projectId={selectedProjectId}
			bind:agentId={selectedAgentId}
			bind:model={selectedModel}
			projects={workspaceData.projects}
			agents={workspaceData.agents}
			loading={isSubmitting}
			onsubmit={handleStartSession}
		/>
	</div>
</div>
